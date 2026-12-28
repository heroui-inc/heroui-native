import type { ReactNode, Ref } from 'react';
import type { ColorValue, ViewRef } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp, RenderTextProps, RenderViewProps } from '../../primitives';

export type TagKey = string | number;
export type TagGroupSelectionMode = 'none' | 'single' | 'multiple';
export type TagGroupSize = 'sm' | 'md' | 'lg';
export type TagGroupVariant = 'default' | 'surface';

/** Root animation: `'disable-all'` turns off the animations of everything inside. */
export type TagGroupRootAnimation = 'disable-all' | undefined;

export interface TagGroupProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /** @default 'none' */
  selectionMode?: TagGroupSelectionMode;
  /** The selected tags (controlled). */
  selectedKeys?: Iterable<TagKey>;
  /** The initially selected tags (uncontrolled). */
  defaultSelectedKeys?: Iterable<TagKey>;
  onSelectionChange?: (keys: Set<TagKey>) => void;
  /** Tags that can't be selected or removed. */
  disabledKeys?: Iterable<TagKey>;
  /** Called with the tag to remove when its ItemRemoveButton is pressed. */
  onRemove?: (keys: Set<TagKey>) => void;
  /** @default 'md' */
  size?: TagGroupSize;
  /** @default 'default' */
  variant?: TagGroupVariant;
  /** @default false */
  isDisabled?: boolean;
  /** @default false */
  isInvalid?: boolean;
  /** @default false */
  isRequired?: boolean;
  animation?: TagGroupRootAnimation;
  /** Replaces the root View. */
  render?: RenderProp<RenderViewProps>;
}

export interface TagGroupListProps extends ViewProps {
  ref?: Ref<ViewRef>;
  children?: ReactNode;
  /** Shown when the list has no tags. */
  renderEmptyState?: () => ReactNode;
  /** Replaces the list View. */
  render?: RenderProp<RenderViewProps>;
}

export interface TagRenderProps {
  isSelected: boolean;
  isDisabled: boolean;
}

export interface TagGroupItemProps extends Omit<ViewProps, 'children' | 'id'> {
  ref?: Ref<ViewRef>;
  /** The tag's key. */
  id: TagKey;
  /** A string renders an ItemLabel. A function receives the render props. */
  children?: ReactNode | ((props: TagRenderProps) => ReactNode);
  isDisabled?: boolean;
  /** A layer behind the tag content; `null` removes it. */
  background?: ReactNode;
  onPress?: () => void;
  /** Replaces the tag's pressable View. */
  render?: RenderProp<PressableProps>;
}

export interface TagGroupItemBackgroundProps extends ViewProps {
  ref?: Ref<ViewRef>;
}

export interface TagGroupItemLabelProps extends TextProps {
  /** Replaces the label Text. */
  render?: RenderProp<RenderTextProps>;
}

export interface TagGroupItemRemoveButtonIconProps {
  /** @default 12 */
  size?: number;
  /** @default theme `field-foreground`, `accent-soft-foreground` when selected */
  color?: ColorValue;
}

export interface TagGroupItemRemoveButtonProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** Replaces the close icon. */
  children?: ReactNode;
  iconProps?: TagGroupItemRemoveButtonIconProps;
  onPress?: () => void;
  /** Replaces the button's pressable View. */
  render?: RenderProp<PressableProps>;
}

/** The group's state, from `useTagGroup()`. */
export interface TagGroupContextValue {
  selectionMode: TagGroupSelectionMode;
  selectedKeys: Set<TagKey>;
  onSelectionChange: (keys: Set<TagKey>) => void;
  disabledKeys: Set<TagKey>;
  isDisabled: boolean;
  isInvalid: boolean;
  isRequired: boolean;
  onRemove?: (keys: Set<TagKey>) => void;
  size: TagGroupSize;
  variant: TagGroupVariant;
}

/** A tag's state, from `useTagGroupItem()`. */
export interface TagGroupItemContextValue {
  id: TagKey;
  isSelected: boolean;
  isDisabled: boolean;
  allowsRemoving: boolean;
}
