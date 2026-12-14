import type { SharedValue } from 'react-native-reanimated';
import type {
  ToastBaseConfig,
  ToastPlacement,
} from '../../components/toast/toast.base-types';
import type { FullWindowOptions } from '../../helpers/internal/components';
import type {
  ToastStacks,
  ToastTimerState,
  ToastWiggleEvent,
} from './toast-store';

/**
 * Classes for the parts of a default toast, the one `toast.show()` renders
 * from a string or a config. A custom `component` styles its own parts.
 */
export interface ToastDefaultClassNames {
  /** The toast (`Toast`) */
  root?: string;
  /** The icon or spinner slot (`Toast.Indicator`) */
  indicator?: string;
  /** The column holding the title and description */
  content?: string;
  /** The label (`Toast.Title`) */
  title?: string;
  /** The description (`Toast.Description`) */
  description?: string;
  /** The action button (`Toast.Action`) */
  action?: string;
  /** The countdown bar's track (`Toast.Progress`) */
  progress?: string;
  /** The countdown bar itself */
  progressIndicator?: string;
}

/**
 * Global toast configuration
 * These values are used as defaults for all toasts unless overridden locally
 */
export interface ToastGlobalConfig extends ToastBaseConfig {
  /**
   * Classes for the parts of every default toast. A toast's own
   * `classNames` are added to these.
   */
  classNames?: ToastDefaultClassNames;
}

/**
 * Distance of the toasts from the screen edges
 *
 * Each value is measured from the physical edge of the screen and replaces
 * the safe area inset of that edge, so add the safe area yourself where it
 * matters (`top: safeAreaInsets.top + 20`). An edge that is left out keeps
 * its default, which does include the safe area.
 */
export interface ToastInsets {
  /**
   * Distance from the top edge of the screen in pixels. Replaces the safe
   * area inset of this edge
   * @default safe area inset + 0 (iOS) or + 12 (Android)
   */
  top?: number;
  /**
   * Distance from the bottom edge of the screen in pixels. Replaces the safe
   * area inset of this edge
   * @default safe area inset + 6 (iOS) or + 12 (Android)
   */
  bottom?: number;
  /**
   * Distance from the left edge of the screen in pixels. Replaces the safe
   * area inset of this edge
   * @default safe area inset + 12
   */
  left?: number;
  /**
   * Distance from the right edge of the screen in pixels. Replaces the safe
   * area inset of this edge
   * @default safe area inset + 12
   */
  right?: number;
}

/**
 * Props for the ToastProvider component
 */
export interface ToastProviderProps {
  /**
   * Render toasts in react-native-screens' full-window overlay on iOS, so they
   * show above native modals (formSheet, pageSheet, React Native `Modal`) that
   * are open when a toast fires. Pass an object for overlay options.
   *
   * While toasts are visible the overlay sits above the app, so the React
   * Native element inspector can't select elements behind them. Set to
   * `false` while inspecting; toasts then render below native modals.
   *
   * Has no effect on Android, or on iOS without react-native-screens.
   * @default true
   * @platform ios
   */
  fullWindow?: boolean | FullWindowOptions;
  /**
   * Global toast configuration
   * These values are used as defaults for all toasts unless overridden locally
   * Local configs have precedence over global config
   */
  defaultProps?: ToastGlobalConfig;
  /**
   * Distance of the toasts from the screen edges. A value replaces the safe
   * area inset of its edge (it is not added to it); an edge that is left out
   * keeps the default
   * @default The safe area inset of each edge plus:
   *   - iOS: { top: 0, bottom: 6, left: 12, right: 12 }
   *   - Android: { top: 12, bottom: 12, left: 12, right: 12 }
   */
  insets?: ToastInsets;
  /**
   * Maximum number of visible toasts before opacity starts fading
   * Controls when toast items begin to fade out as they move beyond the visible stack
   * @default 3
   */
  maxVisibleToasts?: number;
  /**
   * Maximum number of toasts kept at once. When a new toast would exceed it,
   * the oldest toasts are dismissed (exit animation and `onHide` run as with
   * `hide(id)`), so `maxToasts={1}` makes every new toast replace the previous one.
   *
   * Unlike `maxVisibleToasts`, which only controls how many toasts are drawn
   * while the rest wait behind the stack, toasts dropped by this limit never
   * come back when the front toast is dismissed.
   * @default undefined (no limit)
   */
  maxToasts?: number;
  /**
   * Whether the stack can be expanded: a tap on the stack, or a pull away
   * from the screen edge, lays the toasts out one after another at their
   * own height. A tap on a toast or outside the toasts, or a push back
   * towards the edge, collapses it again. No toast is dismissed
   * automatically while the stack is expanded.
   * @default true
   */
  isExpandable?: boolean;
  /**
   * Custom wrapper function to wrap the toast content
   * Receives children and should return a component that wraps them
   * The wrapper should apply flex: 1 (via className or style) to ensure proper layout,
   * and `pointerEvents="box-none"` so touches outside the toasts reach the app
   * Can be any component wrapper - KeyboardAvoidingView, View, or any custom component
   *
   * @example
   * ```tsx
   * <ToastProvider
   *   contentWrapper={(children) => (
   *     <KeyboardAvoidingView
   *       pointerEvents="box-none"
   *       behavior="padding"
   *       keyboardVerticalOffset={24}
   *       className="flex-1"
   *     >
   *       {children}
   *     </KeyboardAvoidingView>
   *   )}
   * >
   * ```
   */
  contentWrapper?: (children: React.ReactNode) => React.ReactElement;
  /**
   * Children to render
   */
  children?: React.ReactNode;
}

