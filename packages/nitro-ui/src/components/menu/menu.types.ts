import type { ReactNode, Ref } from 'react';
import type { ColorValue, ViewRef } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp, RenderViewProps } from '../../primitives';
import type {
  PopoverCloseProps,
  PopoverContentProps,
  PopoverOverlayProps,
  PopoverPortalProps,
  PopoverRootProps,
  PopoverTriggerProps,
} from '../popover/popover.types';

export type MenuKey = string | number;
export type MenuSelectionMode = 'none' | 'single' | 'multiple';
export type MenuItemVariant = 'default' | 'danger';

export type MenuRootProps = PopoverRootProps;
export type MenuTriggerProps = PopoverTriggerProps;
export type MenuPortalProps = PopoverPortalProps;
export type MenuOverlayProps = PopoverOverlayProps;
export type MenuContentProps = PopoverContentProps;
export type MenuCloseProps = PopoverCloseProps;

export type MenuLabelProps = TextProps;

export interface MenuGroupProps extends ViewProps {
  children?: ReactNode;
  /** @default 'none' */
  selectionMode?: MenuSelectionMode;
  /** Selected item ids, controlled. */
  selectedKeys?: Iterable<MenuKey>;
  /** Initially selected item ids, uncontrolled. */
  defaultSelectedKeys?: Iterable<MenuKey>;
  onSelectionChange?: (keys: Set<MenuKey>) => void;
  /** Item ids that can't be pressed. */
  disabledKeys?: Iterable<MenuKey>;
  isDisabled?: boolean;
  /** Close the menu when an item is pressed. Defaults to `true`, `false` for `multiple`. */
  shouldCloseOnSelect?: boolean;
  /** In `single` mode, pressing the selected item keeps it selected. @default false */
  disallowEmptySelection?: boolean;
  /** Replaces the group View with your element; a function also gets `{ isDisabled }`. */
  render?: RenderProp<RenderViewProps>;
}

export interface MenuItemRenderProps {
  isSelected: boolean;
  isDisabled: boolean;
  variant: MenuItemVariant;
}

export interface MenuItemProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  /** A string is wrapped in `Menu.ItemTitle`. */
  children?: ReactNode | ((props: MenuItemRenderProps) => ReactNode);
  /** Required inside a `Menu.Group`. */
  id?: MenuKey;
  isDisabled?: boolean;
  /** Overrides the group's (and the default) close-on-press. */
  shouldCloseOnSelect?: boolean;
  /** Selection outside a group, controlled. */
  isSelected?: boolean;
  onSelectedChange?: (isSelected: boolean) => void;
  onPress?: () => void;
  /** @default 'default' */
  variant?: MenuItemVariant;
  /** `false` or `'disabled'` turns the press feedback off. */
  animation?: boolean | 'disabled';
  /** Puts the item's press on your element; a function also gets `{ isSelected, isDisabled }`. */
  render?: RenderProp<PressableProps>;
}

export type MenuItemTitleProps = TextProps;
export type MenuItemDescriptionProps = TextProps;

export interface MenuItemIndicatorProps extends ViewProps {
  children?: ReactNode;
  /** @default 'checkmark' */
  variant?: 'checkmark' | 'dot';
  iconProps?: { size?: number; color?: ColorValue };
  /** Keep the slot (and its width) when the item isn't selected. @default true */
  forceMount?: boolean;
}

export interface MenuContextValue {
  openSubMenuId: string | null;
  openSubMenu: (id: string) => void;
  closeSubMenu: (id: string) => void;
}

export interface MenuGroupContextValue {
  selectionMode: MenuSelectionMode;
  selectedKeys: Set<MenuKey>;
  onSelectionChange: (keys: Set<MenuKey>) => void;
  disabledKeys: Set<MenuKey>;
  isDisabled: boolean;
  shouldCloseOnSelect?: boolean;
  disallowEmptySelection: boolean;
}

export interface MenuItemContextValue {
  id?: MenuKey;
  isSelected: boolean;
  isDisabled: boolean;
  variant: MenuItemVariant;
}
