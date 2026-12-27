import { logicalInlineEdges } from '../../../runtime/keyboard'
import { acquirePillFlow } from './pill-flow'

// A control may wrap as a result of its own padding. Read a whole batch
// at neutral size, apply all proposals, then check wrapping at the new size.
// Interleaving these passes per control forces layout on every sibling.
type Pill = {
  reset(): void
  measure(): void
  apply(): void
  checkWrap(): void
  finish(): void
  dispose(): void
}

function layout(pills: Pill[]) {
  for (const pill of pills) pill.reset()
  for (const pill of pills) pill.measure()
  for (const pill of pills) pill.apply()
  for (const pill of pills) pill.checkWrap()
  for (const pill of pills) pill.finish()
}

function createBatch(view: Window) {
  const mounts = new Set<() => Pill | undefined>()
  const pending = new Set<Pill>()
  let frame: number | undefined
  let queued = false
  return {
    mount(start: () => Pill | undefined) {
      mounts.add(start)
      if (queued) return
      queued = true
      // Inspect styles once React has finished committing siblings, before paint.
      view.queueMicrotask(() => {
        queued = false
        const batch = Array.from(mounts)
        mounts.clear()
        const pills: Pill[] = []
        for (const start of batch) {
          const pill = start()
          if (pill) pills.push(pill)
        }
        layout(pills)
      })
    },
    schedule(pill: Pill) {
      pending.add(pill)
      if (frame !== undefined) return
      frame = view.requestAnimationFrame(() => {
        frame = undefined
        const batch = Array.from(pending)
        pending.clear()
        layout(batch)
      })
    },
    remove(start: () => Pill | undefined, pill?: Pill) {
      mounts.delete(start)
      if (!pill) return
      pending.delete(pill)
      if (!pending.size && frame !== undefined) {
        view.cancelAnimationFrame(frame)
        frame = undefined
      }
      pill.dispose()
    },
  }
}

const batches = new WeakMap<Document, ReturnType<typeof createBatch>>()

/** Geometry belongs to the existing membrane, not to an extra visual wrapper. */
export function observePillGeometry(wrapper: HTMLElement): () => void {
  const doc = wrapper.ownerDocument
  const view = doc.defaultView
  if (!view || typeof view.CSS?.registerProperty !== 'function') return () => {}
  let batch = batches.get(doc)
  if (!batch) {
    batch = createBatch(view)
    batches.set(doc, batch)
  }
  let pill: Pill | undefined
  const start = () => {
    const surface = wrapper.firstElementChild as HTMLElement | null
    if (surface && wrapper.isConnected) pill = observeSurface(wrapper, surface, view, batch.schedule)
    return pill
  }
  batch.mount(start)
  return () => batch.remove(start, pill)
}

