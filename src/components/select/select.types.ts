import type { ReactNode, Ref } from 'react';
import type { TextProps, ViewProps, ViewStyle } from 'react-native';
import type {
  Motion,
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPressableStyle,
  MotionStyle,
} from '../../helpers/internal/motion';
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
import type {
  BaseBottomSheetContentProps,
  ElementSlots,
} from '../../helpers/internal/types';
import type {
  PopupPresentation,
  PopupTriggerRef,
} from '../../primitives/popup';
import type * as SelectPrimitivesTypes from '../../primitives/select/select.types';
import type { BottomSheetRef } from '../bottom-sheet/bottom-sheet.types';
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
 * The swipe of the select's content in the dialog presentation, as shared
 * values, see {@link PopupSwipeValues}
 */
export type SelectAnimationContextValue = PopupSwipeValues;

/**
 * Ref type for the Select Trigger component
 */
export type SelectTriggerRef = PopupTriggerRef;

/**
 * How the select's content is presented
 */
export type SelectPresentation = PopupPresentation;

/**
 * Select placement options
 */
export type SelectPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * Select alignment options
 */
export type SelectAlign = 'start' | 'center' | 'end';

/**
 * Ref of `Select`: its view, with `open()`, `close()`, `toggle()` and
 * `isOpen()` to control the select from outside its tree
 */
export type SelectRootRef = SelectPrimitivesTypes.RootRef;

/**
 * A selected option: the item's `value` and `label`, or `undefined` while
 * nothing is selected
 */
export type SelectOption = SelectPrimitivesTypes.SelectOption;

/**
 * Select Root component props
 */
export type SelectRootProps<
  M extends SelectPrimitivesTypes.SelectionMode = 'single',
> = SelectPrimitivesTypes.RootProps<M> & {
  /**
   * The content of the select
   */
  children?: ReactNode;
  /**
   * Additional CSS classes for the root
   */
  className?: string;
  /**
   * `'disable-all'` turns motion off for the select and every part inside
   * it
   */
  animation?: MotionDisableAllAnimation;
};

/**
 * Props for the Select.TriggerBackground sub-component.
 * Generic absolute-fill container behind the trigger's form field
 * surface. When no `children` are given, the active library theme decides
 * the default content (e.g. a frosted-glass blur layer when the theme is
 * `glass`).
 */
export type SelectTriggerBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * Select Trigger component props. The trigger carries `data-open`,
 * `data-pressed` and `data-disabled`. On its own element it looks like a
 * form field: while the select is open it is highlighted
 * (`data-[open=true]:` classes change the look) and it does not scale, as a
 * form field stays in line with the fields around it. An element given to
 * `render` brings its own look instead, so a trigger that is not a form
 * field is `render={<Button />}` or `render={<Pressable />}`.
 */
export interface SelectTriggerProps extends PopupStyledTriggerProps {
  /**
   * Background layer rendered behind the trigger surface. Defaults to the
   * library theme's layer while the trigger has its form field look (no
   * `render`); `null` removes it.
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
   * Color of the icon; wins over `colorClassName`
   */
  color?: string;
  /**
   * Classes for the icon's color: an `accent-*` class becomes its color.
   * The icon carries `data-open`, so `data-[open=true]:accent-accent` works.
   * @default 'accent-foreground'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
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
export type SelectTriggerIndicatorAnimation = MotionAnimation<{
  /** Select.TriggerIndicator: the chevron turn */
  transform?: Motion | false;
}>;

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
export interface SelectPortalProps extends PopupStyledPortalProps {}

/**
 * Motion of the select overlay's fade, see {@link PopupOverlayAnimation}
 */
export type SelectOverlayAnimation = PopupOverlayAnimation;

/**
 * Select Overlay component props. The overlay is visual only: the select
 * closes on an outside press with or without it.
 */
export interface SelectOverlayProps extends PopupStyledOverlayProps {
  /**
   * Motion of the overlay's fade
   */
  animation?: SelectOverlayAnimation;
}

/**
 * Motion of the select content, see {@link PopupPresenceAnimation}
 */
export type SelectContentAnimation = PopupPresenceAnimation;

/**
 * @deprecated Use {@link SelectContentAnimation}
 */
export type SelectContentPopoverAnimation = SelectContentAnimation;

/**
 * Props of the dialog presentation, passed as `dialogProps`
 */
