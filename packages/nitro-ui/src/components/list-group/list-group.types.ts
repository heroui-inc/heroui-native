import type { ColorValue } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { SurfaceVariant } from '../surface/surface.types';

export interface ListGroupRootProps extends ViewProps {
  /** Surface variant of the group. Defaults to `default`. */
  variant?: SurfaceVariant;
}

export interface ListGroupItemProps extends Omit<ViewProps, 'gestureRecognizers'> {
  onPress?: () => void;
  /** Like Pressable's `disabled`: the item stops responding to presses. */
  disabled?: boolean;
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
