import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/BlurView'

/**
 * Blurs what is behind it, like the sheet's `dimBlur`. iOS uses `UIVisualEffectView`. Android 12+
 * blurs the app's views below the full-window layer holding it (an overlay); older versions tint.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridBlurView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridBlurView' } })
export declare class BlurView extends View {
  public constructor()
  /** A `UIBlurEffect.Style` name (`BackgroundBlur`), e.g. `dark` or `system-ultra-thin-material-dark`. */
  blurStyle: string | undefined
  /** How strong the blur is, from 0 to 1. Defaults to 1. */
  intensity: number
}
