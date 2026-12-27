import { logicalInlineEdges } from '../runtime/keyboard'

type Box = { left: number; right: number; top: number; bottom: number }
const number = (value: string) => Number.parseFloat(value) || 0
const hasColor = (value: string) => value !== 'transparent' && !/(?:,\s*0(?:\.0+)?\)|\/\s*0(?:\.0+)?\s*\))$/.test(value)

/** Painted sibling content, rather than transparent hit boxes or hidden slots. */
function paintBoxes(node: Node, view: Window, boxes: Box[]): void {
  if (node.nodeType === 3) {
    if (!node.textContent?.trim()) return
    const range = node.ownerDocument!.createRange()
    range.selectNodeContents(node)
    boxes.push(...Array.from(range.getClientRects()))
    return
  }
  if (node.nodeType !== 1) return
  const element = node as HTMLElement, css = view.getComputedStyle(element)
  if (css.display === 'none' || css.visibility !== 'visible' || number(css.opacity) === 0) return
  // Visually-hidden naming text occupies no painted area.
  if (/^rect\(0px,? 0px,? 0px,? 0px\)$/.test(css.clip) || css.clipPath === 'inset(50%)') return
  const replaced = /^(svg|img|canvas|video|input|select|textarea)$/i.test(element.tagName)
  const paintedBox = hasColor(css.backgroundColor) || css.backgroundImage !== 'none'
    || ['Left', 'Right', 'Top', 'Bottom'].some(side =>
      number(css[`border${side}Width` as keyof CSSStyleDeclaration] as string) > 0
      && hasColor(css[`border${side}Color` as keyof CSSStyleDeclaration] as string))
  if (replaced || paintedBox) boxes.push(element.getBoundingClientRect())
  if (!replaced) for (const child of element.childNodes) paintBoxes(child, view, boxes)
}

export function captionBoundary(node: HTMLElement): HTMLElement {
  return node.closest<HTMLElement>('[data-uf-caption-boundary]')
    ?? node.closest<HTMLElement>('[data-scope="text"]') ?? node.parentElement ?? node
}

/** Insets change paint, not the nominal caption cell. All measurements are
 * converted back from viewport coordinates, including scaled Canvas previews. */
export function measureCaptionOutsets(node: HTMLElement, boundary: HTMLElement): [number, number] {
  const view = node.ownerDocument.defaultView!
  const rect = node.getBoundingClientRect(), css = view.getComputedStyle(node)
  const paddingLeft = number(css.paddingLeft), paddingRight = number(css.paddingRight)
  const border = number(css.borderLeftWidth) + number(css.borderRightWidth)
  const cssWidth = number(css.width) + (css.boxSizing === 'content-box' ? paddingLeft + paddingRight + border : 0)
  const scale = cssWidth > 0 ? rect.width / cssWidth : 1
  if (!(scale > 0)) return [0, 0]
  const nominal = { left: rect.left + paddingLeft * scale, right: rect.right - paddingRight * scale,
    top: rect.top, bottom: rect.bottom }
  const outer = boundary.getBoundingClientRect(), outerCss = view.getComputedStyle(boundary)
  // The neighbouring content retains the spacing of its owning layout. Optical
  // expansion may reclaim hidden action space, never this shared breathing room.
  const gap = number(outerCss.columnGap) * scale
  let left = outer.left + number(outerCss.borderLeftWidth) * scale
  let right = outer.right - number(outerCss.borderRightWidth) * scale
  const obstacles: Box[] = []
  for (let branch: Node = node; branch !== boundary && branch.parentNode; branch = branch.parentNode) {
    for (const sibling of branch.parentNode.childNodes) if (sibling !== branch) paintBoxes(sibling, view, obstacles)
  }
  for (const box of obstacles) {
    if (box.bottom <= nominal.top || box.top >= nominal.bottom || box.right <= box.left) continue
    if (box.right <= nominal.left) left = Math.max(left, box.right + gap)
    if (box.left >= nominal.right) right = Math.min(right, box.left - gap)
  }
  return logicalInlineEdges(node, Math.max(0, (nominal.left - left) / scale), Math.max(0, (right - nominal.right) / scale))
}
