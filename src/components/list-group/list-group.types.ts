import type { PressableProps, TextProps, ViewProps } from 'react-native';
import type { RenderablePressableProps } from '../../helpers/internal/types';
import type { SurfaceVariant } from '../surface/surface.types';

/**
 * Props for the ListGroup.Root component.
 * Renders a Surface-based container for grouped list items.
 */
export interface ListGroupRootProps extends ViewProps {
  /**
   * Children elements to be rendered inside the list group
   */
  children?: React.ReactNode;
  /**
   * Visual variant of the underlying Surface
   * @default "default"
   */
  variant?: SurfaceVariant;
  /**
   * Additional CSS classes for the root container
   */
  className?: string;
}

/**
 * Props for the ListGroup.Item component.
 * Renders a single pressable row inside the list group.
 */
export interface ListGroupItemProps extends PressableProps {
  /**
   * Children elements to be rendered inside the item
   */
  children?: React.ReactNode;
  /**
   * Classes for the item. Each state is a data attribute: `data-pressed`,
   * `data-disabled` (the `disabled` prop); the title, description and
   * suffix carry them too.
   *
   * @example
   * <ListGroup.Item className="data-[pressed=true]:bg-default" />
   */
  className?: string;
  /**
   * Replaces the row's Pressable: an element the row's props are merged
   * into, or a function that gets the props and the state (`isPressed`,
   * `isDisabled`). The row's content stays in the item.
   *
   * @example
   * <ListGroup.Item render={<Link href="/settings/profile" />}>…</ListGroup.Item>
   */
  render?: RenderablePressableProps['render'];
}

/**
 * Props for icon elements used by ListGroup sub-components
 */
export interface ListGroupIconProps {
  /**
   * Size of the icon in pixels
   * @default 16
   */
  size?: number;
  /**
   * Color of the icon; wins over `colorClassName`
   */
  color?: string;
  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * (`accent-foreground`). The icon carries the item's states, so a state
   * class works too: `data-[pressed=true]:accent-foreground`.
   * @default 'accent-muted'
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
 * Props for the ListGroup.ItemPrefix component.
 * Renders content before the item content area (e.g. an icon or avatar).
 */
export interface ListGroupItemPrefixProps extends ViewProps {
  /**
   * Children elements to be rendered inside the prefix slot
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes for the prefix
   */
  className?: string;
}

/**
 * Props for the ListGroup.ItemContent component.
 * Renders the main content area of an item, typically containing title and description.
 */
export interface ListGroupItemContentProps extends ViewProps {
  /**
   * Children elements to be rendered inside the content area
   */
  children?: React.ReactNode;
  /**
   * Additional CSS classes for the content area
   */
  className?: string;
}

/**
 * Props for the ListGroup.ItemTitle component.
 * Renders the primary text label for an item.
 */
export interface ListGroupItemTitleProps extends TextProps {
  /**
   * Title text or custom content
   */
  children?: React.ReactNode;
  /**
   * Classes for the title. It carries the item's `data-pressed` and
   * `data-disabled`.
   */
  className?: string;
}

/**
 * Props for the ListGroup.ItemDescription component.
 * Renders secondary descriptive text below the title.
 */
export interface ListGroupItemDescriptionProps extends TextProps {
  /**
   * Description text or custom content
   */
  children?: React.ReactNode;
  /**
   * Classes for the description. It carries the item's `data-pressed` and
   * `data-disabled`.
   */
  className?: string;
}

/**
 * Props for the ListGroup.ItemSuffix component.
 * Renders trailing content for an item, with a default chevron-right icon.
 */
export interface ListGroupItemSuffixProps extends ViewProps {
  /**
   * Children elements to override the default chevron-right icon
   */
  children?: React.ReactNode;
  /**
   * Classes for the suffix. It carries the item's `data-pressed` and
   * `data-disabled`; so does the default icon.
   */
  className?: string;
  /**
   * Props to customise the default chevron-right icon.
   * Only takes effect when no children are provided.
   */
  iconProps?: ListGroupIconProps;
}
