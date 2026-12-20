import { Android, iOS } from 'nitro-core'
import type { View, ViewController } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/OverlayView'
export * from '#nitro/OverlayContentView'

/**
 * A full-window layer above everything the app shows: the navigation, presented bottom sheets and
 * native modals. iOS presents its content's controller over the top presented controller; Android
 * adds it above the activity's content, over any sheet layers. It sits in the page as an empty,
 * zero-size view.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridOverlayView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridOverlayView' } })
export declare class OverlayView extends View {
  public constructor()

  /** What the overlay shows. */
  content: OverlayContentView | undefined
  /**
   * Shows or hides the layer, without an animation of its own: content animates itself in JS and
   * hides the layer once its exit animation has finished.
   */
  isVisible: boolean
  /** Android Back while the overlay is visible. Return true to handle it; false passes it on. */
  onBackPress: (() => boolean) | undefined
}

/**
 * The overlay's content: the root of an independent React tree (a portal) that renders into its own
 * full-window view controller.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridOverlayContentView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridOverlayContentView' } })
export declare class OverlayContentView extends View {
  public constructor()
  /** The controller the content renders into; its size and safe area are the window's. */
  readonly viewController: ViewController
}
