import type {
  ImageProps,
  TextProps,
  TextStyle,
  ViewProps,
  ViewStyle,
} from 'react-native';
import type { AnimatedProps } from 'react-native-reanimated';
import type {
  Motion,
  MotionAnimation,
  MotionDisableAllAnimation,
  MotionPresence,
} from '../../helpers/internal/motion';
import type {
  ElementSlots,
  ImageRenderProps,
  RenderProp,
} from '../../helpers/internal/types';
import type {
  FallbackProps as PrimitiveFallbackProps,
  FallbackRef as PrimitiveFallbackRef,
  ImageRef as PrimitiveImageRef,
  RootProps as PrimitiveRootProps,
  RootRef as PrimitiveRootRef,
} from '../../primitives/avatar';
import type { AvatarFallbackSlots } from './avatar.styles';
import type { PersonIconProps } from './person-icon';

/**
 * Props of the Avatar.Fallback default person icon
 */
export interface AvatarFallbackIconProps extends PersonIconProps {
  /**
   * Color of the icon; wins over `colorClassName`
   */
  color?: string;
  /**
   * Classes for the icon's color: an `accent-*` class becomes its color
   * (`accent-muted`)
   * @default the color's soft foreground: 'accent-accent-soft-foreground',
   * 'accent-default-soft-foreground', 'accent-success-soft-foreground'…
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
 * Available sizes for the Avatar component
 */
export type AvatarSize = 'sm' | 'md' | 'lg';

/**
 * Available variants for the Avatar component
 */
export type AvatarVariant = 'default' | 'soft';

/**
 * Available color variants for the Avatar component
 */
export type AvatarColor =
  | 'accent'
  | 'default'
  | 'success'
  | 'warning'
  | 'danger';

/**
 * Props for the Avatar root component
 * Extends primitive root props with styled variants
 */
export interface AvatarRootProps extends PrimitiveRootProps {
  /**
   * Size of the avatar
   * @default 'md'
   */
  size?: AvatarSize;
  /**
   * Visual variant of the avatar
   * @default 'default'
   */
  variant?: AvatarVariant;
  /**
   * Color variant of the avatar
   * @default 'accent'
   */
  color?: AvatarColor;

  /**
   * Additional CSS classes
   */
  className?: string;

  /**
   * Animation configuration for avatar
   * - `"disable-all"`: Disable all animations including children
   * - `undefined`: Use default animations
   */
  animation?: MotionDisableAllAnimation;

  /**
   * Background layer rendered behind the avatar content.
   * - `undefined` (default): renders `Avatar.Background` for the
   *   combinations whose background uses the default color (default
   *   variant, or soft variant with `color="default"`) when the active
   *   library theme registers default background content (e.g. `glass`);
   *   otherwise no layer
   * - custom node: replaces the default layer entirely (wrap content in
   *   `Avatar.Background` to keep the absolute-fill and clipping)
   * - `null`: removes the background layer
   */
  background?: React.ReactNode;
}

/**
 * Props for the Avatar.Background sub-component.
 * Generic absolute-fill container behind the avatar content. When no
 * `children` are given, the active library theme decides the default
 * content (e.g. a frosted-glass blur layer when the theme is `glass`).
 */
export type AvatarBackgroundProps = ViewProps & {
  /** Additional CSS classes */
  className?: string;
};

/**
 * What the image animates with tuned timing: its fade in once loaded.
 * Every other visual property animates on the base timing.
 */
export type AvatarImageChannel = 'opacity';

/**
 * Motion of the image.
 * - `undefined`: default motion: it fades in once loaded
 * - `false`: it appears at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for every animated property, plus per-property timings
 *
 * @default { opacity: { duration: 200, easing: 'ease-in' } }
 *
 * @example
 * <Avatar.Image animation={{ duration: 400 }} />
 */
export type AvatarImageAnimation = MotionAnimation<{
  /** Avatar.Image: the fade-in once the image has loaded */
  opacity?: Motion | false;
}>;

/**
 * Props for the Avatar image component
 * Extends primitive image props with styling
 *
 * An interface, not an alias of an intersection: generated declarations
 * refer to it by name. An alias is written out property by property, down
 * to React Native's own prop types, which are not exported.
 */
export interface AvatarImageProps extends AnimatedProps<ImageProps> {
  /**
   * Classes for the image. Its state is a data attribute: `data-loaded`
   * turns true once the image has loaded, and the change animates.
   *
   * @example
   * <Avatar.Image className="scale-90 data-[loaded=true]:scale-100" />
   */
  className?: string;
  /** How the image appears once loaded. See {@link AvatarImageAnimation}. */
  animation?: AvatarImageAnimation;
  /**
   * Replaces the Image with your own (expo-image…): an element the image's
   * props are merged into, or a function that gets the props and the state
   * (`isLoaded`). It keeps `data-loaded` and the fade.
   *
   * @example
   * <Avatar.Image source={{ uri }} render={<ExpoImage contentFit="cover" />} />
   */
  render?: RenderProp<ImageRenderProps>;
}

/**
 * Motion of the fallback as it appears.
 * - `undefined`: default motion: a 200 ms fade in, after `delayMs`
 * - `false`: it appears at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the default fade, or your own `entering` preset
 *   (`ZoomIn`…), which keeps its own timing
 *
 * @example
 * <Avatar.Fallback animation={{ duration: 400 }} />
 * <Avatar.Fallback animation={{ entering: ZoomIn.duration(300) }} />
 */
export type AvatarFallbackAnimation =
  | false
  | (Motion & Pick<MotionPresence, 'entering'>);

/**
 * Props for the Avatar fallback component
 * Extends primitive fallback props with styled variants
 */
export interface AvatarFallbackProps
  extends Omit<AnimatedProps<PrimitiveFallbackProps>, 'entering'> {
  /**
   * Delay in milliseconds before the default fade in starts. A `delay` in
   * `animation` wins over it.
   * @default 0
   */
  delayMs?: number;

  /**
   * Color variant of the fallback
   * Inherits from parent if not specified
   */
  color?: AvatarColor;

  /**
   * Additional CSS classes
   */
  className?: string;

  /**
   * Additional CSS classes for different parts of the fallback
   */
  classNames?: ElementSlots<AvatarFallbackSlots>;

  /**
   * Styles for different parts of the avatar fallback
   */
  styles?: {
    container?: ViewStyle;
    text?: TextStyle;
  };

  /**
   * Props to pass to the Text component when children is a string
   */
  textProps?: TextProps;

  /**
   * Props to pass to the default icon when no children are provided
   */
  iconProps?: AvatarFallbackIconProps;

  /** How the fallback appears. See {@link AvatarFallbackAnimation}. */
  animation?: AvatarFallbackAnimation;
}

/**
 * Context value shared between Avatar components
 */
export interface AvatarContextValue {
  /**
   * Current size of the avatar
   */
  size: AvatarSize;

  /**
   * Current color variant of the avatar
   */
  color: AvatarColor;
}

/** Reference type for the Avatar root component */
export type AvatarRootRef = PrimitiveRootRef;

/** Reference type for the Avatar image component */
export type AvatarImageRef = PrimitiveImageRef;

/** Reference type for the Avatar fallback component */
export type AvatarFallbackRef = PrimitiveFallbackRef;
