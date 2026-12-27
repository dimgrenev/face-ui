import { logicalInlineEdges } from '../runtime/keyboard'
import { captionBoundary, measureCaptionOutsets } from './text-overflow-geometry'

export interface TextOverflowOptions {
  indicator?: 'fade' | 'ellipsis'
  revealOnHover?: boolean
}

type OverflowEnvironment = { entries: Map<HTMLElement, () => void>; resize: ResizeObserver | null; dispose: () => void }
const environments = new WeakMap<Document, OverflowEnvironment>()

/** Resize, fonts and direction are document resources; captions only subscribe. */
function subscribeEnvironment(node: HTMLElement, schedule: () => void): () => void {
  const doc = node.ownerDocument, view = doc.defaultView!
  let environment = environments.get(doc)
  if (!environment) {
    const entries = new Map<HTMLElement, () => void>()
    const refresh = () => entries.forEach(update => update())
    const resize = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(records => {
      for (const record of records) entries.get(record.target as HTMLElement)?.()
    }) : null
    const direction = new view.MutationObserver(records => {
      for (const [caption, update] of entries)
        if (records.some(record => (record.target as Element).contains(caption))) update()
    })
    direction.observe(doc.documentElement, { attributes: true, attributeFilter: ['dir'], subtree: true })
    doc.fonts?.addEventListener('loadingdone', refresh)
    doc.fonts?.ready.then(refresh)
    if (!resize) view.addEventListener('resize', refresh)
    environment = { entries, resize, dispose: () => {
      resize?.disconnect(); direction.disconnect()
      doc.fonts?.removeEventListener('loadingdone', refresh)
      view.removeEventListener('resize', refresh)
      environments.delete(doc)
    } }
    environments.set(doc, environment)
  }
  const current = environment
  current.entries.set(node, schedule)
  current.resize?.observe(node)
  return () => {
    current.resize?.unobserve(node)
    current.entries.delete(node)
    if (!current.entries.size) current.dispose()
  }
}

/** One caption owns its clipping window, native scroll position and edge mask.
 * No paint layer, translated clone, React state or idle animation loop. */
