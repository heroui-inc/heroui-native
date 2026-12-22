import type { ColorValue } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp, RenderViewProps } from '../../primitives';
import type { SurfaceVariant } from '../surface/surface.types';

export interface ListGroupRootProps extends ViewProps {
  /** Surface variant of the group. Defaults to `default`. */
  variant?: SurfaceVariant;
  /** Replaces the group's Surface View with your element; it gets the group's props. */
  render?: RenderProp<RenderViewProps>;
}

export interface ListGroupItemProps extends Omit<ViewProps, 'gestureRecognizers'> {
  onPress?: () => void;
  /** Like Pressable's `disabled`: the item stops responding to presses. */
  disabled?: boolean;
  /** Puts the row's press on your element (e.g. a Button); a function also gets `{ isDisabled }`. */
  render?: RenderProp<PressableProps>;
}

export type ListGroupItemPrefixProps = ViewProps;
export type ListGroupItemContentProps = ViewProps;
export type ListGroupItemTitleProps = TextProps;
export type ListGroupItemDescriptionProps = TextProps;

export interface ListGroupIconProps {
  size?: number;
  color?: ColorValue;
}

export interface ListGroupItemSuffixProps extends ViewProps {
  /** Size and color of the default chevron. Ignored when `children` is set. */
  iconProps?: ListGroupIconProps;
}
