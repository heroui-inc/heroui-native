import type { ReactNode, Ref } from 'react';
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
  PopupRootRef,
  PopupTriggerRef,
} from '../../primitives/popup';
import type { BottomSheetRef } from '../bottom-sheet/bottom-sheet.types';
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
 * Ref of `Popover`: its view, with `open()`, `close()`, `toggle()` and
 * `isOpen()` to control the popover from outside its tree
 */
export type PopoverRootRef = PopupRootRef;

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
 * Props of the dialog presentation, passed as `dialogProps`
 */
export interface PopoverContentDialogProps
  extends Pick<PopupDialogContentProps, 'isSwipeable' | 'avoidKeyboard'> {}

/**
 * Props of the bottom-sheet presentation, passed as `bottomSheetProps`: the
 * sheet's own props
 */
export interface PopoverContentBottomSheetProps
  extends Omit<BaseBottomSheetContentProps, 'children'> {
  /** Ref to the sheet */
  ref?: Ref<BottomSheetRef>;
}

/**
 * Popover Content component props. The presentation is set on `Popover`;
 * the content takes the props of the popover presentation directly, and
 * those of the other two in `dialogProps` and `bottomSheetProps`.
 */
export interface PopoverContentProps
  extends Omit<
    PopupAnchoredContentProps,
    | 'base'
    | 'overlap'
    | 'overlapX'
    | 'enterDefaults'
    | 'exitDefaults'
    | 'dimWhenNested'
    | 'hasOverflowingParts'
  > {
  /**
   * Background layer rendered behind the content. Defaults to
   * `<Popover.ContentBackground />`, which follows the library theme;
   * `null` removes it. Used in the popover and dialog presentations.
   */
  background?: ReactNode;
  /**
   * Motion of the content's entrance and exit, in the popover and dialog
   * presentations. The content carries `data-open`: `data-[open=false]:`
   * classes are its hidden look.
   */
  animation?: PopoverContentAnimation;
  /**
   * Props that apply only when `Popover` has `presentation="dialog"`
   */
  dialogProps?: PopoverContentDialogProps;
  /**
   * Props that apply only when `Popover` has `presentation="bottom-sheet"`.
   * The sheet has its own look: `className`, `style`, `background` and
   * `animation` of the content do not reach it.
   */
  bottomSheetProps?: PopoverContentBottomSheetProps;
  /**
   * @deprecated Set `presentation` on `Popover`. Here it does nothing.
   */
  presentation?: PopoverPresentation;
}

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
   * Stroke (border) color of the arrow. Wins over `strokeClassName`. With
   * no color from either, the arrow has no stroke
   */
  stroke?: string;
  /**
   * Class that sets the arrow's fill: an `accent-*` class becomes the color
   * @default 'accent-overlay'
   */
  fillClassName?: string;
  /**
   * Class that sets the arrow's stroke: an `accent-*` class becomes the
   * color. The arrow has no stroke by default; when the content has a
   * border, give the arrow its color (`accent-border`)
   */
  strokeClassName?: string;
  /**
   * Stroke width of the arrow border, drawn when the arrow has a stroke
   * color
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