/**
 * Why a toast was hidden, as passed to `onHide`
 * - `'timeout'`: its duration passed
 * - `'swipe'`: the user swiped it away
 * - `'close'`: the user pressed its close button (`Toast.Close`)
 * - `'programmatic'`: it was hidden from code with `toast.hide()` (or the
 *   `hide` helper), for example by its action button
 * - `'limit'`: a new toast pushed it past `maxToasts`
 */
export type ToastHideReason =
  | 'timeout'
  | 'swipe'
  | 'close'
  | 'programmatic'
  | 'limit';

/**
 * Props passed to the toast component function
 */
export interface ToastComponentProps {
  /**
   * The unique ID of the toast
   */
  id: string;
  /**
   * The index of the toast in the array (0-based)
   */
  index: number;
  /**
   * The total number of toasts currently displayed
   */
  total: SharedValue<number>;
  /**
   * Heights of all toast items, keyed by toast ID
   */
  heights: SharedValue<Record<string, number>>;
  /**
   * Maximum number of visible toasts before opacity starts fading
   * Controls when toast items begin to fade out as they move beyond the visible stack
   * @default 3
   */
  maxVisibleToasts?: number;
  /**
   * Show a new toast
   */
  show: (options: string | ToastShowOptions) => string;
  /**
   * Hide one or more toasts
   * - No argument: hides this toast
   * - "all": hides all toasts
   * - Single ID: hides that toast
   * - Array of IDs: hides those toasts
   */
  hide: (ids?: string | string[] | 'all') => void;
}

/**
 * Configuration for showing a default styled toast (usage pattern 2)
 * Used when component is not provided
 */
