import { createContext, useContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import type { ToastStackState, ToastWiggleEvent } from './toast-store';
import type {
  ToastDismiss,
  ToastExpansionControls,
  ToastTimerControls,
} from './types';

/**
 * Per-item state the toast provider hands to the toast it renders.
 * Kept out of `ToastComponentProps` because custom toast components spread
 * those props onto `Toast` and this state is an internal rendering detail.
 */
export interface ToastItemContextValue {
  /**
   * Whether the toast sits behind the visible stack (`index` is beyond
   * `maxVisibleToasts`), where it is fully transparent. Such a toast mounts
   * and unmounts without its entering / exiting layout animation, so it never
   * flashes into view while it is hidden.
   */
  isBehindStack: boolean;
  /**
   * Whether the toast is stacked behind the front toast of a collapsed
   * stack. Its content is faded out there, so the toast is hidden from
   * screen readers too. `false` for the front toast and in an expanded
   * stack.
   */
  isStacked?: boolean;
  /**
   * Counts the changes of the toast made with `toast.update()` or by a
   * promise toast that settles. A text that changes together with it
   * crossfades; a text that changes on its own (a counter, a percentage
   * kept in the component's state) is swapped without an animation.
   */
  updateVersion?: number;
  /**
   * Stack layout (count, positions, front toast) read on the UI thread.
   * Undefined when a `Toast` is rendered outside the provider; the `index`
   * and `total` props are used then.
   */
  stack?: SharedValue<ToastStackState>;
  /**
   * Reads the stack layout on the JS thread. The first run of an animated
   * style happens on the JS thread at mount; reading `stack` there would
   * block on a synchronous call to the UI thread.
   */
  getStack?: () => ToastStackState;
  /**
   * `1` while the front toast is dragged. The toast right behind it shows
   * its content during the drag, so it is readable as the front one is
   * swiped away.
   */
  frontDrag?: SharedValue<number>;
  /**
   * Pauses / resumes the auto-dismiss timer, e.g. while the toast is dragged
   */
  timers?: ToastTimerControls;
  /**
   * The latest wiggle request. The toast it names plays its wiggle
   * animation.
   */
  wiggle?: SharedValue<ToastWiggleEvent>;
  /**
   * Expanded state of the stack. Undefined when the stack cannot be
   * expanded.
   */
  expansion?: ToastExpansionControls;
  /**
   * Hides a toast with the reason passed to its `onHide` (a swipe, the
   * close button). Outside the provider the `hide` prop is used instead.
   */
  dismiss?: ToastDismiss;
}

const ToastItemContext = createContext<ToastItemContextValue>({
  isBehindStack: false,
});

/**
 * Reads the per-item state of the toast currently rendered by the provider.
 */
export function useToastItem(): ToastItemContextValue {
  return useContext(ToastItemContext);
}

export { ToastItemContext };