export interface SelectContentDialogProps
  extends Pick<PopupDialogContentProps, 'isSwipeable' | 'avoidKeyboard'> {
  /**
   * Additional CSS classes for the wrapper around the content and for the
   * content
   */
  classNames?: ElementSlots<DialogContentFallbackSlots>;
  /**
   * Styles for the wrapper around the content and for the content
   */
  styles?: Partial<Record<DialogContentFallbackSlots, ViewStyle>>;
}

/**
 * Props of the bottom-sheet presentation, passed as `bottomSheetProps`: the
 * sheet's own props
 */
export interface SelectContentBottomSheetProps
  extends Omit<BaseBottomSheetContentProps, 'children'> {
  /** Ref to the sheet */
  ref?: Ref<BottomSheetRef>;
}

/**
 * Select Content component props. The presentation is set on `Select`; the
 * content takes the props of the popover presentation directly, and those
 * of the other two in `dialogProps` and `bottomSheetProps`.
 */
export interface SelectContentProps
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
   * `<Select.ContentBackground />`, which follows the library theme;
   * `null` removes it. Used in the popover and dialog presentations.
   */
  background?: ReactNode;
  /**
   * Whether the items scroll inside the content when it is limited to the
   * room on screen, opening with the selected item in view. Set `false`
   * when the content brings its own list.
   * @default true in the popover presentation, false in the dialog one
   */
  isScrollable?: boolean;
  /**
   * Motion of the content's entrance and exit, in the popover and dialog
   * presentations. The content carries `data-open`: `data-[open=false]:`
   * classes are its hidden look.
   */
  animation?: SelectContentAnimation;
  /**
   * Props that apply only when `Select` has `presentation="dialog"`
   */
  dialogProps?: SelectContentDialogProps;
  /**
   * Props that apply only when `Select` has `presentation="bottom-sheet"`.
   * The sheet has its own look: `className`, `style`, `background` and
   * `animation` of the content do not reach it.
   */
  bottomSheetProps?: SelectContentBottomSheetProps;
  /**
   * @deprecated Set `presentation` on `Select`. Here it does nothing.
   */
  presentation?: SelectPresentation;
}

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
   * Classes for the value text. It carries `data-placeholder`: `true` while
   * no value is selected and the placeholder shows.
   *
   * @example
   * <Select.Value className="data-[placeholder=true]:text-muted" />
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
   * Classes for the item. Each state is a data attribute: `data-selected`,
   * `data-pressed`, `data-disabled`; its label, description, indicator and
   * check icon carry them too. `data-[pressed=true]:bg-*` styles the pressed
   * state and animates.
   *
   * @example
   * <Select.Item className="rounded-xl data-[pressed=true]:bg-default" />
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
   * Classes for the item label. It carries the item's `data-selected`,
   * `data-pressed` and `data-disabled`.
   *
   * @example
   * <Select.ItemLabel className="data-[selected=true]:text-accent" />
   */
  className?: string;
}

/**
 * Select Item Description component props
 */
export interface SelectItemDescriptionProps extends TextProps {
  /**
   * Classes for the item description. It carries the item's
   * `data-selected`, `data-pressed` and `data-disabled`.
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
   * Color of the check icon; wins over `colorClassName`
   */
  color?: string;
  /**
   * Classes for the check icon's color: an `accent-*` class becomes its
   * color. The icon carries the item's `data-selected`, `data-pressed` and
   * `data-disabled`, so `data-[pressed=true]:accent-foreground` works.
   * @default 'accent-accent-soft-foreground'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * Select Item Indicator component props
 */
export interface SelectItemIndicatorProps
  extends SelectPrimitivesTypes.ItemIndicatorProps {
  /**
   * Classes for the item indicator. It carries the item's `data-selected`,
   * `data-pressed` and `data-disabled`.
   */
  className?: string;
  /**
   * Check icon props
   */
  iconProps?: SelectItemIndicatorIconProps;
}

/**
 * Motion of the select trigger's own state changes (its open look)
 */
export type SelectTriggerAnimation = PopupTriggerAnimation;

/**
 * Return type for the useSelectAnimation hook: the swipe of the dialog
 * presentation
 */
export type UseSelectAnimationReturn = PopupSwipeValues;

/**
 * Return type for the useSelect hook: the select's value and its popup
 * state
 */
export type UseSelectReturn = PopupState & SelectPrimitivesTypes.IRootContext;
