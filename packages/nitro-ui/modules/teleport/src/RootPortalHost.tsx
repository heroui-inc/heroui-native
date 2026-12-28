import { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useRootContext, viewPropsSetters, type ReactRoot, type ViewProps } from 'nitro-ui-renderer'
import { RendererContext } from './RendererContext'
import { OverlayContentView, OverlayView } from './OverlayView.nitro'
import { OverlayViewHost } from './OverlayViewHost'
import { ROOT_HOST_NAME, type PortalRegistry } from './PortalRegistry'
import { useControllerSize } from './useControllerSize'

/**
 * The `root` host: a full-window layer above the navigation, presented bottom sheets and native
 * modals. The layer is shown only while a portal renders into it, so it never blocks the app when
 * empty. Android Back while it is shown goes to the newest `usePortalBackHandler`.
 */
export function RootPortalHost({ registry }: { registry: PortalRegistry }) {
  const [overlay] = useState(() => new OverlayView())
  const [content] = useState(() => new OverlayContentView())
  const pageSize = useControllerSize(useRootContext())
  const size = useControllerSize(content.viewController)
  // Before the layer is first shown its controller has no size yet: lay out at the page's.
  const width = size.width || pageSize.width
  const height = size.height || pageSize.height

  const renderer = useContext(RendererContext)
  if (renderer === undefined) throw new Error('PortalProvider must be rendered inside a NitroUI root.')
  const root = useMemo<ReactRoot>(() => ({ rootView: content }), [content])

  const rootLayout = useRef<ViewProps['layout']>(undefined)
  useLayoutEffect(() => {
    const next = { width, height }
    viewPropsSetters.layout!(content, next, rootLayout.current)
    rootLayout.current = next
    renderer.requestPortalLayout(root)
  }, [content, width, height, renderer, root])

  useLayoutEffect(() => {
    overlay.onBackPress = () => registry.handleBackPress()
    let portals = 0
    const removeHost = registry.addHost(ROOT_HOST_NAME, {
      root,
      controller: content.viewController,
      requestLayout: () => renderer.requestPortalLayout(root),
      retain: () => {
        // The host has set `content` in an earlier commit, so the layer can show it now.
        if (portals++ === 0) overlay.isVisible = true
        let released = false
        return () => {
          if (released) return
          released = true
          if (--portals === 0) overlay.isVisible = false
        }
      },
    })
    return () => {
      removeHost()
      overlay.isVisible = false
    }
  }, [overlay, content, registry, renderer, root])

  return <OverlayViewHost overlay={overlay} content={content} layout={{ position: 'absolute', width: 0, height: 0 }} />
}
