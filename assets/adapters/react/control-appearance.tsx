import { createContext, useContext, type ReactNode } from 'react'
import { invalidProp } from '../../runtime/props'

/** Painted single-line height in CSS pixels. Membranes sit outside this box. */
export type ControlHeight = 20 | 24 | 28 | 32 | 36 | 40 | 44 | 48 | 52 | 56 | 60 | 64

export interface ControlSizing {
  /** Minimum single-line height in px (20–64, step 4), excluding the outer membrane. */
  controlHeight?: ControlHeight
}

export interface FaceUiControlProviderProps extends ControlSizing {
  /** Default for Button, Select and SelectTrigger, including controls in portals. */
  bordered?: boolean
  children: ReactNode
}

/** Isolated icon controls share the Tile's surface, including through wrappers. */
export const TileActionContext = createContext(false)
const BorderedContext = createContext(false)
const HeightContext = createContext<ControlHeight | undefined>(undefined)

function readHeight(value?: ControlHeight) {
  if (value === undefined || (Number.isInteger(value) && value >= 20 && value <= 64 && value % 4 === 0))
    return value
  invalidProp('Control', 'controlHeight', value, 'inheriting the default height')
  return undefined
}

/** Scope control appearance without adding a layout wrapper. */
export function FaceUiControlProvider({ bordered, controlHeight, children }: FaceUiControlProviderProps) {
  const border = useBorderedControl(bordered)
  const inheritedHeight = useContext(HeightContext)
  return (
    <BorderedContext.Provider value={border}>
      <HeightContext.Provider value={readHeight(controlHeight) ?? inheritedHeight}>
        {children}
      </HeightContext.Provider>
    </BorderedContext.Provider>
  )
}

export function useBorderedControl(bordered?: boolean) {
  const inherited = useContext(BorderedContext)
  return bordered ?? inherited
}

/** Keep an explicit compound control height above a provider's fallback
 * on its nested controls. Apply the same attributes at portal boundaries. */
export function useControlHeight(controlHeight?: ControlHeight) {
  const inherited = useContext(HeightContext)
  const height = readHeight(controlHeight)
  return height === undefined
    ? { 'data-uf-control-default': inherited }
    : { 'data-uf-control-height': height }
}
