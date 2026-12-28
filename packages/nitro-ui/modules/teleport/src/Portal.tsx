import { useContext, useId, useLayoutEffect, useSyncExternalStore, type ReactNode } from 'react'
import { RendererContext, RootLayoutContext, View, ViewControllerContext, type ViewProps } from 'nitro-ui-renderer'
import { PortalContext } from './PortalRegistry'

export interface PortalProps extends Pick<ViewProps, 'className' | 'style' | 'layout'> {
  /** The `name` of the `PortalHost` to render into. Without it, the children render in place. */
  hostName?: string
  /** Identifies the portal in its host, for `usePortal(hostName).removePortal(name)`. */
  name?: string
  children?: ReactNode
}

const FILL = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const
const noSubscription = () => () => {}
const noVersion = () => 0

/**
 * Moves its children to a `PortalHost` elsewhere in the native view hierarchy and keeps them in this
 * React tree, so context still reaches them. In a host it fills the host's whole area; portals in the
 * same host stack in mount order, the newest on top.
 */
export function Portal({ hostName, name, children, className, style, layout }: PortalProps) {
  const registry = useContext(PortalContext)
  const renderer = useContext(RendererContext)
  if (renderer === undefined) throw new Error('Portal must be rendered inside a NitroUI root.')
  // Re-render when hosts mount or unmount, or a portal is removed.
  useSyncExternalStore(registry?.subscribe ?? noSubscription, registry?.getVersion ?? noVersion)
  const key = useId()

  if (__DEV__ && hostName !== undefined && registry === undefined) {
    throw new Error(`Portal hostName="${hostName}" must be rendered inside a PortalProvider.`)
  }
  const host = hostName === undefined ? undefined : registry?.getHost(hostName)
  const isRemoved = hostName !== undefined && name !== undefined && registry?.isRemoved(hostName, name) === true

  // A new portal with a removed name shows again.
  useLayoutEffect(() => {
    if (hostName !== undefined && name !== undefined) registry?.restorePortal(hostName, name)
  }, [registry, hostName, name])

  const isActive = host !== undefined && !isRemoved
  useLayoutEffect(() => (isActive ? host.retain() : undefined), [host, isActive])

  if (hostName === undefined) {
    return (
      <View className={className} style={style} layout={layout}>
        {children}
      </View>
    )
  }
  // The host isn't mounted (yet), or the portal was removed: nothing shows.
  if (!isActive) return null

  return renderer.createPortal(
    <RootLayoutContext.Provider value={host.requestLayout}>
      <ViewControllerContext.Provider value={host.controller}>
        <View className={className} style={style} layout={{ ...FILL, ...layout }}>
          {children}
        </View>
      </ViewControllerContext.Provider>
    </RootLayoutContext.Provider>,
    host.root,
    key
  )
}
