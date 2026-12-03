import { Android, iOS } from 'nitro-core'
import type { View, ViewController } from 'nitro-ui-renderer/hybrids'
import type { DetentInfo } from './DetentInfo'

export * from '#nitro/BottomSheetView'
export * from '#nitro/BottomSheetContentView'

/** `detents` value for `'auto'`: the content's own height. */
export const DETENT_AUTO = -1
/** `detents` value for `'peek'`. */
export const DETENT_PEEK = -2

/**
 * The native side of `NativeBottomSheet`:
 * `UISheetPresentationController` on iOS and a `BottomSheetBehavior` in the activity's content
 * on Android. It sits in the page as an empty, zero-size view and presents its `content`.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridBottomSheetView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridBottomSheetView' } })
export declare class BottomSheetView extends View {
  public constructor()

  /** What the sheet shows. Setting `undefined` closes an open sheet without a user dismissal. */
  content: BottomSheetContentView | undefined
  /** Fractions of the screen height, or `DETENT_AUTO` / `DETENT_PEEK`, lowest first. */
  detents: number[]
  /** Upper limit for the `auto` detent, in points. */
  maxContentHeight: number | undefined
  grabber: boolean
  sheetCornerRadius: number | undefined
  /** 0xRRGGBBAA */
  sheetBackgroundColor: number | undefined
  dismissible: boolean
  draggable: boolean
  dimmed: boolean
  /** The lowest detent at which the content behind is dimmed and blocked. */
  dimmedDetentIndex: number
  /** 0xRRGGBBAA */
  dimColor: number | undefined
  dimOpacity: number | undefined
  /**
   * A `UIBlurEffect.Style` name (a `BackgroundBlur`): blurs the content behind instead of
   * tinting it. Android 12+ blurs the app behind the sheet; older versions only tint.
   */
  dimBlur: string | undefined
  /**
   * `scrollableRef`: a ScrollView or List in the content. Dragging it scrolls the
   * content once the sheet is at its largest detent, and drags the sheet before that.
   */
  scrollable: View | undefined
  /**
   * The footer slot's view. Android keeps it at the sheet's visible bottom edge while the sheet
   * sits below its largest detent; iOS resizes the content with the detent, so it needs nothing.
   */
  footer: View | undefined

  /** Presents the sheet at a detent. Resolves once it is on screen. Presenting an open sheet resizes it. */
  present(index: number, animated: boolean): Promise<void>
  /** Moves an open sheet to a detent. Resolves once it settles there. */
  resize(index: number): Promise<void>
  /** Closes this sheet and every sheet presented over it. Resolves once they are gone. */
  dismiss(animated: boolean): Promise<void>
  /** Closes only the sheets presented over this one. */
  dismissStack(animated: boolean): Promise<void>

  onWillPresent: ((info: DetentInfo) => void) | undefined
  onDidPresent: ((info: DetentInfo) => void) | undefined
  onWillDismiss: (() => void) | undefined
  onDidDismiss: (() => void) | undefined
  /** The user tried to close a sheet with `dismissible: false`. */
  onDismissAttempt: (() => void) | undefined
  onDetentChange: ((info: DetentInfo) => void) | undefined
  onDragBegin: ((info: DetentInfo) => void) | undefined
  onDragChange: ((info: DetentInfo) => void) | undefined
  onDragEnd: ((info: DetentInfo) => void) | undefined
  /** Every frame the sheet moves; `realtime` is false for the final position after it settles. */
  onPositionChange: ((info: DetentInfo, realtime: boolean) => void) | undefined
  /** Android Back while the sheet is on top. Return true to handle it yourself. */
  onBackPress: (() => boolean) | undefined
}

/**
 * The sheet's content: the root of an independent React tree (a portal, like a List cell) that
 * renders into its own view controller. The layout engine solves it with automatic height for
 * `auto` detents and writes the measured frame back here, which sizes the sheet natively.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridBottomSheetContentView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridBottomSheetContentView' } })
export declare class BottomSheetContentView extends View {
  public constructor()
  /** The controller the content renders into; its size and safe area follow the sheet. */
  readonly viewController: ViewController
}
