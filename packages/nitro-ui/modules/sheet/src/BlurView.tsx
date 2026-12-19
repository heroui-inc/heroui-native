import { registerView, viewPropsSetters, type SharedViewProps } from 'nitro-ui-renderer'
import { BlurView as NativeBlurView } from './BlurView.nitro'
import type { BackgroundBlur } from './NativeBottomSheet.types'

export interface BlurViewProps extends Omit<SharedViewProps, 'children'> {
  /** The blur style, like the sheet's `dimBlur`. */
  blurStyle?: BackgroundBlur
  /** Blur strength from 0 to 1. Defaults to 1. */
  intensity?: number
}

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    BlurView: { view: NativeBlurView; props: BlurViewProps }
  }
}

/** Blurs the content behind it (Android 12+: the app below its overlay; older Android tints). */
export const BlurView = registerView('BlurView', () => new NativeBlurView(), {
  ...viewPropsSetters,
  blurStyle: (view, value) => { view.blurStyle = value },
  intensity: (view, value) => { view.intensity = value ?? 1 },
})