export interface ToastShowConfig extends ToastBaseConfig {
  /**
   * Duration in milliseconds before the toast automatically disappears
   * Set to `'persistent'` to prevent auto-hide (toast will remain until manually dismissed)
   * @default 4000
   */
  duration?: number | 'persistent';
  /**
   * Optional ID for the toast
   * If not provided, one will be generated automatically
   */
  id?: string;
  /**
   * Label text for the toast
   */
  label?: string;
  /**
   * Description text for the toast
   */
  description?: string;
  /**
   * Action button label text
   */
  actionLabel?: string;
  /**
   * Callback function called when the action button is pressed
   * Receives show and hide functions for programmatic toast control;
   * `hide()` without an ID hides this toast
   */
  onActionPress?: (helpers: {
    show: (options: string | ToastShowOptions) => string;
    hide: (ids?: string | string[] | 'all') => void;
  }) => void;
  /**
   * Icon element to display in the toast
   */
  icon?: React.ReactNode;
  /**
   * Whether the toast is in the loading state. A spinner takes the place of
   * the `icon`, and the toast is not dismissed automatically: `duration`
   * starts counting when `toast.update()` sets `isLoading` back to `false`.
   * @default false
   */
  isLoading?: boolean;
  /**
   * Whether the toast shows a countdown bar that runs down with its
   * `duration`. The bar stops whenever the timer does (the toast is held,
   * the stack is expanded, the app is in the background) and is not shown
   * for a persistent or loading toast.
   * @default false
   */
  hasProgress?: boolean;
  /**
   * Classes for the toast's parts, added to the provider's
   * `defaultProps.classNames`
   *
   * @example
   * toast.show({ label: 'Saved', classNames: { root: 'bg-success-soft' } });
   */
  classNames?: ToastDefaultClassNames;
  /**
   * Callback function called when the toast is shown
   */
  onShow?: () => void;
  /**
   * Callback function called when the toast is hidden, with the reason:
   * its duration passed, the user swiped it away or closed it, it was
   * hidden from code, or it was dropped by `maxToasts`
   */
  onHide?: (reason: ToastHideReason) => void;
}

/**
 * Options for showing a toast with custom component (usage pattern 3)
 * Used when component is provided
 */
export interface ToastShowOptionsWithComponent {
  /**
   * Optional ID for the toast
   * If not provided, one will be generated automatically
   */
  id?: string;
  /**
   * A function that receives toast props and returns a React element.
   *
   * It is a render function, not a component: it must not call hooks.
   * Return your own component from it and use hooks there:
   * `component: (props) => <MyToast {...props} />`.
   */
  component: (props: ToastComponentProps) => React.ReactElement;
  /**
   * Duration in milliseconds before the toast automatically disappears
   * Set to `'persistent'` to prevent auto-hide (toast will remain until manually dismissed)
   * @default 4000
   */
  duration?: number | 'persistent';
  /**
   * Callback function called when the toast is shown
   */
  onShow?: () => void;
  /**
   * Callback function called when the toast is hidden, with the reason:
   * its duration passed, the user swiped it away or closed it, it was
   * hidden from code, or it was dropped by `maxToasts`
   */
  onHide?: (reason: ToastHideReason) => void;
}

/**
 * Conditional type for toast show options
 * - If component is provided: only id, component, onShow, onHide are allowed
 * - If component is NOT provided: all config props are available
 */
export type ToastShowOptions =
  | ToastShowOptionsWithComponent
  | (ToastShowConfig & { component?: never });

/**
 * Content of a default (library-built) toast: the config a toast is shown
 * with, without its ID, duration and callbacks
 */
export type ToastContentConfig = Omit<
  ToastShowConfig,
  'id' | 'duration' | 'onShow' | 'onHide'
>;

/**
 * Options for `toast.update()`: the options of `toast.show()` without `id`
 * and `onShow`. Everything is optional; only the given fields change.
 */
export type ToastUpdateOptions =
  | Omit<ToastShowOptionsWithComponent, 'id' | 'onShow'>
  | (Omit<ToastShowConfig, 'id' | 'onShow'> & { component?: never });

/**
 * Options of one state of a promise toast: a default toast config or a
 * custom component, without the ID and the callbacks (those are given once
 * for the whole promise toast)
 */
export type ToastPromiseStateOptions =
  | Omit<ToastShowOptionsWithComponent, 'id' | 'onShow' | 'onHide'>
  | (Omit<ToastShowConfig, 'id' | 'onShow' | 'onHide'> & {
      component?: never;
    });

/**
 * One state of a promise toast: a string (the label) or options
 */
export type ToastPromiseState = string | ToastPromiseStateOptions;

/**
 * Options for `toast.promise()`
 */
