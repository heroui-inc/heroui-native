import type { EntryOrExitLayoutType } from 'react-native-reanimated';
import type { Motion, WithDisableAll } from '../../helpers/internal/motion';

/**
 * Toast variant types
 */
export type ToastVariant =
  | 'default'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger';

/**
 * Toast placement types
 */
export type ToastPlacement = 'top' | 'bottom';

/**
 * Direction a toast in a collapsed stack is swiped in to dismiss it
 * - `'vertical'`: towards the screen edge it sits at (up for `top`
 *   placement, down for `bottom`)
 * - `'horizontal'`: to the left or to the right
 * - `'both'`: either of the two
 */
export type ToastSwipeDirection = 'vertical' | 'horizontal' | 'both';

/**
 * A toast's entering or exiting animation per placement: a Reanimated
 * preset, `Keyframe` or worklet for top toasts and one for bottom toasts.
 */
export interface ToastPresenceByPlacement {
  top?: EntryOrExitLayoutType;
  bottom?: EntryOrExitLayoutType;
}

/**
 * Motion of a toast. The stack, the swipe and the expanded list run on the
 * UI thread; this times them.
 * - `undefined`: default motion
 * - `false`: the toast moves in the stack and appears at once; it can still
 *   be swiped away
 * - `'disable-all'`: the same, for the toast and every part inside it
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for its moves in the stack (300 ms by default), plus the keys
 *   below
 *
 * The stack's look (toasts behind the front one offset by 10 and scaled to
 * 0.97, fading out past the visible ones) is fixed.
 *
 * @example
 * <Toast animation={{ duration: 400, bounce: 0.2, wiggle: false }} />
 */
export type ToastRootAnimation = WithDisableAll<
  | false
  | (Motion & {
      /**
       * Timing of each half of a wiggle pulse (`toast.wiggle()`, or a
       * repeated `toast.show()`); `false` turns the wiggle off.
       * @default { duration: 125 }
       */
      wiggle?: Motion | false;
      /**
       * The entrance: a timing for the default slide (`{ duration, bounce }`
       * or `{ duration, easing }`), or a preset per placement. The default
       * slides in with a spring.
       */
      entering?: Motion | ToastPresenceByPlacement;
      /**
       * The exit: a timing for the default slide, or a preset per
       * placement. The default slides towards the screen edge, scales to
       * 0.97 and fades to half over 150 ms.
       */
      exiting?: Motion | ToastPresenceByPlacement;
    })
>;

/**
 * Presentation options shared by `Toast.Root`, the provider's global
 * `defaultProps` and the `toast.show()` config.
 *
 * Declared in this leaf module so `providers/toast/types` can consume it
 * without importing `toast.types`, which itself depends on the provider types.
 */
export interface ToastBaseConfig {
  /**
   * Visual variant of the toast
   * @default 'default'
   */
  variant?: ToastVariant;
  /**
   * Placement of the toast
   * @default 'top'
   */
  placement?: ToastPlacement;
  /**
   * Whether the toast can be swiped to dismiss and dragged with rubber effect
   * @default true
   */
  isSwipeable?: boolean;
  /**
   * Direction the toast is swiped in to dismiss it while the stack is
   * collapsed. In an expanded stack a toast is always dismissed with a
   * horizontal swipe, whatever this is set to.
   * @default 'vertical'
   */
  swipeDirection?: ToastSwipeDirection;
  /** How the toast moves, see {@link ToastRootAnimation} */
  animation?: ToastRootAnimation;
}