function observeSurface(
  wrapper: HTMLElement, surface: HTMLElement, view: Window & typeof globalThis, enqueue: (pill: Pill) => void,
): Pill | undefined {
  const initial = view.getComputedStyle(surface)
  // Only surfaces implementing the padding protocol participate. Decorative
  // circles and unrelated nested containers never acquire control geometry.
  if (initial.getPropertyValue('--uf-pill-capable').trim() !== '1') return
  const height = surface.offsetHeight
  const full = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius']
    .every(key => { const radius = initial[key as keyof CSSStyleDeclaration] as string
      return radius.endsWith('%') ? parseFloat(radius) >= 50 : parseFloat(radius) >= height / 2 })
  if (initial.getPropertyValue('--uf-pill').trim() !== '1' && !(height > 0 && full)) return
  const flow = acquirePillFlow(wrapper, surface)
  let live = true
  const set = (node: HTMLElement, name: string, value: string) => {
    if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value)
  }
  const clear = () => {
    for (const name of ['--uf-pill-extra-start', '--uf-pill-extra-end', '--uf-pill-radius', '--uf-pill-pad-start', '--uf-pill-pad-end']) surface.style.removeProperty(name)
    for (const name of ['--uf-membrane-outset-start', '--uf-membrane-outset-end']) wrapper.style.removeProperty(name)
    surface.removeAttribute('data-uf-pill-active')
    surface.removeAttribute('data-uf-pill-multiline')
  }
  const content = (includeIcons = true) => {
    const text: DOMRect[] = []
    let nativeMultiline = false
    const walker = wrapper.ownerDocument.createTreeWalker(surface, 4)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim() || node.parentElement?.closest('svg, [aria-hidden="true"], .uf-visually-hidden, script, style')) continue
      const range = wrapper.ownerDocument.createRange()
      range.selectNodeContents(node)
      text.push(...Array.from(range.getClientRects()).filter(rect => rect.width > 0 && rect.height > 0))
    }
    // Native values/placeholder text have no DOM text nodes. Their content box
    // is the text slot; use layout units for row count, including under zoom.
    for (const field of surface.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type="hidden"]), textarea')) {
      const rect = field.getBoundingClientRect()
      if (!rect.width || !rect.height) continue
      const css = view.getComputedStyle(field)
      const scale = field.offsetHeight ? rect.height / field.offsetHeight : 1
      const top = parseFloat(css.paddingTop), bottom = parseFloat(css.paddingBottom)
      const left = parseFloat(css.paddingLeft), right = parseFloat(css.paddingRight)
      const line = parseFloat(css.lineHeight) || (field.clientHeight - top - bottom)
      text.push(new view.DOMRect(rect.left + left * scale, rect.top + top * scale,
        Math.max(0, rect.width - (left + right) * scale), line * scale))
      nativeMultiline ||= field.tagName === 'TEXTAREA' && field.clientHeight - top - bottom > line * 1.5
    }
    const icons = !includeIcons ? [] : Array.from(surface.querySelectorAll('svg, [data-part="icon"], [data-part="indicator"], [data-part="actions"], [data-scope="spinner"]'))
      .map(node => node.getBoundingClientRect()).filter(rect => rect.width > 0 && rect.height > 0)
    return { text, icons, nativeMultiline }
  }
  const apply = (start: string, end: string) => {
    set(surface, '--uf-pill-extra-start', start)
    set(surface, '--uf-pill-extra-end', end)
    set(wrapper, '--uf-membrane-outset-start', start)
    set(wrapper, '--uf-membrane-outset-end', end)
  }
  const multiline = (rects: DOMRect[]) => {
    if (!rects.length) return false
    const scale = surface.offsetHeight ? surface.getBoundingClientRect().height / surface.offsetHeight : 1
    const line = (parseFloat(view.getComputedStyle(surface).lineHeight) || rects[0].height / scale) * scale
    return Math.max(...rects.map(rect => rect.bottom)) - Math.min(...rects.map(rect => rect.top)) > line * 1.5
  }
  let proposal: { start: string; end: string } | undefined
  let padStart: string | undefined
  let padEnd: string | undefined
  let wraps = false
  const reset = () => {
    proposal = undefined
    padStart = padEnd = undefined
    wraps = false
    apply('0px', '0px')
    surface.style.removeProperty('--uf-pill-radius')
    surface.style.removeProperty('--uf-pill-pad-start')
    surface.style.removeProperty('--uf-pill-pad-end')
    surface.removeAttribute('data-uf-pill-active')
    surface.removeAttribute('data-uf-pill-multiline')
  }
  const measure = () => {
    if (!surface.isConnected || !surface.getBoundingClientRect().width) return
    const { text, icons, nativeMultiline } = content()
    if (!text.length) {
      if (icons.length) {
        const padding = view.getComputedStyle(surface)
        padStart = padding.paddingTop
        padEnd = padding.paddingBottom
      }
      return
    }
    wraps = nativeMultiline || multiline(text)
    if (!wraps) {
      const left = Math.min(...text.map(rect => rect.left))
      const right = Math.max(...text.map(rect => rect.right))
      const textLeft = !icons.some(rect => rect.left < left - 0.5)
      const textRight = !icons.some(rect => rect.right > right + 0.5)
      const extra = view.getComputedStyle(surface).getPropertyValue('--uf-pill-text-outset').trim() || '2px'
      const [startText, endText] = logicalInlineEdges(surface, textLeft, textRight)
      const padding = view.getComputedStyle(surface.querySelector('input, textarea') || surface)
      if (!startText) padStart = padding.paddingTop
      if (!endText) padEnd = padding.paddingBottom
      proposal = { start: startText ? extra : '0px', end: endText ? extra : '0px' }
    }
  }
  const propose = () => {
    if (padStart) set(surface, '--uf-pill-pad-start', padStart)
    if (padEnd) set(surface, '--uf-pill-pad-end', padEnd)
    if (proposal) {
      surface.setAttribute('data-uf-pill-active', '')
      apply(proposal.start, proposal.end)
    }
  }
  const checkWrap = () => {
    if (!proposal) return
    const proposed = content(false)
    wraps = proposed.nativeMultiline || multiline(proposed.text)
  }
  const finish = () => {
    if (wraps) {
      apply('0px', '0px')
      surface.removeAttribute('data-uf-pill-active')
      surface.setAttribute('data-uf-pill-multiline', '')
      surface.style.removeProperty('--uf-pill-pad-start')
      surface.style.removeProperty('--uf-pill-pad-end')
      set(surface, '--uf-pill-radius', 'var(--uf-pill-multiline-radius, var(--uf-radius-md))')
    }
    flow.publish()
  }
  const schedule = () => { if (live) enqueue(pill) }
  // Never change observed geometry during a ResizeObserver delivery. In
  // particular WebKit otherwise reports undelivered resize notifications.
  const resize = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(schedule) : null
  resize?.observe(surface)
  resize?.observe(wrapper)
  const mutation = new view.MutationObserver(schedule)
  mutation.observe(surface, { subtree: true, childList: true, characterData: true })
  const fonts = wrapper.ownerDocument.fonts
  if (fonts?.status === 'loading') fonts.ready.then(schedule)
  const pill: Pill = {
    reset, measure, apply: propose, checkWrap, finish,
    dispose() {
      live = false
      resize?.disconnect()
      mutation.disconnect()
      clear()
      flow.release()
    },
  }
  return pill
}
