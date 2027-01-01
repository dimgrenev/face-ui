import { cloneElement, useRef, useState, type ReactElement, type Ref } from 'react'
import { useEventCallback } from './use-event-callback'
import { inertProp } from './inert-prop'
import { useComposedRefs } from './use-composed-refs'
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect'
import type { FloatingSide } from './floating/placement'

type Placement = FloatingSide | 'inline' | 'sheet' | 'backdrop' | 'drawer-left' | 'drawer-right'
type Props = {
  /** A single host or ref-forwarding surface. No new layout or positioning boundary. */
  children: ReactElement | null
  open?: boolean
  /** Start only after the positioner has resolved collisions. */
  ready?: boolean
  /** Inline groups grow in flow. Floating sides describe the final placement. */
  side?: Placement
  /** Keep existing hidden panels mounted for focus, form and scroll state. */
  keepMounted?: boolean
  onExitComplete?: () => void
}

function origin(side: Placement, distance: string): string {
  switch (side) {
    case 'top': return `0 ${distance}`
    case 'left': return `${distance} 0`
    case 'right': return `calc(-1 * ${distance}) 0`
    case 'drawer-left': return '-100% 0'
    case 'drawer-right': return '100% 0'
    case 'sheet': return '0 100%'
    case 'backdrop': return 'none'
    default: return `0 calc(-1 * ${distance})`
  }
}

// A moving flyout can temporarily overlap its anchor. Aim and attach to its
// resting box, otherwise a first-frame overlap incorrectly cancels hover.
export function restingRect(node: Element) {
  const box = node.getBoundingClientRect()
  const boundary = node.closest<HTMLElement>('[data-uf-reveal]')
  if (!boundary || !['left', 'right', 'top', 'bottom'].includes(boundary.dataset.ufReveal ?? '')) return box
  const offset = boundary.ownerDocument.defaultView?.getComputedStyle(boundary).translate
  if (!offset || offset === 'none') return box
  const [x, y = 0] = offset.split(' ').map(value => parseFloat(value))
  if (!Number.isFinite(x) || !Number.isFinite(y)) return box
  return new DOMRect(box.x - x, box.y - y, box.width, box.height)
}

const revealId = 'uf-reveal'

/** A programmatic selection needs its actual scroll geometry before paint.
 * Finish only the opening ancestors of the requested row, never sibling motion. */
export function finishRevealsForSelection(row: Element) {
  for (let node = row.parentElement; node; node = node.parentElement) {
    if (node.dataset.ufReveal !== 'inline') continue
    for (const motion of node.getAnimations?.() ?? []) {
      if (motion.id === revealId) motion.finish()
    }
  }
}

// Animate the positioning boundary itself. Relative offsets between the panel,
// its membrane and the highlighted option stay invariant during placement.
function move(node: HTMLElement, open: boolean, side: Placement, previous?: Animation) {
  const view = node.ownerDocument.defaultView
  if (!view || !node.animate || view.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    previous?.cancel()
    return
  }
  const style = view.getComputedStyle(node)
  const time = style.getPropertyValue('--uf-layout-motion-duration').trim()
  const duration = parseFloat(time) * (time.endsWith('ms') ? 1 : 1000)
  const easing = style.getPropertyValue('--uf-layout-motion-easing').trim()
  const inline = side === 'inline'
  const interrupted = previous && previous.playState !== 'finished'
    ? { opacity: style.opacity, translate: style.translate, ...(inline && { height: style.height }) }
    : null
  previous?.cancel()
  if (!(duration > 1) || !easing || !node.getClientRects().length) return

  const shown: Keyframe = { opacity: style.opacity, translate: style.translate }
  const hidden: Keyframe = { opacity: 0, translate: origin(side, 'var(--uf-spacing-2)') }
  if (inline) {
    shown.height = style.height
    hidden.height = '0px'
    // Clipping must not create a scrollport for sticky tree rows.
    shown.overflow = hidden.overflow = 'clip'
    shown.minHeight = hidden.minHeight = '0px'
  }
  const from = open ? hidden : shown
  return node.animate([{ ...from, ...interrupted }, open ? shown : hidden], { id: revealId, duration, easing, fill: 'both' })
}

/** Only an exiting subtree is retained. It stops accepting input on the closing commit. */
export function Reveal({ children, open = !!children, side = 'inline', ready = true, keepMounted, onExitComplete }: Props) {
  const exited = useEventCallback(onExitComplete)
  const visible = open && !!children
  const [retained, setRetained] = useState<ReactElement | null>(null)
  if (visible && children !== retained) setRetained(children)
  const element = visible ? children : retained ?? (keepMounted ? children : null)
  const host = useRef<HTMLElement>(null)
  const childRef = element && (Object.getOwnPropertyDescriptor(element.props, 'ref')?.value ??
    Object.getOwnPropertyDescriptor(element, 'ref')?.value) as Ref<HTMLElement> | undefined
  const ref = useComposedRefs(childRef ?? undefined, host)
  const active = useRef<Animation | undefined>(undefined)
  const entered = useRef(side === 'inline' && visible)
  const placement = useRef(side)

  useIsomorphicLayoutEffect(() => {
    if (visible && !ready) return
    if (visible) placement.current = side
    if (entered.current === visible) {
      if (!visible && !retained) {
        active.current?.cancel()
        active.current = undefined
      } else if (!visible && !active.current) setRetained(null)
      return
    }
    entered.current = visible
    const node = host.current
    const animation = node && move(node, visible, placement.current, active.current)
    if (!animation) {
      active.current = undefined
      if (!visible) {
        setRetained(null)
        exited()
      }
      return
    }
    active.current = animation
    const finish = () => {
      if (active.current !== animation) return
      // Hold the final collapsed frame until React hides or removes the host.
      if (!visible) {
        setRetained(null)
        exited()
      } else {
        active.current = undefined
        animation.cancel()
      }
    }
    void animation.finished.then(finish, finish)
  }, [visible, ready, side, !!retained, exited])

  useIsomorphicLayoutEffect(() => () => {
    active.current?.cancel()
    active.current = undefined
    entered.current = side === 'inline' && visible
  }, [])

  if (!element) return null
  return cloneElement(element as ReactElement<Record<string, unknown>>, {
    ref,
    ...(!visible && retained && { ...inertProp(true), 'aria-hidden': true }),
    ...(!visible && !retained && { hidden: true }),
    'data-uf-reveal': visible ? side : retained ? 'closing' : undefined,
  })
}
