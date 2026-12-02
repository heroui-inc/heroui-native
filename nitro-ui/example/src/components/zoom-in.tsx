import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { View, type ViewProps, type ViewRef } from 'nitro-ui-renderer'

type EnteringProps = Omit<ViewProps, 'children'> & {
  children?: ReactNode
  className?: string
  /** Start scale. */
  scale?: number
  /** Start horizontal offset, in points (negative = from the left). */
  x?: number
  /** Start opacity. */
  opacity?: number
}

/**
 * Reanimated's `entering` animations (ZoomIn, FadeInLeft/Right) with NitroUI's native spring:
 * the view starts scaled, offset or transparent and springs to rest when it mounts. Give it a
 * new `key` to play it again.
 */
export function Entering({ children, scale = 1, x = 0, opacity = 1, ...rest }: EnteringProps) {
  const view = useRef<ViewRef>(null)
  useLayoutEffect(() => {
    const current = view.current
    if (!current) return
    current.setScale(scale, scale, 1)
    current.setTranslation(x, 0, 0)
    current.opacity = opacity
    current
      .animateSpring(0.3, 0.8, () => {
        current.setScale(1, 1, 1)
        current.setTranslation(0, 0, 0)
        current.opacity = 1
      })
      .startAnimation()
    // Only on mount, like a Reanimated `entering` animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <View ref={view} {...rest}>
      {children}
    </View>
  )
}

/** `entering={ZoomIn}` */
export function ZoomIn({ children, from = 0 }: { children: ReactNode; from?: number }) {
  return <Entering scale={from}>{children}</Entering>
}
