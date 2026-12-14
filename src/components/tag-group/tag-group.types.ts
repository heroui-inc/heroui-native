import type { TextProps, ViewProps } from 'react-native';
import type {
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPressableStyle,
  MotionStyle,
} from '../../helpers/internal/motion';
import type * as TagGroupPrimitivesTypes from '../../primitives/tag-group/tag-group.types';

/**
 * Size variants for TagGroup tags
 */
export type TagGroupSize = 'sm' | 'md' | 'lg';

/**
 * Visual variant for TagGroup tags
 */
export type TagGroupVariant = 'default' | 'surface';

/**
 * Render props passed to TagGroup.Item's render function children
 */
export interface TagRenderProps {
  /** Whether the tag is currently selected */
  isSelected: boolean;
  /** Whether the tag is disabled (merged from root, disabledKeys, and item prop) */
  isDisabled: boolean;
  /** Whether the tag is pressed */
  isPressed: boolean;
}

/**
 * Props for the TagGroup root component.
 * Wraps the primitive Root with size, variant, and animation support.
 */
export interface TagGroupProps
  extends Omit<TagGroupPrimitivesTypes.RootProps, 'asChild'> {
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
}

/**
 * Props for the TagGroup.List component.
 * Container that renders the list of tags with optional empty state.
 */
export interface TagGroupListProps extends ViewProps {
  /** Child elements to render inside the list */
  children?: React.ReactNode;

  /** Additional CSS classes for the list container */
  className?: string;

  /** Function to render when the list has no tags */
  renderEmptyState?: () => React.ReactNode;
}

/**
 * Props for the TagGroup.ItemBackground sub-component.
 * Generic absolute-fill container behind the tag. When no `children` are
 * given, the active library theme decides the default content (e.g. a
 * frosted-glass blur layer when the theme is `glass`).
 */
export type TagGroupItemBackgroundProps = ViewProps & {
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
  extends Omit<
    TagGroupPrimitivesTypes.ItemProps,
    'asChild' | 'children' | 'style'
  > {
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
  extends Omit<TagGroupPrimitivesTypes.RemoveButtonProps, 'asChild'> {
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
 * Context value shared between TagGroup and its child components
 */
export interface TagGroupContextValue {
  /** Size of the tags */
  size: TagGroupSize;

  /** Visual variant of the tags */
  variant: TagGroupVariant;
}