export interface ToastPromiseOptions<T = unknown>
  extends Omit<ToastBaseConfig, 'variant'> {
  /**
   * Optional ID for the toast. With the ID of a toast that is already
   * shown, that toast is switched to the loading state.
   */
  id?: string;
  /**
   * Toast shown while the promise is pending. A string or config is shown
   * with a spinner. It is not dismissed automatically; a `duration` given
   * here is ignored.
   */
  loading: ToastPromiseState;
  /**
   * Toast shown when the promise is fulfilled, or a function that builds it
   * from the result. A string or config gets the `success` variant unless
   * it sets one. When omitted, the toast is hidden.
   */
  success?: ToastPromiseState | ((data: T) => ToastPromiseState);
  /**
   * Toast shown when the promise is rejected, or a function that builds it
   * from the error. A string or config gets the `danger` variant unless it
   * sets one. When omitted, the toast is hidden.
   */
  error?: ToastPromiseState | ((error: unknown) => ToastPromiseState);
  /**
   * How long the success or error toast stays, in milliseconds, counted
   * from the moment the promise settles. A `duration` in the success or
   * error state takes precedence.
   * @default 4000
   */
  duration?: number | 'persistent';
  /**
   * Callback function called when the toast is shown
   */
  onShow?: () => void;
  /**
   * Callback function called when the toast is hidden, with the reason:
   * its duration passed, the user swiped it away or closed it, it was
   * hidden from code, or it was dropped by `maxToasts`
   */
  onHide?: (reason: ToastHideReason) => void;
}

/**
 * Represents a single toast item in the state
 */
export interface ToastItem {
  /**
   * Unique identifier for the toast
   */
  id: string;
  /**
   * A function that receives toast props and returns a React element
   */
  component: (props: ToastComponentProps) => React.ReactElement;
  /**
   * Duration in milliseconds before the toast automatically disappears
   * Set to `'persistent'` to prevent auto-hide (toast will remain until manually dismissed)
   * @default 4000
   */
  duration?: number | 'persistent';
  /**
   * Callback function called when the toast is shown
   */
  onShow?: () => void;
  /**
   * Callback function called when the toast is hidden, with the reason:
   * its duration passed, the user swiped it away or closed it, it was
   * hidden from code, or it was dropped by `maxToasts`
   */
  onHide?: (reason: ToastHideReason) => void;
  /**
   * Unique for every toast that is shown, also when an ID is used again.
   * Assigned by the store; the React key of the toast.
   * @internal
   */
  key: string;
  /**
   * Counts the updates of the toast (`toast.update()`, a promise toast that
   * settles). Assigned by the store.
   * @internal
   */
  version: number;
  /**
   * Edge of the screen the toast sits at; toasts stack per edge. Known up
   * front for a default toast; `Toast` reports it for a custom component.
   * `undefined` counts as `'top'`.
   * @internal
   */
  placement?: ToastPlacement;
  /**
   * Set for toasts built by the library from a string or config object,
   * whose component does not read `index`. Such toasts are not re-rendered
   * when their position in the stack changes (the stack position is
   * animated on the UI thread). Custom `component` toasts always receive
   * the live `index`.
   * @internal
   */
  isIndexIndependent?: boolean;
  /**
   * Content a library-built toast currently shows. `toast.update()` merges
   * its content fields into it. `undefined` for custom `component` toasts.
   * @internal
   */
  config?: ToastContentConfig;
}

/**
 * Actions for the toast reducer
 */
export type ToastAction =
  | { type: 'SHOW'; payload: ToastItem }
  | { type: 'HIDE'; payload: { ids: string[] } }
  | { type: 'HIDE_ALL' };

/**
 * Toast manager API
 */
export interface ToastManager {
  /**
   * Show a toast
   * @param options - Toast configuration options or simple string
   * @returns The ID of the shown toast
   *
   * With the `id` of a toast that is already shown, no new toast is added:
   * that toast wiggles and its auto-dismiss timer restarts. Use `update` to
   * change it.
   *
   * @example
   * ```tsx
   * const { toast } = useToast();
   *
   * // Simple string (usage pattern 1)
   * toast.show('This is toast');
   *
   * // Config object with default styling (usage pattern 2)
   * toast.show({
   *   label: 'Success!',
   *   description: 'Your action was completed',
   *   variant: 'success',
   *   actionLabel: 'Undo',
   *   onActionPress: ({ show, hide }) => hide(),
   * });
   *
   * // Custom component (usage pattern 3)
   * toast.show({
   *   component: (props) => <Toast>Hello</Toast>,
   * });
   *
   * // With custom ID
   * toast.show({ id: 'my-toast', component: (props) => <Toast>Hello</Toast> });
   * ```
   */
  show: (options: string | ToastShowOptions) => string;

