import type { ReactNode } from 'react';
import type { StyleProp, TextProps, ViewProps, ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { FullWindowOptions } from '../../helpers/internal/components';
import type { MotionDisableAllAnimation } from '../../helpers/internal/motion';
import type {
  BaseBottomSheetContentProps,
  PopupOverlayAnimation,
  PopupPopoverContentAnimation,
} from '../../helpers/internal/types';
import type * as PopoverPrimitivesTypes from '../../primitives/popover/popover.types';
import type { CloseButtonProps } from '../close-button/close-button.types';

/**
 * Context value for popover animation state
 */
export interface PopoverAnimationContextValue {
  /** Animation progress shared value (0=idle, 1=open, 2=close) */
  progress: SharedValue<number>;
  /** Dragging state shared value */
  isDragging: SharedValue<boolean>;
}

/**
 * Ref type for the Popover Trigger component
 */
export type PopoverTriggerRef = PopoverPrimitivesTypes.TriggerRef;

/**
 * Presentation mode for the popover content
 */
export type PopoverPresentation = 'popover' | 'bottom-sheet';

/**
 * Popover placement options
 */
export type PopoverPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * Popover alignment options
 */
export type PopoverAlign = 'start' | 'center' | 'end';

/**
 * Popover context value with presentation and placement
 */
export interface PopoverContentContextValue {
  /**
   * Current placement of the popover
   */
  placement?: PopoverPlacement;
}

/**
 * Popover Root component props
 */
export interface PopoverRootProps extends PopoverPrimitivesTypes.RootProps {
  /**
   * The content of the popover
   */
  children?: ReactNode;
  /**
   * `'disable-all'`: no motion for the popover and every part inside it
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Popover Trigger component props
 */
export interface PopoverTriggerProps
  extends PopoverPrimitivesTypes.TriggerProps {
  /**
   * The trigger element content
   */
  children?: ReactNode;
  /**
   * Classes for the trigger. Each state is a data attribute: `data-open`,
   * `data-disabled` (the trigger's `isDisabled` or the root's). With
   * `asChild` the child element receives them.
   *
   * @example
   * <Popover.Trigger className="data-[open=true]:opacity-70" />
   */
  className?: string;
}

/**
 * Popover Portal component props
 */
export interface PopoverPortalProps
  extends Omit<PopoverPrimitivesTypes.PortalProps, 'inPlace'> {
  /**
   * Render in react-native-screens' full-window overlay on iOS, so the popover
   * shows above everything in the window, including native modals (formSheet,
   * pageSheet, React Native `Modal`) and their navigation headers. Pass an
   * object for overlay options.
   *
   * While open, the overlay sits above the app, so the React Native element
   * inspector can't select elements behind it.
   *
   * Inside a native modal, an anchored popover is positioned relative to the
   * window while its trigger is measured relative to the modal, so it can
   * open away from its trigger. Prefer `PortalScope` there.
   *
   * Has no effect on Android, or on iOS without react-native-screens: there
   * the content renders through the portal (inside native modals, wrap the
   * modal's root with `PortalScope`).
   * @default false
   * @platform ios
   */
  fullWindow?: boolean | FullWindowOptions;

  /**
   * Additional CSS class for the portal container
   */
  className?: string;
  /**
   * The portal content
   */
  children: ReactNode;
}

/**
 * Popover Overlay component props
 */
export interface PopoverOverlayProps
  extends Omit<PopoverPrimitivesTypes.OverlayProps, 'asChild'> {
  /**
   * Classes for the overlay. Its strength is its color (`bg-black/40`).
   * In the dialog and bottom-sheet presentations its opacity follows the
   * content and the swipe, on a view around the overlay, so `opacity-*`
   * classes and `style` here still apply; `animation={false}` keeps it fully
   * shown while open.
   */
  className?: string;
  /** How the overlay appears and goes, see {@link PopupOverlayAnimation} */
  animation?: PopupOverlayAnimation;
}

/**
 * Props for the Popover.ContentBackground sub-component.
 * Generic absolute-fill container behind the popover content. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type PopoverContentBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * Popover Content props for 'popover' presentation
 */
export interface PopoverContentPopoverProps
  extends PopoverPrimitivesTypes.ContentProps {
  /**
   * Presentation mode for the popover content
   */
  presentation: 'popover';
  /**
   * Classes for the content container. It carries `data-ready` (`false`
   * while it is measured and placed), so `data-[ready=false]:*` restyles
   * the look the entrance starts from.
   */
  className?: string;
  /**
   * The popover content
   */
  children?: ReactNode;
  /**
   * Background layer rendered behind the popover content.
   * - `undefined` (default): renders `Popover.ContentBackground`, whose
   *   content is decided by the active library theme
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Popover.ContentBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: ReactNode;
  /** How the content enters and exits, see {@link PopupPopoverContentAnimation} */
  animation?: PopupPopoverContentAnimation;
}

/**
 * Popover Content props for 'bottom-sheet' presentation
 */
export interface PopoverContentBottomSheetProps
  extends BaseBottomSheetContentProps {
  /**
   * Presentation mode for the popover
   */
  presentation: 'bottom-sheet';
}

/**
 * Popover Content component props
 */
export type PopoverContentProps =
  | PopoverContentPopoverProps
  | PopoverContentBottomSheetProps;

/**
 * Popover Close component props
 *
 * Extends CloseButtonProps, allowing full override of all close button props.
 * Automatically handles popover close functionality when pressed.
 */
export type PopoverCloseProps = CloseButtonProps;

/**
 * Popover Title component props
 */
export interface PopoverTitleProps extends TextProps {
  /**
   * Additional CSS class for the title
   */
  className?: string;
}

/**
 * Popover Description component props
 */
export interface PopoverDescriptionProps extends TextProps {
  /**
   * Additional CSS class for the description
   */
  className?: string;
}

/**
 * Return type for the usePopover hook
 */
export type UsePopoverReturn = PopoverPrimitivesTypes.IRootContext;

/**
 * Popover Arrow component props
 */
export interface PopoverArrowProps {
  /**
   * The arrow content
   */
  children?: ReactNode;
  /**
   * Style for the arrow
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Additional CSS class for the arrow
   */
  className?: string;
  /**
   * Height of the arrow in pixels
   * @default 12
   */
  height?: number;
  /**
   * Width of the arrow in pixels
   * @default 20
   */
  width?: number;
  /**
   * Fill color of the arrow; wins over `fillClassName`
   */
  fill?: string;
  /**
   * Stroke (border) color of the arrow; wins over `strokeClassName`
   */
  stroke?: string;
  /**
   * Classes for the arrow's fill: an `accent-*` class becomes its color.
   * Match it to the content's background.
   * @default 'accent-overlay'
   */
  fillClassName?: string;
  /**
   * Classes for the arrow's stroke: an `accent-*` class becomes its color.
   * Match it to the content's border.
   * @default 'accent-border'
   */
  strokeClassName?: string;
  /**
   * Stroke width of the arrow border in pixels
   * @default 1
   */
  strokeWidth?: number;
  /**
   * Baseline inset in pixels for stroke alignment (defaults to 1)
   * Set this to match the popover's border width so the arrow stroke
   * aligns seamlessly with the popover border. For example, if your
   * popover has a 2px border, set this to 2
   */
  strokeBaselineInset?: number;
  /**
   * Placement of the popover (inherited from content)
   */
  placement?: PopoverPlacement;
}

/**
 * Return type for the usePopoverAnimation hook
 */
export interface UsePopoverAnimationReturn {
  /**
   * Animation progress shared value (0=idle, 1=open, 2=close)
   */
  progress: SharedValue<number>;
  /**
   * Dragging state shared value
   */
  isDragging: SharedValue<boolean>;
}
