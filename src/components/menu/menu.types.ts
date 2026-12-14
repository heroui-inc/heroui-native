import type { ReactNode } from 'react';
import type { TextProps, ViewProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { FullWindowOptions } from '../../helpers/internal/components';
import type {
  Motion,
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPressableStyle,
} from '../../helpers/internal/motion';
import type {
  BaseBottomSheetContentProps,
  PopupOverlayAnimation,
  PopupPopoverContentAnimation,
} from '../../helpers/internal/types';
import type * as MenuPrimitivesTypes from '../../primitives/menu/menu.types';
import type { CloseButtonProps } from '../close-button/close-button.types';

/**
 * Props for the Menu.ContentBackground sub-component.
 * Generic absolute-fill container behind the menu content. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type MenuContentBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * Context value for menu animation state
 */
export interface MenuAnimationContextValue {
  /** Animation progress shared value (0=idle, 1=open, 2=close) */
  progress: SharedValue<number>;
  /** Dragging state shared value */
  isDragging: SharedValue<boolean>;
}

/**
 * Ref type for the Menu Trigger component
 */
export type MenuTriggerRef = MenuPrimitivesTypes.TriggerRef;

/**
 * Presentation mode for the menu content
 */
export type MenuPresentation = 'popover' | 'bottom-sheet';

/**
 * Menu placement options
 */
export type MenuPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * Menu alignment options
 */
export type MenuAlign = 'start' | 'center' | 'end';

/**
 * Menu context value with presentation and placement
 */
export interface MenuContentContextValue {
  /**
   * Current placement of the menu
   */
  placement?: MenuPlacement;
}

/**
 * Menu Root component props
 */
export interface MenuRootProps extends MenuPrimitivesTypes.RootProps {
  /**
   * The content of the menu
   */
  children?: ReactNode;
  /**
   * `'disable-all'`: no motion for the menu and every part inside it
   */
  animation?: MotionDisableAllAnimation;
}

/**
 * Menu Trigger component props
 */
export interface MenuTriggerProps extends MenuPrimitivesTypes.TriggerProps {
  /**
   * The trigger element content
   */
  children?: ReactNode;
  /**
   * Classes for the trigger. It carries `data-open` and `data-disabled`
   * (the trigger's own `isDisabled` or the root's).
   *
   * @example
   * <Menu.Trigger className="data-[open=true]:opacity-70" />
   */
  className?: string;
}

/**
 * Menu Portal component props
 */
export interface MenuPortalProps
  extends Omit<MenuPrimitivesTypes.PortalProps, 'inPlace'> {
  /**
   * Render in react-native-screens' full-window overlay on iOS, so the menu
   * shows above everything in the window, including native modals (formSheet,
   * pageSheet, React Native `Modal`) and their navigation headers. Pass an
   * object for overlay options.
   *
   * While open, the overlay sits above the app, so the React Native element
   * inspector can't select elements behind it.
   *
   * Inside a native modal, an anchored menu is positioned relative to the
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
 * Menu Overlay component props
 */
export interface MenuOverlayProps extends MenuPrimitivesTypes.OverlayProps {
  /**
   * Additional CSS class for the overlay
   */
  className?: string;
  /** How the overlay appears and goes, see {@link PopupOverlayAnimation} */
  animation?: PopupOverlayAnimation;
}

/**
 * Motion of the menu content in the popover presentation: the entrance and
 * exit of {@link PopupPopoverContentAnimation}, and the scale behind an open
 * sub-menu (`data-sub-menu-open`), a 420 ms spring without bounce by
 * default. A `transform` timing applies to both.
 */
export type MenuContentAnimation = PopupPopoverContentAnimation;

/**
 * Menu Content props for 'popover' presentation
 */
export interface MenuContentPopoverProps
  extends MenuPrimitivesTypes.ContentProps {
  /**
   * Presentation mode for the menu content
   */
  presentation: 'popover';
  /**
   * Classes for the content container. It carries `data-ready` (`false`
   * while it is measured and placed) and `data-sub-menu-open`, so
   * `data-[ready=false]:*` restyles the look the entrance starts from and
   * `data-[sub-menu-open=true]:*` the look behind an open sub-menu (scaled
   * to 0.98 and without its shadow by default).
   */
  className?: string;
  /**
   * The menu content
   */
  children?: ReactNode;
  /**
   * Background layer rendered behind the menu content.
   * - `undefined` (default): renders `Menu.ContentBackground`, whose content
   *   is decided by the active library theme (suppressed while a sub-menu
   *   is open)
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Menu.ContentBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: ReactNode;
  /**
   * How the content enters, exits and moves behind an open sub-menu, see
   * {@link MenuContentAnimation}
   */
  animation?: MenuContentAnimation;
}

/**
 * Menu Content props for 'bottom-sheet' presentation
 */
export interface MenuContentBottomSheetProps
  extends BaseBottomSheetContentProps {
  /**
   * Presentation mode for the menu
   */
  presentation: 'bottom-sheet';
}

/**
 * Menu Content component props
 */
export type MenuContentProps =
  | MenuContentPopoverProps
  | MenuContentBottomSheetProps;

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
export interface MenuGroupProps
  extends Omit<MenuPrimitivesTypes.GroupProps, 'asChild'> {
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
 * Motion of an item: its pressed background and press scale (none inside a
 * sub-menu), and every other change you style on `data-pressed`,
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
 * Return type for the useMenu hook
 */
export type UseMenuReturn = MenuPrimitivesTypes.IRootContext;

/**
 * Return type for the useMenuAnimation hook
 */
export interface UseMenuAnimationReturn {
  /** Animation progress shared value (0=idle, 1=open, 2=close) */
  progress: SharedValue<number>;
  /** Dragging state shared value */
  isDragging: SharedValue<boolean>;
}

// --------------------------------------------------
// Re-export primitive types used by consumers
// --------------------------------------------------

export type {
  GroupSelectionMode as MenuGroupSelectionMode,
  ItemVariant as MenuItemVariant,
  MenuKey,
} from '../../primitives/menu/menu.types';
