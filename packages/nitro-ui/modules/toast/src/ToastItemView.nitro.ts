import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import type { ToastPlacement } from './ToastPlacement'
import type { ToastStackAnimation } from './ToastStackAnimation'

export * from '#nitro/ToastItemView'

/**
 * One toast: the root of the independent React tree its content renders into. The layout engine
 * writes the content's size back here, which the stack uses for its natural height. `Toast.Root`
 * sets the rest from its props.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridToastItemView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridToastItemView' } })
export declare class ToastItemView extends View {
  public constructor()

  placement: ToastPlacement
  /** Swipe toward the screen edge to dismiss. */
  isSwipeable: boolean
  /** False turns off every animation of this toast: it moves and appears instantly. */
  isAnimated: boolean
  /** False leaves the stack position (offset, scale, opacity, height, covers) to you. */
  isStackStyleActive: boolean
  stackAnimation: ToastStackAnimation
  /** The toast surface color (0xRRGGBBAA), for the covers that hide stacked toasts' content. */
  coverColor: number | undefined
  /** The toast surface corner radius in points, for clipping and the covers. */
  surfaceCornerRadius: number
  /** Draws heroui's overlay shadow under the toast (light themes). */
  hasShadow: boolean
  /**
   * The toast surface's left edge within the toast, in points. A surface narrower than the stack
   * (a centered pill) casts its shadow and gets its covers there, not across the whole width.
   */
  surfaceX: number
  /** The toast surface's width in points; 0 is the toast's full width. */
  surfaceWidth: number
}
