import { useBodyScrollLock } from '../use-body-scroll-lock'
import { usePortalTarget } from '../use-portal-target'
import { useResponsiveOverlaySurface, type ResponsiveOverlaySurface } from '../use-responsive-overlay-surface'

export type { ResponsiveOverlaySurface } from '../use-responsive-overlay-surface'

/** Menus always portal. A select can also render its sheet in place. */
export function useChoiceSurface(
  surface: ResponsiveOverlaySurface,
  open: boolean,
  mount: 'portal' | 'inline-sheet',
) {
  const resolved = useResponsiveOverlaySurface(surface)
  const portalTarget = usePortalTarget()
  const isSheet = resolved === 'sheet'
  useBodyScrollLock(open && isSheet && (mount === 'inline-sheet' || portalTarget !== null))
  return { resolved, isSheet, portalTarget }
}
