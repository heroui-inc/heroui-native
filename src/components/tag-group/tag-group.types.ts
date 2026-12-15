import type { Ref } from 'react';
import type { TextProps, ViewProps } from 'react-native';
import type {
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPressableStyle,
  MotionStyle,
} from '../../helpers/internal/motion';
import type { TextRef, ViewRef } from '../../helpers/internal/types';
import type * as TagGroupPrimitivesTypes from '../../primitives/tag-group/tag-group.types';

/** `Omit` per member of a union, so selection-mode props stay discriminated. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

/**
 * Size variants for TagGroup tags
 */
export type TagGroupSize = 'sm' | 'md' | 'lg';

/**
 * Visual variant for TagGroup tags
 */
export type TagGroupVariant = 'default' | 'surface';

/** Selected tag(s): a string (or none) in single mode, an array in multiple mode */
export type TagGroupValue = TagGroupPrimitivesTypes.TagGroupValue;

/** Selection mode of a TagGroup */
export type TagGroupSelectionMode = TagGroupPrimitivesTypes.SelectionMode;

/**
 * Options of `subscribe` on the TagGroup ref and of `useTagGroupSubscription`
 */
export type TagGroupSubscribeOptions =
  TagGroupPrimitivesTypes.TagGroupSubscribeOptions;

/**
 * Ref of the TagGroup root: the native view, plus `getValue()` and
 * `subscribe()`
 */
export type TagGroupRootRef = TagGroupPrimitivesTypes.RootRef;

/**
 * Key type of a tag.
 *
 * @deprecated Tags are identified by a string `value`. Kept for type compatibility.
 */
export type TagKey = string | number;

/**
 * Render props passed to TagGroup.Item's render function children
 */
export interface TagRenderProps {
  /** Whether the tag is currently selected */
  isSelected: boolean;
  /** Whether the tag is disabled (merged from root, disabledValues, and item prop) */
  isDisabled: boolean;
  /** Whether the tag is pressed */
  isPressed: boolean;
}

/**
 * Props for the TagGroup root component.
 * Wraps the primitive Root with size, variant, and animation support.
 */
export type TagGroupProps = DistributiveOmit<
  TagGroupPrimitivesTypes.RootProps,
  'extra'
> & {
  /** Size of all tags in the group @default "md" */
  size?: TagGroupSize;

  /** Visual variant of all tags in the group @default "default" */
  variant?: TagGroupVariant;

  /** Additional CSS classes for the tag group container */
  className?: string;

  /**
   * Animation configuration for tag group
   * - `"disable-all"`: Disable all animations including children
   * - `undefined`: Use default animations
   */
  animation?: MotionDisableAllAnimation;
};

/**
 * Argument of `renderItem` on TagGroup.List
 */
export type TagGroupRenderItemInfo<T> = {
  /** The item from `items` */
  item: T;
  /** Its index in `items` */
  index: number;
};

/**
 * Props for the TagGroup.List component.
 * Container that renders the tags, from `children` or from `items`, with an
 * optional empty state.
 */
export interface TagGroupListProps<T = unknown> extends ViewProps {
  /** Child elements to render inside the list */
  children?: React.ReactNode;

  /** Additional CSS classes for the list container */
  className?: string;

  /** Function to render when the list has no tags */
  renderEmptyState?: () => React.ReactNode;

  /**
   * Data to render as tags, instead of `children`. Each item is rendered by
   * `renderItem` (return a `TagGroup.Item`). Rows are memoized: when the
   * TagGroup's parent re-renders (e.g. a controlled `value`), unchanged rows
   * are skipped.
   */
  items?: readonly T[];

  /**
   * Key of an item in `items`
   * @default `item.key`, then `item.id`, then the index
   */
  keyExtractor?: (item: T, index: number) => string;

  /**
   * Renders one item of `items`; return a `TagGroup.Item`. Read through a
   * ref, so an inline function is fine. If it reads state other than the
   * item, pass that state as `extraData`.
   */
  renderItem?: (info: TagGroupRenderItemInfo<T>) => React.ReactElement | null;

  /**
   * Re-renders every row of `items` when it changes (state that
   * `renderItem` reads besides the item itself)
   */
  extraData?: unknown;

  ref?: Ref<ViewRef>;
}

/**
 * Props for the TagGroup.ItemBackground sub-component.
 * Generic absolute-fill container behind the tag. When no `children` are
 * given, the active library theme decides the default content (e.g. a
 * frosted-glass blur layer when the theme is `glass`).
 */
export type TagGroupItemBackgroundProps = ViewProps & {
  ref?: Ref<ViewRef>;
  /** Additional CSS classes */
  className?: string;
};

/**
 * Props for the TagGroup.Item component.
 * Represents an individual tag within a TagGroup.
 */
