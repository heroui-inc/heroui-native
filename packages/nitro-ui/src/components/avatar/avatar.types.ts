import type { ReactNode } from 'react';
import type { ColorValue, ImageProps } from 'nitro-ui-renderer';
import type { TextProps, ViewProps } from '../../helpers/internal/types';
import type { RenderImageProps, RenderProp, RenderViewProps } from '../../primitives';

export type AvatarSize = 'sm' | 'md' | 'lg';
export type AvatarVariant = 'default' | 'soft';
export type AvatarColor = 'default' | 'accent' | 'success' | 'warning' | 'danger';

export interface AvatarRootProps extends ViewProps {
  size?: AvatarSize;
  variant?: AvatarVariant;
  color?: AvatarColor;
  /** Custom content rendered behind the avatar (gradients, images). */
  background?: ReactNode;
  /** Replaces the root View with your element; it gets the root's props. */
  render?: RenderProp<RenderViewProps>;
}

/**
 * NitroUI takes an `image` (a bundled image import or an `ImageLoader`) instead of RN's `source`.
 * The view decodes it at its own pixel size, so a remote original isn't kept at full size.
 */
export type AvatarImageProps = Omit<ImageProps, 'resizeMode'> & {
  className?: string;
  resizeMode?: ImageProps['resizeMode'];
  /** Replaces the Image with your element; it gets the image's props. */
  render?: RenderProp<RenderImageProps>;
};

export interface AvatarIconProps {
  size?: number;
  color?: ColorValue;
}

export interface AvatarFallbackProps extends ViewProps {
  /** Overrides the root's color. */
  color?: AvatarColor;
  /** Props for the text when `children` is a string (initials). */
  textProps?: Omit<TextProps, 'children'>;
  /** Size and color of the default person icon, when there are no children. */
  iconProps?: AvatarIconProps;
  classNames?: { container?: string; text?: string };
  /** Replaces the fallback View with your element; it gets the fallback's props. */
  render?: RenderProp<RenderViewProps>;
}

export type AvatarBackgroundProps = ViewProps;

export interface AvatarContextValue {
  size: AvatarSize;
  color: AvatarColor;
}
