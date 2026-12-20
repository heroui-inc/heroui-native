import { Android, iOS } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import type { ToastInsets } from './ToastInsets'
import type { ToastItemView } from './ToastItemView.nitro'

export * from '#nitro/ToastStackView'

/**
 * The toast stack: a layer above everything the app shows (navigation, presented sheets, dialogs)
 * that only takes touches on the toasts. It owns the queue, the auto-dismiss timers (paused while
 * a toast is touched), the stack layout, the enter and exit motion, swipe to dismiss and keeping
 * bottom toasts above the keyboard. It sits in the page as an empty, zero-size view.
 */
@iOS({ language: 'swift', implementation: { className: 'HybridToastStackView' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridToastStackView' } })
export declare class ToastStackView extends View {
  public constructor()

  insets: ToastInsets
  /** Toasts drawn at once; the ones behind fade out. */
  maxVisibleToasts: number
  /** The most toasts kept; showing another hides the oldest. Undefined keeps every toast. */
  maxToasts: number | undefined

  /**
   * Puts a toast in front. `duration` is in milliseconds; a negative one keeps the toast until it
   * is hidden. It enters once its content has been laid out.
   */
  show(item: ToastItemView, id: string, duration: number): void
  /** Hides toasts by id. */
  hide(ids: string[]): void
  /** Hides the front toast. */
  hideFront(): void
  hideAll(): void

  /** A toast left the queue (hidden, timed out, swiped away or over `maxToasts`). */
  onToastRemoved: ((id: string) => void) | undefined
  /** A removed toast finished its exit; its content can unmount. */
  onToastExited: ((id: string) => void) | undefined
}
