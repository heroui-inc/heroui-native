import { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Application,
  View,
  useRootContext,
  viewPropsSetters,
  type ReactRoot,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer'
import { RendererContext } from './RendererContext'
import { PortalContext } from './PortalRegistry'

export interface PortalHostProps extends Pick<ViewProps, 'className' | 'style' | 'layout'> {
  /** Identifies the host; `<Portal hostName>` renders into the host with this name. */
  name: string
}

/**
 * An anchor that portals render into. It is just another view, so give it a size (portals fill it):
 * with a zero size, content laid out with flex may not show.
 */
export function PortalHost({ name, className, style, layout }: PortalHostProps) {
  const registry = useContext(PortalContext)
  if (registry === undefined) throw new Error('PortalHost must be rendered inside a PortalProvider.')
  const renderer = useContext(RendererContext)
  if (renderer === undefined) throw new Error('PortalHost must be rendered inside a NitroUI root.')
  const controller = useRootContext()
  const hostRef = useRef<ViewRef>(null)
  // The portals' root: a native child of the host outside the page's layout, laid out on its own
  // at the host's size.
  const [content] = useState(() => Application.createView())
  const root = useMemo<ReactRoot>(() => ({ rootView: content }), [content])

  useLayoutEffect(() => {
    const host = hostRef.current
    if (host === null) return
    host.appendChild(content)
    let contentLayout: ViewProps['layout']
    const followHostSize = () => {
      const { width, height } = host.getFrame()
      if (contentLayout?.width === width && contentLayout?.height === height) return
      const next = { width, height }
      viewPropsSetters.layout!(content, next, contentLayout)
      contentLayout = next
      renderer.requestPortalLayout(root)
    }
    followHostSize()
    const removeLayoutListener = renderer.addLayoutListener(followHostSize)
    const removeHost = registry.addHost(name, {
      root,
      controller,
      requestLayout: () => renderer.requestPortalLayout(root),
      retain: () => () => {},
    })
    return () => {
      removeHost()
      removeLayoutListener()
      host.removeChild(content)
    }
  }, [name, registry, renderer, controller, content, root])

  return <View ref={hostRef} className={className} style={style} layout={layout} />
}
