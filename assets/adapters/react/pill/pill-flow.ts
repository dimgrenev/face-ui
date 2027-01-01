import { logicalInlineEdges } from '../../../runtime/keyboard'

type Reach = { surface: HTMLElement }
const reaches = new WeakMap<HTMLElement, Reach>()
const flows = new WeakMap<HTMLElement, ReturnType<typeof createFlow>>()

/** Layout clearance is outside nominal cells. Put each pair's clearance after
 * the preceding item: wrapped rows then start at the same text rail, too. */
function createFlow(parent: HTMLElement) {
  const view = parent.ownerDocument.defaultView!
  const members = new Set<HTMLElement>()
  const touched = new Set<HTMLElement>()
  let frame: number | null = null
  let pendingCommit = false
  let disposed = false
  const clear = () => {
    for (const cell of touched) {
      cell.removeAttribute('data-uf-outset-after')
      cell.style.removeProperty('--uf-outset-gap-after')
    }
    touched.clear()
  }
  const update = () => {
    frame = null
    if (!members.size) { dispose(); return }
    const desired = new Map<HTMLElement, { gap: number; after: string }>()
    const apply = () => {
      for (const cell of touched) if (!desired.has(cell)) {
        cell.removeAttribute('data-uf-outset-after')
        cell.style.removeProperty('--uf-outset-gap-after')
      }
      touched.clear()
      for (const [cell, { gap, after }] of desired) {
        const value = `${gap}px`
        if (cell.style.getPropertyValue('--uf-outset-gap-after') !== value) cell.style.setProperty('--uf-outset-gap-after', value)
        if (cell.getAttribute('data-uf-outset-after') !== after) cell.setAttribute('data-uf-outset-after', after)
        touched.add(cell)
      }
    }
    const layout = view.getComputedStyle(parent)
    const flex = layout.display.includes('flex')
    if (layout.display.includes('grid') || flex && !layout.flexDirection.startsWith('row')) { apply(); return }
    const boxes: HTMLElement[] = []
    const collect = (node: Element) => {
      const el = node as HTMLElement, css = view.getComputedStyle(el)
      if (css.display === 'contents') { Array.from(el.children).forEach(collect); return }
      if (css.display === 'none' || css.position === 'absolute' || css.position === 'fixed' || !el.getClientRects().length) return
      boxes.push(el)
    }
    Array.from(parent.children).forEach(collect)
    if (!flex && boxes.some(el => !view.getComputedStyle(el).display.startsWith('inline'))) { apply(); return }
    if (flex) boxes.sort((a, b) => Number(view.getComputedStyle(a).order) - Number(view.getComputedStyle(b).order))
    const reverse = layout.flexDirection === 'row-reverse'
    for (let i = 0; i + 1 < boxes.length; i++) {
      const cell = boxes[i], next = boxes[i + 1]
      const read = (item: HTMLElement) => {
        const surface = reaches.get(item)?.surface
        if (!surface) return [0, 0] as const
        const css = view.getComputedStyle(surface)
        const physical = logicalInlineEdges(surface,
          parseFloat(css.getPropertyValue('--uf-pill-extra-start')) || 0,
          parseFloat(css.getPropertyValue('--uf-pill-extra-end')) || 0)
        return logicalInlineEdges(parent, ...physical)
      }
      const own = read(cell), incoming = read(next)
      const gap = reverse ? own[0] + incoming[1] : own[1] + incoming[0]
      if (!gap) continue
      desired.set(cell, { gap, after: reverse ? 'start' : 'end' })
    }
    apply()
  }
  const schedule = () => { if (!disposed && frame === null) frame = view.requestAnimationFrame(update) }
  // Coalesce the whole React commit before painting or handling the next input.
  // Effect cleanup/setup must not temporarily remove row clearance and clamp a
  // scroller to a smaller scrollWidth while its focused item is being revealed.
  const commit = () => {
    if (pendingCommit || disposed) return
    pendingCommit = true
    view.queueMicrotask(() => {
      pendingCommit = false
      if (disposed) return
      if (frame !== null) view.cancelAnimationFrame(frame)
      update()
    })
  }
  const resize = typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(schedule) : null
  resize?.observe(parent)
  const mutation = new view.MutationObserver(schedule)
  // Descendant visibility/order changes may leave the parent's size unchanged.
  // Idempotent writes above keep our own style mutations from scheduling a loop.
  mutation.observe(parent, { subtree: true, childList: true, attributes: true, attributeFilter: ['dir', 'class', 'style', 'hidden'] })
  const direction = new view.MutationObserver(schedule)
  direction.observe(parent.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: ['dir'] })
  view.addEventListener('resize', schedule)
  const dispose = () => {
    disposed = true
    if (frame !== null) view.cancelAnimationFrame(frame)
    resize?.disconnect(); mutation.disconnect(); direction.disconnect()
    view.removeEventListener('resize', schedule)
    clear(); flows.delete(parent)
  }
  return { members, schedule, commit }
}

export function acquirePillFlow(wrapper: HTMLElement, surface: HTMLElement) {
  // Composed fields keep labels/proxies inside their own nominal cell.
  const composed = wrapper.closest<HTMLElement>('[data-uf-outset-cell]')
  const enclosing = wrapper.parentElement?.closest('.uf-membrane')
  const cell = composed && (!enclosing || !composed.contains(enclosing)) ? composed : wrapper
  const parent = cell.parentElement!
  let flow = flows.get(parent)
  if (!flow) { flow = createFlow(parent); flows.set(parent, flow) }
  flow.members.add(cell)
  return {
    publish() {
      reaches.set(cell, { surface })
      flow.commit()
    },
    release() {
      reaches.delete(cell); flow.members.delete(cell)
      // A render releases every sibling before the new geometry batch
      // mounts. Let publish() commit the replacement set atomically. Only
      // a true removal needs the frame fallback to prune stale cell gaps.
      flow.schedule()
    },
  }
}
