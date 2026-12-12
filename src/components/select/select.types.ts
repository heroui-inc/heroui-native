import type { ReactNode } from 'react';
import type { TextProps, ViewProps, ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { FullWindowOptions } from '../../helpers/internal/components';
import type {
  MotionAnimation,
  MotionPressableStyle,
  MotionStyle,
} from '../../helpers/internal/motion';
import type {
  AnimationRootDisableAll,
  BaseBottomSheetContentProps,
  ElementSlots,
  PopupDialogContentAnimation,
  PopupOverlayAnimation,
  PopupPopoverContentAnimation,
} from '../../helpers/internal/types';
import type * as SelectPrimitivesTypes from '../../primitives/select/select.types';
import type { CloseButtonProps } from '../close-button/close-button.types';
import type { DialogContentFallbackSlots } from './select.styles';

/**
 * Props for the Select.ContentBackground sub-component.
 * Generic absolute-fill container behind the select content (shared by
 * popover and dialog presentations). When no `children` are given, the
 * active library theme decides the default content (e.g. a frosted-glass
 * blur layer when the theme is `glass`).
 */
export type SelectContentBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * Select internal state for animation coordination
 */
export type SelectState = 'idle' | 'open' | 'close';

/**
 * Context value for select animation state
 */
export interface SelectAnimationContextValue {
  /** Animation progress shared value (0=idle, 1=open, 2=close) */
  progress: SharedValue<number>;
  /** Dragging state shared value */
  isDragging: SharedValue<boolean>;
  /** Gesture release animation running state shared value */
  isGestureReleaseAnimationRunning: SharedValue<boolean>;
}

/**
 * Ref type for the Select Trigger component
 */
export type SelectTriggerRef = SelectPrimitivesTypes.TriggerRef;

/**
 * Select placement options
 */
export type SelectPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * Select alignment options
 */
export type SelectAlign = 'start' | 'center' | 'end';

/**
 * Select Root component props.
 * Generic on `M extends SelectionMode` — inherits value/onChange typing from the primitive.
 */
export type SelectRootProps<
  M extends SelectPrimitivesTypes.SelectionMode = 'single',
> = SelectPrimitivesTypes.RootProps<M> & {
  /**
   * The content of the select
   */
  children?: ReactNode;
  /**
   * Additional CSS classes for the select root
   */
  className?: string;
  /**
   * The controlled open state of the select
   */
  isOpen?: boolean;
  /**
   * The open state of the select when initially rendered (uncontrolled)
   */
  isDefaultOpen?: boolean;
  /**
   * Animation configuration for select root
   * - `"disable-all"`: Disable all animations including children
   * - `false` or `"disabled"`: Disable only root animations
   * - `true` or `undefined`: Use default animations
   */
  animation?: AnimationRootDisableAll;
};

/**
 * Props for the Select.TriggerBackground sub-component.
 * Generic absolute-fill container behind the default variant's trigger
 * surface. When no `children` are given, the active library theme decides
 * the default content (e.g. a frosted-glass blur layer when the theme is
 * `glass`).
 */
export type SelectTriggerBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * Select Trigger component props
 */
export interface SelectTriggerProps extends SelectPrimitivesTypes.TriggerProps {
  /**
   * The variant of the trigger
   * @default 'default'
   */
  variant?: 'default' | 'unstyled';
  /**
   * The trigger element content
   */
  children?: ReactNode;
  /**
   * Additional CSS class for the trigger
   */
  className?: string;
  /**
   * Background layer rendered behind the trigger surface.
   * - `undefined` (default): renders `Select.TriggerBackground` for the
   *   default variant when the active library theme registers default
   *   background content (e.g. `glass`); otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Select.TriggerBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: ReactNode;
}

/**
 * Icon props for the Select.TriggerIndicator component
 */
export interface SelectTriggerIndicatorIconProps {
  /**
   * Size of the icon
   * @default 16
   */
  size?: number;
  /**
   * Color of the icon
   * @default foreground
   */
  color?: string;
}

/**
 * What the trigger indicator animates with tuned timing: its rotation
 * (`transform`). Every other visual property animates on the base timing.
 */
export type SelectTriggerIndicatorChannel = 'transform';

/**
 * Motion of the trigger indicator: its rotation when the select opens and
 * closes (`data-open`), and every other change you style on it.
 * - `undefined`: default motion: a spring of 395 ms with a little damping
 * - `false`: the indicator changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @default { transform: { duration: 395, bounce: -0.1 } }
 *
 * @example
 * <Select.TriggerIndicator animation={{ duration: 300, bounce: 0.3 }} />
 */
export type SelectTriggerIndicatorAnimation = MotionAnimation;

/**
 * Props for the Select.TriggerIndicator component
 */
export interface SelectTriggerIndicatorProps
  extends Omit<SelectPrimitivesTypes.TriggerIndicatorProps, 'style'> {
  /**
   * Custom trigger indicator content, if not provided defaults to the
   * chevron
   */
  children?: ReactNode;
  /**
   * Classes for the indicator. It carries `data-open`; the default rotation
   * is `data-[open=true]:-rotate-180`, so a rotate class replaces it.
   */
  className?: string;
  /** Raw override: wins over className and the indicator's own motion */
  style?: MotionStyle;
  /**
   * Icon configuration
   */
  iconProps?: SelectTriggerIndicatorIconProps;
  /** How the indicator moves, see {@link SelectTriggerIndicatorAnimation} */
  animation?: SelectTriggerIndicatorAnimation;
}

/**
 * Select Portal component props
 */
export interface SelectPortalProps
  extends Omit<SelectPrimitivesTypes.PortalProps, 'inPlace'> {
  /**
   * Render in react-native-screens' full-window overlay on iOS, so the select
   * shows above everything in the window, including native modals (formSheet,
   * pageSheet, React Native `Modal`) and their navigation headers. Pass an
   * object for overlay options.
   *
   * While open, the overlay sits above the app, so the React Native element
   * inspector can't select elements behind it.
   *
   * Inside a native modal, an anchored select is positioned relative to the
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
 * Animation configuration for Select Overlay component
 */
export type SelectOverlayAnimation = PopupOverlayAnimation;

/**
 * Select Overlay component props
 */
export interface SelectOverlayProps extends SelectPrimitivesTypes.OverlayProps {
  /**
   * Additional CSS class for the overlay
   */
  className?: string;
  /**
   * Animation configuration for overlay
   * - `false` or `"disabled"`: Disable all animations
   * - `true` or `undefined`: Use default animations (progress-based opacity for bottom-sheet/dialog, Keyframe animations for popover)
   * - `object`: Custom animation configuration
   *   - For bottom-sheet/dialog: `opacity` with progress-based values
   *   - For popover: `entering` and/or `exiting` Keyframe animations
   */
  animation?: SelectOverlayAnimation;
  /**
   * Whether animated styles (react-native-reanimated) are active
   * When `false`, the animated style is removed and you can implement custom logic
   * This prop should only be used when you want to write custom styling logic instead of the default animated styles
   * @default true
   */
  isAnimatedStyleActive?: boolean;
}

/**
 * Animation configuration for Select Content Popover component
 * Reuses PopupPopoverContentAnimation since they share the same animation behavior
 */
export type SelectContentPopoverAnimation = PopupPopoverContentAnimation;

/**
 * Select Content props for 'popover' presentation
 */
export interface SelectContentPopoverProps
  extends SelectPrimitivesTypes.PopoverContentProps {
  /**
   * Additional CSS class for the content container
   */
  className?: string;
  /**
   * The select content
   */
  children?: ReactNode;
  /**
   * Background layer rendered behind the select content.
   * - `undefined` (default): renders `Select.ContentBackground`, whose
   *   content is decided by the active library theme
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Select.ContentBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: ReactNode;
  /**
   * Presentation mode for the select
   */
  presentation: 'popover';
  /**
   * Animation configuration for content
   * - `false` or `"disabled"`: Disable all animations
   * - `true` or `undefined`: Use default Keyframe animations (translateY/translateX, scale, opacity based on placement)
   * - `object`: Custom animation configuration with `entering` and/or `exiting` Keyframe animations
   */
  animation?: SelectContentPopoverAnimation;
}

/**
 * Select Content props for 'bottom-sheet' presentation
 */
export interface SelectContentBottomSheetProps
  extends BaseBottomSheetContentProps {
  /**
   * Presentation mode for the select
   */
  presentation: 'bottom-sheet';
}

/**
 * Animation configuration for Select Content component (dialog presentation)
 * Reuses PopupDialogContentAnimation since they share the same animation behavior
 */
export type SelectContentAnimation = PopupDialogContentAnimation;

/**
 * Select Content props for 'dialog' presentation
 */
export interface SelectContentDialogProps
  extends SelectPrimitivesTypes.DialogContentProps {
  /**
   * Additional CSS classes for the content container
   */
  classNames?: ElementSlots<DialogContentFallbackSlots>;
  /**
   * Styles for different parts of the dialog content
   */
  styles?: Partial<Record<DialogContentFallbackSlots, ViewStyle>>;
  /**
   * The select content
   */
  children?: ReactNode;
  /**
   * Background layer rendered behind the select content.
   * - `undefined` (default): renders `Select.ContentBackground`, whose
   *   content is decided by the active library theme
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Select.ContentBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: ReactNode;
  /**
   * Presentation mode for the select
   */
  presentation: 'dialog';
  /**
   * Animation configuration for content
   * - `false` or `"disabled"`: Disable all animations
   * - `true` or `undefined`: Use default Keyframe animations (scale and opacity transitions)
   * - `object`: Custom animation configuration with `entering` and/or `exiting` Keyframe animations
   */
  animation?: SelectContentAnimation;
  /**
   * Whether the dialog content can be swiped to dismiss
   * @default true
   */
  isSwipeable?: boolean;
}

/**
 * Select Content component props
 */
export type SelectContentProps =
  | SelectContentPopoverProps
  | SelectContentBottomSheetProps
  | SelectContentDialogProps;

/**
 * Select Close component props
 *
 * Extends CloseButtonProps, allowing full override of all close button props.
 * Automatically handles select close functionality when pressed.
 */
export type SelectCloseProps = CloseButtonProps;

/**
 * Select Value component props
 */
export interface SelectValueProps extends SelectPrimitivesTypes.ValueProps {
  /**
   * Additional CSS class for the value
   */
  className?: string;
}

/**
 * Select List Label component props
 */
export interface SelectListLabelProps extends TextProps {
  /**
   * Additional CSS class for the list label
   */
  className?: string;
}

/**
 * Render function props for SelectItem children
 */
export interface SelectItemRenderProps {
  /** Whether this item is currently selected */
  isSelected: boolean;
  /** The value of the item */
  value: string;
  /** Whether the item is disabled */
  isDisabled: boolean;
  /** Whether the item is pressed */
  isPressed: boolean;
}

/**
 * Motion of an item: every change you style on `data-pressed`,
 * `data-selected` or `data-disabled`. The item has no pressed look by
 * default.
 * - `undefined`: default motion: 200 ms (`ease-out`)
 * - `false`: changes apply at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 */
export type SelectItemAnimation = MotionAnimation;

/**
 * Select Item component props
 */
export interface SelectItemProps
  extends Omit<SelectPrimitivesTypes.ItemProps, 'children' | 'style'> {
  /**
   * Classes for the item. It carries `data-pressed`, `data-selected` and
   * `data-disabled`, so `data-[pressed=true]:bg-*` styles the pressed state
   * and animates.
   */
  className?: string;
  /**
   * Raw override: wins over className and the item's own motion. A function
   * of the pressed state is supported.
   */
  style?: MotionPressableStyle;
  /** How the item moves between states, see {@link SelectItemAnimation} */
  animation?: SelectItemAnimation;
  /**
   * Child elements to render inside the item, or a render function
   */
  children?: ReactNode | ((props: SelectItemRenderProps) => ReactNode);
}

/**
 * Select Item Label component props
 */
export interface SelectItemLabelProps extends Omit<TextProps, 'children'> {
  /**
   * Additional CSS class for the item label
   */
  className?: string;
}

/**
 * Select Item Description component props
 */
export interface SelectItemDescriptionProps extends TextProps {
  /**
   * Additional CSS class for the item description
   */
  className?: string;
}

/**
 * Select Item Indicator Icon props
 */
export interface SelectItemIndicatorIconProps {
  /**
   * Size of the check icon
   * @default 16
   */
  size?: number;
  /**
   * Color of the check icon
   * @default theme accent-soft-foreground color
   */
  color?: string;
}

/**
 * Select Item Indicator component props
 */
export interface SelectItemIndicatorProps
  extends SelectPrimitivesTypes.ItemIndicatorProps {
  /**
   * Additional CSS class for the item indicator
   */
  className?: string;
  /**
   * Check icon props
   */
  iconProps?: SelectItemIndicatorIconProps;
}
