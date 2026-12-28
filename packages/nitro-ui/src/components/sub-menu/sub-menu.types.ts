import type { ReactNode, Ref } from 'react';
import type { ColorValue, ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';
import type { RenderProp, RenderViewProps } from '../../primitives';
import type { MenuItemProps } from '../menu/menu.types';

export interface SubMenuRootProps extends ViewProps {
  children?: ReactNode;
  /** Open state, controlled. */
  isOpen?: boolean;
  /** Initial open state, uncontrolled. */
  isDefaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isDisabled?: boolean;
  /** `false` or `'disabled'` shows and hides the panel without fading. */
  animation?: boolean | 'disabled';
  /** Replaces the row View with your element; a function also gets `{ isOpen, isDisabled }`. */
  render?: RenderProp<RenderViewProps>;
}

export interface SubMenuTriggerProps extends Omit<MenuItemProps, 'children' | 'id' | 'shouldCloseOnSelect' | 'isSelected' | 'onSelectedChange' | 'variant'> {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /** The trigger's text, for accessibility once NitroUI has it. */
  textValue?: string;
}

export type SubMenuTriggerIndicatorAnimation =
  | boolean
  | 'disabled'
  | { rotation?: { value?: [number, number]; springConfig?: { damping?: number; stiffness?: number; mass?: number } } };

export interface SubMenuTriggerIndicatorProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** Replaces the chevron (custom children don't rotate). */
  children?: ReactNode;
  iconProps?: { size?: number; color?: ColorValue };
  animation?: SubMenuTriggerIndicatorAnimation;
}

export interface SubMenuContentProps extends ViewProps {
  children?: ReactNode;
  /** Replaces the content View with your element; a function also gets `{ isOpen }`. */
  render?: RenderProp<RenderViewProps>;
}

export interface SubMenuContextValue {
  id: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  isDisabled: boolean;
  /** True for the copy of the sub-menu drawn in the open panel. */
  isInPanel: boolean;
}
