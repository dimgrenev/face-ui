import { createContext, useContext, useRef, type HTMLAttributes } from 'react'
import { useIsomorphicLayoutEffect } from '../adapters/react/use-isomorphic-layout-effect'
import { cn } from '../utils'
import { observeTextOverflow, type TextOverflowOptions } from './text-overflow'

interface OverflowLabelProps extends HTMLAttributes<HTMLSpanElement>, TextOverflowOptions {
  enabled?: boolean
  singleLine?: boolean
}

/** A control caption lends its overflow treatment to composed Text without
 * forcing prose outside that caption into a single line. */
export const OverflowLabelContext = createContext<'fade' | 'ellipsis' | undefined>(undefined)

/** Internal caption slot; retains the component's existing span and anatomy. */
export function OverflowLabel({ enabled = true, indicator = 'fade', revealOnHover = false, singleLine = true, className, children, ...props }: OverflowLabelProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const inherited = useContext(OverflowLabelContext)
  useIsomorphicLayoutEffect(() => {
    if (enabled && ref.current) return observeTextOverflow(ref.current, { indicator, revealOnHover })
  }, [enabled, indicator, revealOnHover])
  return <OverflowLabelContext.Provider value={enabled ? indicator : inherited}>
    <span {...props} ref={ref} className={cn(className, enabled && 'uf-overflow-label', enabled && indicator === 'fade' && 'uf-overflow-mask')}
      data-uf-overflow={enabled ? indicator : undefined} data-uf-overflow-wrap={enabled && !singleLine ? '' : undefined}>{children}</span>
  </OverflowLabelContext.Provider>
}
