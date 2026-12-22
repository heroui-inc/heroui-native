import type { ReactNode, Ref } from 'react';
import type { TextProps, ViewProps } from 'react-native';
import type {
  Motion,
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPressableStyle,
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
import type { BaseBottomSheetContentProps } from '../../helpers/internal/types';
import type * as MenuPrimitivesTypes from '../../primitives/menu/menu.types';
import type {
  PopupPresentation,
  PopupRootProps,
  PopupRootRef,
  PopupTriggerRef,
} from '../../primitives/popup';
import type { BottomSheetRef } from '../bottom-sheet/bottom-sheet.types';
import type { CloseButtonProps } from '../close-button/close-button.types';

/**
 * Menu Content Background component props
 */
export type MenuContentBackgroundProps = ViewProps & {
  /**
   * Additional CSS classes for the content background
   */
  className?: string;
};

/**
 * The swipe of the menu's content in the dialog presentation, as shared
 * values, see {@link PopupSwipeValues}
 */
export type MenuAnimationContextValue = PopupSwipeValues;

/**
 * Ref type for the Menu Trigger component
 */
export type MenuTriggerRef = PopupTriggerRef;

/**
 * How the menu's content is presented
 */
export type MenuPresentation = PopupPresentation;

/**
 * Menu placement options
 */
export type MenuPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * Menu alignment options
 */
export type MenuAlign = 'start' | 'center' | 'end';

/**
 * Ref of `Menu`: its view, with `open()`, `close()`, `toggle()` and
 * `isOpen()` to control the menu from outside its tree
 */
export type MenuRootRef = PopupRootRef;

/**
 * Menu Root component props
 */
export interface MenuRootProps
  extends Omit<PopupRootProps, 'outsideClosesRoot'> {
  /**
   * The content of the menu
   */
  children?: ReactNode;
  /**
   * `'disable-all'` turns motion off for the menu and every part inside it
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Menu Trigger component props. The trigger carries `data-open` and
 * `data-disabled`; by default it scales down while the menu is open
 * (`data-[open=true]:scale-100` keeps it still).
 */
export interface MenuTriggerProps extends PopupStyledTriggerProps {}

/**
 * Menu Portal component props
 */
export interface MenuPortalProps extends PopupStyledPortalProps {}

/**
 * Menu Overlay component props. The overlay is visual only: the menu
 * closes on an outside press with or without it.
 */
export interface MenuOverlayProps extends PopupStyledOverlayProps {
  /**
   * Motion of the overlay's fade
   */
  animation?: MenuOverlayAnimation;
}

/**
 * Motion of the menu overlay's fade, see {@link PopupOverlayAnimation}
 */
export type MenuOverlayAnimation = PopupOverlayAnimation;

/**
 * Motion of the menu trigger's own state changes (its open look)
 */
export type MenuTriggerAnimation = PopupTriggerAnimation;

/**
 * Motion of the menu content, see {@link PopupPresenceAnimation}
 */
export type MenuContentAnimation = PopupPresenceAnimation;

/**
 * Props of the dialog presentation, passed as `dialogProps`
 */
export interface MenuContentDialogProps
  extends Pick<PopupDialogContentProps, 'isSwipeable' | 'avoidKeyboard'> {}

/**
 * Props of the bottom-sheet presentation, passed as `bottomSheetProps`: the
 * sheet's own props
 */
export interface MenuContentBottomSheetProps
  extends Omit<BaseBottomSheetContentProps, 'children'> {
  /** Ref to the sheet */
  ref?: Ref<BottomSheetRef>;
}

/**
 * Menu Content component props. The presentation is set on `Menu`; the
 * content takes the props of the popover presentation directly, and those
 * of the other two in `dialogProps` and `bottomSheetProps`.
 */
export interface MenuContentProps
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
   * `<Menu.ContentBackground />`, which follows the library theme; `null`
   * removes it. Used in the popover and dialog presentations.
   */
  background?: ReactNode;
  /**
   * Whether the items scroll inside the content when it is limited to the
   * room on screen, in the popover and dialog presentations. Set `false`
   * when the content brings its own list.
   * @default true
   */
  isScrollable?: boolean;
  /**
   * Motion of the content's entrance and exit, in the popover and dialog
   * presentations. The content carries `data-open`: `data-[open=false]:`
   * classes are its hidden look.
   */
  animation?: MenuContentAnimation;
  /**
   * Props that apply only when `Menu` has `presentation="dialog"`
   */
  dialogProps?: MenuContentDialogProps;
  /**
   * Props that apply only when `Menu` has `presentation="bottom-sheet"`.
   * The sheet has its own look: `className`, `style`, `background` and
   * `animation` of the content do not reach it.
   */
  bottomSheetProps?: MenuContentBottomSheetProps;
  /**
   * @deprecated Set `presentation` on `Menu`. Here it does nothing.
   */
  presentation?: MenuPresentation;
}

/**
 * @deprecated Use {@link MenuContentProps}: the content has one set of
 * props.
 */
export type MenuContentPopoverProps = MenuContentProps;

/**
 * Return type for the useMenu hook
 */
export type UseMenuReturn = PopupState;

/**
 * Menu Close component props
 *
 * Extends CloseButtonProps, allowing full override of all close button props.
 * Automatically handles menu close functionality when pressed.
 */
export type MenuCloseProps = CloseButtonProps;

// --------------------------------------------------
// Group
// --------------------------------------------------

/**
 * Menu Group component props
 */
export interface MenuGroupProps extends MenuPrimitivesTypes.GroupProps {
  /**
   * Additional CSS class for the group container
   */
  className?: string;
  /**
   * The group content (Menu.Item elements)
   */
  children?: ReactNode;
}

// --------------------------------------------------
// Label
// --------------------------------------------------

/**
 * Menu Label component props
 */
export interface MenuLabelProps extends TextProps {
  /**
   * Additional CSS class for the label
   */
  className?: string;
}

// --------------------------------------------------
// Item
// --------------------------------------------------

/**
 * What an item animates with tuned timing: its pressed background
 * (`backgroundColor`) and press scale (`transform`). Every other visual
 * property animates on the base timing.
 */
export type MenuItemChannel = 'backgroundColor' | 'transform';

/**
 * Motion of an item: its pressed background and press scale, and every
 * other change you style on `data-pressed`,
 * `data-selected` or `data-disabled`.
 * - `undefined`: default motion: 150 ms
 * - `false`: changes apply at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @default { backgroundColor: { duration: 150 }, transform: { duration: 150 } }
 *
 * @example
 * <Menu.Item animation={{ transform: false }} />
 */
export type MenuItemAnimation = MotionAnimation<{
  /** Menu.Item: the pressed color */
  backgroundColor?: Motion | false;
  /** Menu.Item: the press scale */
  transform?: Motion | false;
}>;

/**
 * Render function props for MenuItem children
 */
export interface MenuItemRenderProps {
  /** Whether this item is currently selected */
  isSelected: boolean;
  /** Whether the item is disabled */
  isDisabled: boolean;
  /** Whether the item is currently pressed */
  isPressed: boolean;
  /** Visual variant of the item */
  variant: MenuPrimitivesTypes.ItemVariant;
}

/**
 * Menu Item component props
 */
export interface MenuItemProps
  extends Omit<MenuPrimitivesTypes.ItemProps, 'children' | 'style'> {
  /**
   * Classes for the item. It carries `data-pressed`, `data-selected` and
   * `data-disabled` (the effective state: the group's `isDisabled`,
   * `disabledKeys` and `selectedKeys` count); its title, description and
   * indicator carry them too. Its pressed background (the `default` color,
   * a 10% `danger` on the danger variant) and press scale (`scale-98`) are
   * `data-pressed` rules, so a `data-[pressed=true]:bg-*` or transform class
   * replaces them.
   *
   * @example
   * <Menu.Item className="data-[selected=true]:bg-accent-soft" />
   */
  className?: string;
  /**
   * Raw override: wins over className and the item's own motion. A function
   * of the pressed state is supported.
   */
  style?: MotionPressableStyle;
  /** How the item moves between states, see {@link MenuItemAnimation} */
  animation?: MenuItemAnimation;
  /**
   * Child elements to render inside the item, or a render function
   */
  children?: ReactNode | ((props: MenuItemRenderProps) => ReactNode);
}

/**
 * Menu ItemTitle component props
 */
export interface MenuItemTitleProps extends TextProps {
  /**
   * Classes for the item title. It carries its item's `data-pressed`,
   * `data-selected` and `data-disabled`.
   *
   * @example
   * <Menu.ItemTitle className="data-[selected=true]:text-accent" />
   */
  className?: string;
}

/**
 * Menu ItemDescription component props
 */
export interface MenuItemDescriptionProps extends TextProps {
  /**
   * Classes for the item description. It carries its item's
   * `data-pressed`, `data-selected` and `data-disabled`.
   */
  className?: string;
}

/**
 * Visual variant for the item indicator.
 * - `'checkmark'` – Renders a check icon when selected.
 * - `'dot'`       – Renders a small filled circle when selected.
 */
export type MenuItemIndicatorVariant = 'checkmark' | 'dot';

/**
 * Menu Item Indicator icon props (the check icon, or the dot of the `'dot'`
 * variant)
 */
export interface MenuItemIndicatorIconProps {
  /**
   * Size of the icon
   * @default 16 (checkmark), 8 (dot)
   */
  size?: number;
  /**
   * Color of the icon; wins over `colorClassName`
   */
  color?: string;
  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * (`accent-accent`). The icon carries its item's `data-pressed`,
   * `data-selected` and `data-disabled`, so a state class works too:
   * `data-[disabled=true]:accent-muted`.
   * @default 'accent-muted'
   */
  colorClassName?: string;
  /**
   * Classes for the icon's size: `size-*` (or `w-*` / `h-*`) sets it, and
   * `size` wins. The dot also takes `rounded-*` and other view classes. Matched against the same data attributes as
   * `colorClassName` (`data-[pressed=true]:size-5`).
   */
  className?: string;
}

/**
 * Menu ItemIndicator component props
 */
export interface MenuItemIndicatorProps
  extends MenuPrimitivesTypes.ItemIndicatorProps {
  /**
   * Classes for the item indicator. It carries its item's `data-pressed`,
   * `data-selected` and `data-disabled`.
   */
  className?: string;
  /**
   * Visual variant of the indicator.
   * - `'checkmark'` renders a check icon
   * - `'dot'` renders a filled circle
   * @default 'checkmark'
   */
  variant?: MenuItemIndicatorVariant;
  /**
   * Props for the default icon: the check icon, or the dot of the `'dot'`
   * variant
   */
  iconProps?: MenuItemIndicatorIconProps;
}

// --------------------------------------------------
// Hook return types
// --------------------------------------------------

/**
 * Return type for the useMenuAnimation hook
 */
export type UseMenuAnimationReturn = PopupSwipeValues;

// --------------------------------------------------
// Re-export primitive types used by consumers
// --------------------------------------------------

export type {
  GroupSelectionMode as MenuGroupSelectionMode,
  ItemVariant as MenuItemVariant,
  MenuKey,
} from '../../primitives/menu/menu.types';
