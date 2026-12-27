import { createContext, useContext, type ReactNode } from 'react'

export interface FaceUiControlProviderProps {
  /** Default for Button, Select and SelectTrigger, including controls in portals. */
  bordered: boolean
  children: ReactNode
}

const BorderedContext = createContext(false)

/** Scope control appearance without adding a layout wrapper. */
export function FaceUiControlProvider({ bordered, children }: FaceUiControlProviderProps) {
  return <BorderedContext.Provider value={bordered}>{children}</BorderedContext.Provider>
}

export function useBorderedControl(bordered?: boolean) {
  const inherited = useContext(BorderedContext)
  return bordered ?? inherited
}