  /**
   * Hide one or more toasts
   *
   * @param ids - Optional ID(s) of toast(s) to hide
   * - No argument: hides the last toast in the array
   * - "all": hides all toasts
   * - Single ID: hides that toast
   * - Array of IDs: hides those toasts
   *
   * @example
   * ```tsx
   * const { toast } = useToast();
   *
   * toast.hide();                    // Hide the last toast
   * toast.hide('all');               // Hide all toasts
   * toast.hide('my-toast');          // Hide specific toast
   * toast.hide(['toast-1', 'toast-2']); // Hide multiple toasts
   * ```
   */
  hide: (ids?: string | string[] | 'all') => void;

  /**
   * Update a shown toast in place. The toast keeps its ID and its position
   * in the stack, and its auto-dismiss timer restarts.
   *
   * @param id - ID of the toast to update
   * @param options - A string (new label) or the fields to change
   * @returns `false` when no toast with this ID is shown
   *
   * @example
   * ```tsx
   * const { toast } = useToast();
   *
   * const id = toast.show({ label: 'Saving...', duration: 'persistent' });
   *
   * // Change some fields; the rest stay as they were
   * toast.update(id, { label: 'Saved', variant: 'success', duration: 3000 });
   *
   * // A string changes the label
   * toast.update(id, 'Saved');
   *
   * // Replace the toast with a custom component
   * toast.update(id, { component: (props) => <Toast {...props}>Done</Toast> });
   * ```
   */
  update: (id: string, options: string | ToastUpdateOptions) => boolean;

  /**
   * Draw attention to a shown toast: it plays a short wiggle animation and
   * its auto-dismiss timer restarts. `show` does the same when it is called
   * with the ID of a toast that is already shown.
   *
   * @param id - ID of the toast to wiggle
   * @returns `false` when no toast with this ID is shown
   *
   * @example
   * ```tsx
   * const { toast } = useToast();
   *
   * const id = toast.show({ label: 'You are offline', duration: 'persistent' });
   *
   * // Later, when the user tries something that needs a connection
   * toast.wiggle(id);
   * ```
   */
  wiggle: (id: string) => boolean;

  /**
   * Expand the stack into a list, as a tap on the stack does. Nothing
   * happens with fewer than two toasts, or when the provider has
   * `isExpandable` turned off.
   *
   * @example
   * ```tsx
   * const { toast } = useToast();
   *
   * toast.expand();
   * ```
   */
  expand: () => void;

  /**
   * Collapse an expanded stack, as a tap outside the toasts does
   *
   * @example
   * ```tsx
   * const { toast } = useToast();
   *
   * // For example before navigating to another screen
   * toast.collapse();
   * ```
   */
  collapse: () => void;

  /**
   * Show a toast that follows a promise: the loading state while it is
   * pending, then the success or error state. Each state is a string, a
   * config object or a custom component.
   *
   * The toast is not dismissed while the promise is pending; its duration
   * starts counting when the promise settles. A toast that was hidden in
   * the meantime stays hidden.
   *
   * @param promise - The promise, or a function that returns it
   * @param options - The loading, success and error states
   * @returns The ID of the toast
   *
   * @example
   * ```tsx
   * const { toast } = useToast();
   *
   * toast.promise(saveChanges(), {
   *   loading: 'Saving changes...',
   *   success: 'Changes saved',
   *   error: "Couldn't save",
   * });
   *
   * // Build a state from the result or the error
   * toast.promise(uploadFiles(), {
   *   loading: { label: 'Uploading...', description: 'Keep the app open' },
   *   success: (result) => `${result.count} files uploaded`,
   *   error: (error) => ({
   *     label: 'Upload failed',
   *     description: String(error),
   *     duration: 'persistent',
   *   }),
   * });
   * ```
   */
  promise: <T>(
    promise: Promise<T> | (() => Promise<T>),
    options: ToastPromiseOptions<T>
  ) => string;
}

