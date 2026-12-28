import { useState, type ReactNode } from 'react'
import { PortalContext, PortalRegistry } from './PortalRegistry'
import { RootPortalHost } from './RootPortalHost'

export interface PortalProviderProps {
  children?: ReactNode
}

/**
 * Wrap the app with it to use portals. It keeps the registry of `PortalHost`s and mounts the
 * `root` host: a full-window layer above everything (navigation, bottom sheets, native modals),
 * shown only while a `<Portal hostName="root">` renders into it.
 */
export function PortalProvider({ children }: PortalProviderProps) {
  const [registry] = useState(() => new PortalRegistry())
  return (
    <PortalContext.Provider value={registry}>
      {children}
      <RootPortalHost registry={registry} />
    </PortalContext.Provider>
  )
}
