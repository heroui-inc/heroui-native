import type { ViewProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { ElementSlots, ViewRef } from '../../helpers/internal/types';
import type * as ToastPrimitive from '../../primitives/toast';
import type {
  ToastStacks,
  ToastWiggleEvent,
} from '../../providers/toast/toast-store';
import type {
  ToastComponentProps,
  ToastDefaultClassNames,
  ToastDismiss,
  ToastExpansionControls,
  ToastShowOptions,
  ToastTimerControls,
} from '../../providers/toast/types';
import type {
  ButtonRootProps,
  ButtonRootPropsScaleHighlight,
} from '../button/button.types';
import type { SpinnerProps } from '../spinner/spinner.types';
import type { ToastBaseConfig, ToastVariant } from './toast.base-types';
import type { ToastProgressSlots } from './toast.styles';

export type * from './toast.base-types';

/**
 * Props for the Toast.Background sub-component.
 * Generic absolute-fill container behind the toast surface. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type ToastBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * Props for the Toast.Root component
 */
export interface ToastRootProps
  extends ToastPrimitive.RootProps,
    ToastBaseConfig,
    Partial<Omit<ToastComponentProps, 'id'>> {
  /**
   * Classes for the toast container. Each state is a data attribute:
   * `data-loading` (`isLoading`), `data-stacked` (behind the front toast
   * of a collapsed stack).
   *
   * The stack moves the toast on wrapper views around the root (opacity,
   * offset, scale, and its place in the expanded list), so an `opacity` or
   * `transform` set here combines with them. `height` follows the front
   * toast's height on the root itself; a worklet of yours that animates
   * `height` in `style` takes it over.
   *
   * @note The children are rendered in a content view inside the root, which
   * fades out while the toast is stacked behind the front one. Padding and
   * flex container classes set here (`p-*`, `flex-row`, `gap-*`, `items-*`,
   * `justify-*`) are applied to that view, so the children lay out as if
   * they were direct children of the root. Those are read from the plain
   * classes: a `data-*` variant of them stays on the root.
   *
   * @example
   * <Toast className="data-[loading=true]:bg-surface" />
   */
  className?: string;
  /**
   * Background layer rendered behind the toast surface.
   * - `undefined` (default): renders `Toast.Background`, whose content is
   *   decided by the active library theme
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Toast.Background` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
  /**
   * Whether the toast is in the loading state. `Toast.Indicator` shows a
   * spinner while it is `true`, and the toast is announced as busy to
   * assistive technologies.
   *
   * This prop does not hold the auto-dismiss timer of a custom component
   * toast; show it with `duration: 'persistent'` and set a duration with
   * `toast.update()` when loading ends.
   * @default false
   */
  isLoading?: boolean;
}

/**
 * Props for the Toast.Indicator component
 */
export interface ToastIndicatorProps extends ViewProps {
  /**
   * Icon shown while the toast is not loading. While the toast is loading
   * (`isLoading` on `Toast`), a spinner is shown in its place. With no
   * children and no loading state, nothing is rendered.
   */
  children?: React.ReactNode;
  /**
   * Classes for the indicator container. It carries `data-loading` (the
   * toast's `isLoading`).
   *
   * @example
   * <Toast.Indicator className="data-[loading=true]:h-5" />
   */
  className?: string;
  /**
   * Props for the spinner shown while the toast is loading. Its color
   * follows the toast variant by default (an `accent-*` class on the
   * spinner icon); a `color` here replaces it.
   */
  spinnerProps?: SpinnerProps;
}

/**
 * Props for the Toast.Title component
 */
export interface ToastTitleProps extends ToastPrimitive.TitleProps {
  /**
   * Content to be rendered as title
   */
  children?: React.ReactNode;
  /**
   * Additional CSS class for the title
   */
  className?: string;
}

/**
 * Props for the Toast.Description component
 */
export interface ToastDescriptionProps extends ToastPrimitive.DescriptionProps {
  /**
   * Content to be rendered as description
   */
  children?: React.ReactNode;
  /**
   * Additional CSS class for the description
   */
  className?: string;
}

/**
 * Props for the Toast.Action component
 */
export type ToastActionProps = Omit<
  ButtonRootPropsScaleHighlight,
  'feedbackVariant'
>;

/**
 * Props for the Toast.Close component
 */
export type ToastCloseProps = ButtonRootProps & {
  /**
   * Custom icon props for the close button icon
   */
  iconProps?: {
    /**
     * Size of the icon
     * @default 16
     */
    size?: number;
    /**
     * Color of the icon; wins over `colorClassName`
     */
    color?: string;
    /**
     * Classes for the icon's color: an `accent-*` class becomes its color
     * (`accent-danger`). The icon carries the button's states, so a state
     * class works too: `data-[pressed=true]:accent-foreground`.
     * @default 'accent-muted'
     */
    colorClassName?: string;
    /**
     * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
     * `size` wins. Matched against the same data attributes as
     * `colorClassName` (`data-[pressed=true]:size-5`).
     */
    className?: string;
  };
};

/**
 * Props for the Toast.Progress component
 */
export interface ToastProgressProps extends ViewProps {
  /**
   * Additional CSS class for the track (the bar along the bottom edge)
   */
  className?: string;
  /**
   * Additional CSS classes for the slots. The countdown scales a view
   * around the indicator, so the indicator's own `opacity-*` and transform
   * classes apply on top of it.
   */
  classNames?: ElementSlots<ToastProgressSlots>;
}

/**
 * Context values shared between Toast components
 */
export interface ToastContextValue {
  /**
   * Visual variant of the toast
   */
  variant: ToastVariant;
  /**
   * Whether the toast is in the loading state
   */
  isLoading: boolean;
  /**
   * Function to hide the toast
   */
  hide?: (ids?: string | string[] | 'all') => void;
  /**
   * Hides the toast with a reason for its `onHide` callback. Set when the
   * toast is rendered by the provider.
   */
  dismiss?: ToastDismiss;
  /**
   * Registers the text of the title or the description, which is read out
   * when the toast is announced to VoiceOver
   */
  setAnnouncementPart?: (
    part: 'title' | 'description',
    text: string | undefined
  ) => void;
  /**
   * Whether the toast has mounted. Parts that appear or change afterwards
   * (a new title after `toast.update()`, a description that is added) fade
   * in; on the first render of the toast they do not.
   */
  isMountedRef?: React.RefObject<boolean>;
  /**
   * Counts the updates of the toast (`toast.update()`, a settling promise
   * toast). The title and description crossfade when their text changes
   * together with it.
   */
  updateVersion?: number;
  /**
   * ID of the toast
   */
  id?: string;
}

/**
 * Ref type for the Toast.Root component
 */
export type ToastRootRef = ViewRef;

/**
 * Props for useToastRootAnimation hook
 * Picks required properties from ToastRootProps and adds id from ToastComponentProps
 */
export type UseToastRootAnimationOptions = Pick<
  ToastRootProps,
  | 'animation'
  | 'placement'
  | 'hide'
  | 'isSwipeable'
  | 'swipeDirection'
  | 'maxVisibleToasts'
> &
  Pick<ToastComponentProps, 'index' | 'total' | 'heights'> &
  Partial<Pick<ToastComponentProps, 'id'>> & {
    /**
     * Stack layout from the provider. When set, the live position, count
     * and front toast come from it on the UI thread instead of the `index`
     * and `total` props, so the toast does not re-render when it moves.
     */
    stack?: SharedValue<ToastStacks>;
    /**
     * Reads the stack layout on the JS thread. Used for the first run of the
     * animated style at mount, where reading `stack` would block on a
     * synchronous call to the UI thread.
     */
    getStack?: () => ToastStacks;
    /**
     * ID of the front toast that is being dragged, or `null`; set by that
     * toast's pan gesture and read by the toast right behind it, which
     * shows its content during the drag
     */
    frontDrag?: SharedValue<string | null>;
    /**
     * Pauses / resumes the auto-dismiss timer while the toast is dragged
     */
    timers?: ToastTimerControls;
    /**
     * The latest wiggle request from the provider. The toast plays its
     * wiggle animation when a new request names it.
     */
    wiggle?: SharedValue<ToastWiggleEvent>;
    /**
     * Hides the toast with a reason; used to report a swipe to `onHide`.
     * Without it the `hide` prop is called.
     */
    dismiss?: ToastDismiss;
    /**
     * Expanded state of the stack from the provider. While it is expanded
     * the toast takes its own height, shows its content and moves to its
     * place in the list.
     */
    expansion?: ToastExpansionControls;
    /**
     * Whether the toast mounts behind the visible stack, where it is fully
     * transparent and skips the entering animation
     */
    isBehindStack?: boolean;
    /**
     * Whether the root lays out its children in a row. Decides how the
     * content view is released to its natural height while the toast is
     * stacked, so that height can be measured.
     */
    isRowLayout?: boolean;
    /**
     * Whether the app's `style` animates the root's `height` with its own
     * worklet; the root then leaves its height to the app
     */
    isHeightAppOwned?: boolean;
  };

/**
 * Props for the DefaultToast component
 * Used internally when showing toasts with string or config object (without component)
 */
export interface DefaultToastProps extends ToastComponentProps {
  /**
   * Visual variant of the toast
   * @default 'default'
   */
  variant?: ToastRootProps['variant'];
  /**
   * Placement of the toast
   * @default 'top'
   */
  placement?: ToastRootProps['placement'];
  /**
   * Animation configuration for toast
   */
  animation?: ToastRootProps['animation'];
  /**
   * Whether the toast can be swiped to dismiss and dragged with rubber effect
   */
  isSwipeable?: ToastRootProps['isSwipeable'];
  /**
   * Direction the toast is swiped in to dismiss it
   * @default 'vertical'
   */
  swipeDirection?: ToastRootProps['swipeDirection'];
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
   * Receives show and hide functions for programmatic toast control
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
   * Whether the toast is in the loading state: a spinner takes the place of
   * the icon
   * @default false
   */
  isLoading?: boolean;
  /**
   * Whether the toast shows a countdown bar for its duration
   * @default false
   */
  hasProgress?: boolean;
  /**
   * Classes for the toast's parts
   */
  classNames?: ToastDefaultClassNames;
}
