import { createContext, useContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import type { ToastPlacement } from '../../components/toast/toast.base-types';
import type { ToastStacks, ToastWiggleEvent } from './toast-store';
import type {
  ToastComponentProps,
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
   * `maxVisibleToasts`), where it is fully transparent, or shows only as
   * part of the pile behind the rows of an expanded stack. Such a toast
   * mounts and unmounts without its entering / exiting layout animation, so
   * it never flashes into view while it is hidden.
   */
  isBehindStack: boolean;
  /**
   * The props the toast component function is called with. `Toast` falls
   * back to them for every one that is not passed to it, so a custom toast
   * works whether or not it spreads the props onto `Toast`.
   */
  componentProps?: ToastComponentProps;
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
  stack?: SharedValue<ToastStacks>;
  /**
   * Reads the stack layout on the JS thread. The first run of an animated
   * style happens on the JS thread at mount; reading `stack` there would
   * block on a synchronous call to the UI thread.
   */
  getStack?: () => ToastStacks;
  /**
   * ID of the front toast that is being dragged, or `null`. The toast right
   * behind it shows its content during the drag, so it is readable as the
   * front one is swiped away.
   */
  frontDrag?: SharedValue<string | null>;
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
  /**
   * Tells the store the placement the toast renders with, so it joins the
   * stack of that edge of the screen
   */
  setPlacement?: (id: string, placement: ToastPlacement) => void;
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
