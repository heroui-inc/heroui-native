// The React Native example's KeyboardAvoidingContainer (in its text-field, text-area,
// search-field and input-group screens).
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { AnimationCurve, View, useKeyboardInset, useRootContext, type ViewRef } from 'nitro-ui-renderer'

/** Slides the content up by 15% of the window while the keyboard is open, like the RN example's. */
export const KeyboardAvoidingContainer = ({ children }: { children: ReactNode }) => {
  const view = useRef<ViewRef>(null)
  const controller = useRootContext()
  const isKeyboardOpen = useKeyboardInset() > 0
  useLayoutEffect(() => {
    const current = view.current
    if (!current) return
    const offset = isKeyboardOpen ? -controller.view.getFrame().height * 0.15 : 0
    current.animate(0.25, AnimationCurve.EaseInOut, () => current.setTranslation(0, offset, 0)).startAnimation()
  }, [isKeyboardOpen, controller])
  return <View ref={view}>{children}</View>
}
