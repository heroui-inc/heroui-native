import { useCallback, useContext, useEffect, useRef, useSyncExternalStore } from 'react'
import { PortalContext, ROOT_HOST_NAME } from './PortalRegistry'

const noSubscription = () => () => {}
const noVersion = () => 0

/**
 * Manages the portals of one host imperatively.
 * @param hostName The `name` of the `PortalHost`; `root` (the provider's full-window host) by default.
 */
export function usePortal(hostName: string = ROOT_HOST_NAME) {
  const registry = useContext(PortalContext)
  useSyncExternalStore(registry?.subscribe ?? noSubscription, registry?.getVersion ?? noVersion)
  /** Whether a `PortalHost` with the given `hostName` is currently mounted. */
  const isHostAvailable = registry?.getHost(hostName) !== undefined
  /**
   * Removes a portal from the host. Re-renders don't restore it, but a new portal mounted with the
   * same name shows again.
   */
  const removePortal = useCallback((name: string) => registry?.removePortal(hostName, name), [registry, hostName])
  return { isHostAvailable, removePortal }
}

/**
 * Android Back while the `root` host is shown. Return true to handle it; otherwise it goes to the
 * previous handler, then to whatever is below the layer. The newest handler runs first.
 */
export function usePortalBackHandler(handler: () => boolean) {
  const registry = useContext(PortalContext)
  const latest = useRef(handler)
  latest.current = handler
  useEffect(() => registry?.addBackHandler(() => latest.current()), [registry])
}
