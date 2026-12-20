// Mirrors example/src/components/dialog-blur-backdrop.tsx from the React Native example.
import { BlurView, Dialog } from 'heroui-nitro'
import { useAppTheme } from '../helpers/theme'

/**
 * A blurred backdrop: a transparent Dialog.Overlay with a blur behind the dialog. The overlay's
 * own fade (and its fade while the content is swiped) shows and hides the blur.
 */
export function DialogBlurBackdrop() {
  const { isDark } = useAppTheme()
  return (
    <Dialog.Overlay className="bg-transparent">
      <BlurView
        blurStyle={isDark ? 'dark' : 'system-ultra-thin-material-dark'}
        intensity={isDark ? 0.75 : 0.5}
        layout={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
    </Dialog.Overlay>
  )
}
