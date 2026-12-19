import type { ReactNode } from 'react';
import type { StyleProp, TextProps, ViewProps, ViewStyle } from 'react-native';
import type { MotionDisableAllAnimation } from '../../helpers/internal/motion';
import type {
  PopupAnchoredContentProps,
  PopupDialogContentProps,
  PopupOverlayAnimation,
  PopupPresenceAnimation,
  PopupState,
  PopupStyledOverlayProps,
  PopupStyledPortalProps,
  PopupStyledTriggerProps,
  PopupSwipeValues,
  PopupTriggerAnimation,
} from '../../helpers/internal/popup';
import type { BaseBottomSheetContentProps } from '../../helpers/internal/types';
import type {
  PopupPresentation,
  PopupRootProps,
  PopupTriggerRef,
} from '../../primitives/popup';
import type { CloseButtonProps } from '../close-button/close-button.types';

/**
 * Ref type for the Popover Trigger component
 */
export type PopoverTriggerRef = PopupTriggerRef;

/**
 * How the popover's content is presented
 */
export type PopoverPresentation = PopupPresentation;

/**
 * Popover placement options
 */
export type PopoverPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * Popover alignment options
 */
export type PopoverAlign = 'start' | 'center' | 'end';

/**
 * Popover Root component props
 */
export interface PopoverRootProps
  extends Omit<PopupRootProps, 'outsideClosesRoot'> {
  /**
   * The content of the popover
   */
  children?: ReactNode;
  /**
   * `'disable-all'` turns motion off for the popover and every part
   * inside it
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Popover Trigger component props. The trigger carries `data-open` and
 * `data-disabled`; by default it scales down while the popover is open
 * (`data-[open=true]:scale-100` keeps it still).
 */
export interface PopoverTriggerProps extends PopupStyledTriggerProps {}

/**
 * Popover Portal component props
 */
export interface PopoverPortalProps extends PopupStyledPortalProps {}

/**
 * Motion of the popover overlay's fade, see {@link PopupOverlayAnimation}
 */
export type PopoverOverlayAnimation = PopupOverlayAnimation;

/**
 * Popover Overlay component props. The overlay is visual only: the popover
 * closes on an outside press with or without it.
 */
export interface PopoverOverlayProps extends PopupStyledOverlayProps {
  /**
   * Motion of the overlay's fade
   */
  animation?: PopoverOverlayAnimation;
}

/**
 * Popover Content Background component props
 */
export type PopoverContentBackgroundProps = ViewProps & {
  /**
   * Additional CSS classes for the content background
   */
  className?: string;
};

/**
 * Motion of the popover content, see {@link PopupPresenceAnimation}
 */
export type PopoverContentAnimation = PopupPresenceAnimation;

/**
 * Popover Content props for the 'popover' presentation
 */
export interface PopoverContentPopoverProps
  extends Omit<
    PopupAnchoredContentProps,
    | 'base'
    | 'overlap'
    | 'overlapX'
    | 'enterDefaults'
    | 'exitDefaults'
    | 'dimWhenNested'
  > {
  /**
   * Selects this set of props. The presentation itself is set on
   * `Popover`.
   */
  presentation?: 'popover';
  /**
   * Background layer rendered behind the content. Defaults to
   * `<Popover.ContentBackground />`, which follows the library theme;
   * `null` removes it.
   */
  background?: ReactNode;
  /**
   * Motion of the content's entrance and exit. The content carries
   * `data-open`: `data-[open=false]:` classes are its hidden look.
   */
  animation?: PopoverContentAnimation;
}

/**
 * Popover Content props for the 'dialog' presentation
 */
export interface PopoverContentDialogProps
  extends Omit<PopupDialogContentProps, 'base'> {
  /**
   * Selects the dialog's props. The presentation itself is set on
   * `Popover`.
   */
  presentation: 'dialog';
  /**
   * Background layer rendered behind the content. Defaults to
   * `<Popover.ContentBackground />`; `null` removes it.
   */
  background?: ReactNode;
}

/**
 * Popover Content props for the 'bottom-sheet' presentation
 */
export interface PopoverContentBottomSheetProps
  extends BaseBottomSheetContentProps {
  /**
   * Selects the bottom sheet's props. The presentation itself is set on
   * `Popover`.
   */
  presentation: 'bottom-sheet';
}

/**
 * Popover Content component props
 */
export type PopoverContentProps =
  | PopoverContentPopoverProps
  | PopoverContentDialogProps
  | PopoverContentBottomSheetProps;

/**
 * Popover Close component props
 */
export type PopoverCloseProps = CloseButtonProps;

/**
 * Popover Title component props
 */
export interface PopoverTitleProps extends TextProps {
  /**
   * Additional CSS classes for the title
   */
  className?: string;
}

/**
 * Popover Description component props
 */
export interface PopoverDescriptionProps extends TextProps {
  /**
   * Additional CSS classes for the description
   */
  className?: string;
}

/**
 * Return type for the usePopover hook
 */
export type UsePopoverReturn = PopupState;

/**
 * Return type for the usePopoverAnimation hook: the swipe of the dialog
 * presentation
 */
export type UsePopoverAnimationReturn = PopupSwipeValues;

/**
 * Motion of the popover trigger's own state changes (its open look)
 */
export type PopoverTriggerAnimation = PopupTriggerAnimation;

/**
 * Popover Arrow component props
 */
export interface PopoverArrowProps {
  /**
   * Custom arrow content, in place of the default SVG
   */
  children?: ReactNode;
  /**
   * Style for the arrow container
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Additional CSS classes for the arrow container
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
   * Fill color of the arrow. Wins over `fillClassName`
   */
  fill?: string;
  /**
   * Stroke (border) color of the arrow. Wins over `strokeClassName`
   */
  stroke?: string;
  /**
   * Class that sets the arrow's fill: an `accent-*` class becomes the color
   * @default 'accent-overlay'
   */
  fillClassName?: string;
  /**
   * Class that sets the arrow's stroke: an `accent-*` class becomes the
   * color
   * @default 'accent-border'
   */
  strokeClassName?: string;
  /**
   * Stroke width of the arrow border
   * @default 1
   */
  strokeWidth?: number;
  /**
   * Baseline inset in pixels for stroke alignment
   * @default 1
   */
  strokeBaselineInset?: number;
  /**
   * Side of the trigger the arrow points from. Defaults to the side the
   * content ended on, after a flip.
   */
  placement?: PopoverPlacement;
}