/**
 * Props for the ToastItemRenderer component
 */
export interface ToastItemRendererProps {
  /**
   * The toast item to render
   */
  toastItem: ToastItem;
  /**
   * The index of the toast in the array (0-based)
   */
  index: number;
  /**
   * The total number of toasts currently displayed
   */
  total: SharedValue<number>;
  /**
   * Heights of all toast items, keyed by toast ID
   */
  heights: SharedValue<Record<string, number>>;
  /**
   * Maximum number of visible toasts before opacity starts fading
   * Controls when toast items begin to fade out as they move beyond the visible stack
   * @default 3
   */
  maxVisibleToasts?: number;
  /**
   * Show a new toast
   */
  show: (options: string | ToastShowOptions) => string;
  /**
   * Hide one or more toasts
   * - No argument: hides the last toast in the array
   * - "all": hides all toasts
   * - Single ID: hides that toast
   * - Array of IDs: hides those toasts
   */
  hide: (ids?: string | string[] | 'all') => void;
  /**
   * Whether the toast sits behind the visible stack, where it is fully
   * transparent and mounts / unmounts without layout animations
   */
  isBehindStack?: boolean;
  /**
   * Whether the toast is stacked behind the front toast of a collapsed
   * stack, where its content is not shown. It is hidden from screen
   * readers then.
   */
  isStacked?: boolean;
  /**
   * Stack layout (count, positions, front toast) read on the UI thread
   * @internal
   */
  stack?: SharedValue<ToastStacks>;
  /**
   * Reads the stack layout on the JS thread without a synchronous call to
   * the UI thread
   * @internal
   */
  getStack?: () => ToastStacks;
  /**
   * `1` while the front toast is dragged; the toast right behind it shows
   * its content during the drag
   * @internal
   */
  frontDrag?: SharedValue<string | null>;
  /**
   * Pauses / resumes the auto-dismiss timer of a toast
   * @internal
   */
  timers?: ToastTimerControls;
  /**
   * The latest wiggle request, read on the UI thread
   * @internal
   */
  wiggle?: SharedValue<ToastWiggleEvent>;
  /**
   * Expanded state of the stack; `undefined` when it cannot be expanded
   * @internal
   */
  expansion?: ToastExpansionControls;
  /**
   * Hides a toast with the reason passed to its `onHide`
   * @internal
   */
  dismiss?: ToastDismiss;
  /**
   * Tells the store the placement a toast renders with
   * @internal
   */
  setPlacement?: (id: string, placement: ToastPlacement) => void;
}

/**
 * Hides a toast and reports why to its `onHide` callback
 * @internal
 */
export type ToastDismiss = (id: string, reason: ToastHideReason) => void;

/**
 * Expanded state of the stack, as handed to every toast
 * @internal
 */
export interface ToastExpansionControls {
  /** `1` while the stack is expanded, `0` while it is collapsed (UI thread) */
  value: SharedValue<number>;
  /** Reads the expanded state on the JS thread */
  get: () => boolean;
  /** Expands or collapses the stack */
  set: (isExpanded: boolean) => void;
  /** Expands a collapsed stack and collapses an expanded one */
  toggle: () => void;
}

/**
 * Controls for the auto-dismiss timer of a toast
 * @internal
 */
export interface ToastTimerControls {
  /** Stops the auto-dismiss timer of the toast and keeps the time left */
  pause: (id: string) => void;
  /** Restarts a paused auto-dismiss timer with the time it had left */
  resume: (id: string) => void;
  /**
   * Reports the timer of a toast now and whenever it starts, stops or is
   * cleared; `undefined` while the toast has no timer. Returns a function
   * that stops the reports.
   */
  watch: (
    id: string,
    listener: (state: ToastTimerState | undefined) => void
  ) => () => void;
}

/**
 * Context value for the toast provider
 */
export interface ToasterContextValue {
  toast: ToastManager;
  /**
   * Whether any toast is currently visible
   */
  isToastVisible: boolean;
}