export function observeTextOverflow(node: HTMLElement, { indicator = 'fade', revealOnHover = false }: TextOverflowOptions): () => void {
  const view = node.ownerDocument.defaultView
  if (!view) return () => {}
  const trigger = captionBoundary(node)
  const reduced = view.matchMedia?.('(prefers-reduced-motion: reduce)')
  let live = true, hovered = false, focused = false, max = 0, inlineSign = 1
  let frame: number | null = null, measureFrame: number | null = null
  const flag = (name: string, value: boolean) => {
    if (node.hasAttribute(name) !== value) node.toggleAttribute(name, value)
  }
  const inset = (side: string, value: number) => {
    const name = `--uf-overflow-outset-${side}`, next = `${value}px`
    const current = node.style.getPropertyValue(name)
    // The CSS fallback is already zero. Writing 0px on every new caption
    // invalidates layout before the next sibling can measure its content.
    if (!current && !value) return
    if (current !== next) node.style.setProperty(name, next)
  }
  const position = () => Math.max(0, Math.min(max, inlineSign * node.scrollLeft))
  let scrolled = false
  const edges = () => {
    const current = max ? position() : 0
    scrolled = current > 0
    // Width metrics round to CSS pixels; native scroll positions are fractional.
    flag('data-uf-overflow-start', current > 1)
    flag('data-uf-overflow-end', max - current > 1)
    flag('data-uf-overflow-rtl', inlineSign < 0)
  }
  const cancelMotion = () => {
    if (frame !== null) view.cancelAnimationFrame(frame)
    frame = null
  }
  const stop = (reset = false) => {
    cancelMotion()
    if (reset && scrolled) node.scrollLeft = 0
    edges()
  }
  const start = () => {
    stop()
    if (!revealOnHover || reduced?.matches || max <= 0 || (!hovered && !focused)) return
    const from = position()
    const speed = Number.parseFloat(view.getComputedStyle(node).getPropertyValue('--uf-text-overflow-speed')) || 45
    if (speed <= 0) return
    const duration = (max - from) * 1000 / speed
    if (duration <= 0) return
    let started: number | null = null
    const tick = (time: number) => {
      if (!live) return
      started ??= time
      const progress = Math.min(1, (time - started) / duration)
      node.scrollLeft = inlineSign * (from + (max - from) * progress)
      edges()
      frame = progress < 1 ? view.requestAnimationFrame(tick) : null
    }
    frame = view.requestAnimationFrame(tick)
  }
  const measure = () => {
    measureFrame = null
    if (!live) return
    // Hidden/unlaid-out captions have no visible edge. In particular, avoid
    // resolving inherited styles for every label in a hidden calendar/grid.
    // ResizeObserver measures them when their box becomes available.
    if (!node.clientWidth) { max = 0; stop(true); return }
    inlineSign = logicalInlineEdges(node, 1, -1)[0]
    // A composed Text owns its leaf window. Intermediary label slots pass its
    // paint through rather than adding a second mask or scroll position.
    const delegated = node.querySelector('[data-uf-overflow]') !== null
    max = delegated ? 0 : Math.max(0, node.scrollWidth - node.clientWidth)
    const outsets = indicator === 'fade' && max > 1 ? measureCaptionOutsets(node, trigger) : [0, 0]
    inset('start', outsets[0]); inset('end', outsets[1])
    max = delegated ? 0 : Math.max(0, node.scrollWidth - node.clientWidth)
    if (!max && scrolled) node.scrollLeft = 0
    start()
  }
  const schedule = () => {
    if (live && measureFrame === null) measureFrame = view.requestAnimationFrame(measure)
  }
  const enter = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    hovered = true; measure()
  }
  const leave = () => { hovered = false; if (!focused) stop(true); schedule() }
  const focus = () => {
    focused = trigger.matches(':focus-visible') || !!trigger.querySelector(':focus-visible')
    measure()
  }
  const blur = (event: FocusEvent) => {
    if (event.relatedTarget instanceof view.Node && trigger.contains(event.relatedTarget)) return
    focused = false; if (!hovered) stop(true); schedule()
  }
  const reduce = () => { if (reduced?.matches) stop(true); else start() }
  const unsubscribe = subscribeEnvironment(node, schedule)
  const mutation = new view.MutationObserver(schedule)
  mutation.observe(trigger, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] })
  node.addEventListener('scroll', edges, { passive: true })
  trigger.addEventListener('pointerenter', enter)
  trigger.addEventListener('pointerleave', leave)
  trigger.addEventListener('focusin', focus)
  trigger.addEventListener('focusout', blur)
  trigger.addEventListener('transitionend', schedule)
  if (revealOnHover) reduced?.addEventListener('change', reduce)
  hovered = trigger.matches(':hover')
  measure()
  return () => {
    // React runs layout cleanup while siblings are being removed. Reading
    // scrollLeft here would synchronously lay out the remaining tree per label.
    live = false; cancelMotion()
    if (measureFrame !== null) view.cancelAnimationFrame(measureFrame)
    unsubscribe(); mutation.disconnect()
    node.removeEventListener('scroll', edges)
    trigger.removeEventListener('pointerenter', enter)
    trigger.removeEventListener('pointerleave', leave)
    trigger.removeEventListener('focusin', focus)
    trigger.removeEventListener('focusout', blur)
    trigger.removeEventListener('transitionend', schedule)
    reduced?.removeEventListener('change', reduce)
    if (scrolled) node.scrollLeft = 0
    for (const side of ['start', 'end']) node.style.removeProperty(`--uf-overflow-outset-${side}`)
    for (const edge of ['start', 'end', 'rtl']) node.removeAttribute(`data-uf-overflow-${edge}`)
  }
}