/**
 * Motion of a tag, or of its label, between states.
 * - `undefined`: default motion: the selected colors fade on the base
 *   timing (200 ms, `ease-out`)
 * - `false`: the part changes at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @example
 * <TagGroup.Item animation={{ backgroundColor: { duration: 150 } }} />
 */
export type TagGroupItemAnimation = MotionAnimation;

export interface TagGroupItemProps
  extends Omit<TagGroupPrimitivesTypes.ItemProps, 'children' | 'style'> {
  /** Tag content: string, elements, or a render function receiving TagRenderProps */
  children?:
    | React.ReactNode
    | ((renderProps: TagRenderProps) => React.ReactNode);

  /**
   * Classes for the tag. Each state is a data attribute: `data-selected`,
   * `data-pressed`, `data-disabled`; the label, the remove button and its
   * icon carry them too.
   *
   * @example
   * <TagGroup.Item className="data-[selected=true]:bg-success-soft" />
   */
  className?: string;

  /**
   * Raw override: wins over className and the tag's own motion. Accepts a
   * function of the pressed state.
   */
  style?: MotionPressableStyle;

  /** How the tag moves between states. See {@link TagGroupItemAnimation}. */
  animation?: TagGroupItemAnimation;

  /**
   * Background layer rendered behind the tag surface.
   * - `undefined` (default): renders `TagGroup.ItemBackground` while
   *   unselected when the active library theme registers default background
   *   content (e.g. `glass`); otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `TagGroup.ItemBackground` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
}

/**
 * Props for the TagGroup.ItemLabel component.
 * Renders the text label of a tag.
 */
export interface TagGroupItemLabelProps extends Omit<TextProps, 'style'> {
  ref?: Ref<TextRef>;
  /** Text content to render */
  children?: React.ReactNode;

  /**
   * Classes for the label. It carries the tag's states (`data-selected`,
   * `data-pressed`, `data-disabled`).
   *
   * @example
   * <TagGroup.ItemLabel className="data-[selected=true]:text-success" />
   */
  className?: string;

  /**
   * Style of the label. Accepts your own Reanimated CSS animations and
   * `useAnimatedStyle` results.
   */
  style?: MotionStyle;

  /** How the label moves between states. See {@link TagGroupItemAnimation}. */
  animation?: TagGroupItemAnimation;
}

/**
 * Props for customizing the default remove icon
 */
export interface TagRemoveButtonIconProps {
  /** Size of the icon @default 12 */
  size?: number;
  /** Color of the icon; wins over `colorClassName` */
  color?: string;
  /**
   * Classes for the icon's color: an `accent-*` class becomes its color,
   * and the icon carries the tag's states (`data-selected`, `data-pressed`,
   * `data-disabled`)
   * @default 'accent-field-foreground data-[selected=true]:accent-accent-soft-foreground'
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
 * Props for the TagGroup.ItemRemoveButton component.
 * Renders a button to remove the tag from the group.
 */
export interface TagGroupItemRemoveButtonProps
  extends TagGroupPrimitivesTypes.RemoveButtonProps {
  /** Custom icon or content for the remove button */
  children?: React.ReactNode;

  /**
   * Classes for the remove button. It carries the tag's states
   * (`data-selected`, `data-pressed`, `data-disabled`).
   */
  className?: string;

  /** Props for customizing the default close icon. Only applies when no children are provided */
  iconProps?: TagRemoveButtonIconProps;
}

/**
 * Value of `useTagGroup`: the root state, as plain values
 */
export type TagGroupRootContextValue = TagGroupPrimitivesTypes.RootContext;

/**
 * Value of `useTagGroupItem`: the state of the enclosing tag, as plain
 * values. The TagGroup store stays internal.
 */
export type TagGroupItemContextValue = {
  /** The tag's value */
  value: string;
  /** Id of the tag view */
  nativeID: string;
  /** Whether the tag is selected */
  isSelected: boolean;
  /** Whether the tag is disabled (root, `disabledValues` or its own prop) */
  isDisabled: boolean;
  /** Whether the TagGroup has `onRemove` (tags can be removed) */
  allowsRemoving: boolean;
  /** Size of the enclosing TagGroup */
  size: TagGroupSize;
  /** Visual variant of the enclosing TagGroup */
  variant: TagGroupVariant;
};

/**
 * Size and variant of a TagGroup, stored with its root settings
 *
 * @internal
 */
export type TagGroupStyleConfig = {
  size: TagGroupSize;
  variant: TagGroupVariant;
};

/**
 * Context values shared between TagGroup and its child components
 *
 * @deprecated No longer used: the TagGroup keeps its settings in an internal
 * store, read through `useTagGroupItem()`. Kept for type compatibility.
 */
export interface TagGroupContextValue {
  /** Size of the tags */
  size: TagGroupSize;

  /** Visual variant of the tags */
  variant: TagGroupVariant;
}
