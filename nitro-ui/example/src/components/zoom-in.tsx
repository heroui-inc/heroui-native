import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { View, type ViewRef } from 'nitro-ui-renderer'

/**
 * Reanimated's `entering={ZoomIn}` with NitroUI's native spring: the view scales up from
 * zero when it mounts. Give it a new `key` to play it again.
 */
export function ZoomIn({ children }: { children: ReactNode }) {
  const view = useRef<ViewRef>(null)
  useLayoutEffect(() => {
    const current = view.current
    if (!current) return
    current.setScale(0, 0, 1)
    current.animateSpring(0.3, 0.8, () => current.setScale(1, 1, 1)).startAnimation()
  }, [])
  return <View ref={view}>{children}</View>
}
