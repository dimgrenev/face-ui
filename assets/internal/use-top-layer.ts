import type { RefObject } from 'react'
import { useIsomorphicLayoutEffect } from '../adapters/react/use-isomorphic-layout-effect'
import { isLayerConnected } from '../runtime/layers'

/** Native paint transport only: the caller remains the visibility/layer owner.
 * Retains a scoped portal's CSS inheritance without extending its scroll area. */
export function useTopLayer({ ref, open, enabled, portalContainer }: {
  ref: RefObject<HTMLElement | null>
  open: boolean
  enabled: boolean
  portalContainer: HTMLElement | null
}): void {
  useIsomorphicLayoutEffect(() => {
    const node = ref.current
    if (!enabled || !isLayerConnected(node) || typeof node.showPopover !== 'function') return
    if (open && !node.matches(':popover-open')) node.showPopover()
    if (!open && node.matches(':popover-open')) node.hidePopover()
    return () => { if (node.matches(':popover-open')) node.hidePopover() }
  }, [ref, open, enabled, portalContainer])
}
