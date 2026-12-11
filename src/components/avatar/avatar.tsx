import { forwardRef, useMemo } from 'react';
import { Image, type ImageSourcePropType } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useThemeColor } from '../../helpers/external/hooks';
import {
  HeroText,
  ThemeBackground,
  useHasDefaultThemeBackground,
} from '../../helpers/internal/components';
import {
  AnimationSettingsProvider,
  useAnimationSettings,
} from '../../helpers/internal/contexts';
import {
  createMotionComponent,
  useMotionPresence,
  useMotionRootDisabled,
  useMotionTransition,
  type MotionLayer,
  type MotionPresenceDefaults,
  type MotionStyle,
} from '../../helpers/internal/motion';
import type { ViewRef } from '../../helpers/internal/types';
import { childrenToString } from '../../helpers/internal/utils';
import * as AvatarPrimitives from '../../primitives/avatar';
import type { ImageProps } from '../../primitives/avatar/avatar.types';
import {
  AVATAR_DEFAULT_ICON_SIZE,
  AVATAR_DISPLAY_NAME,
  FALLBACK_ENTERING_MOTION,
  IMAGE_MOTION,
} from './avatar.constants';
import { AvatarProvider, useInnerAvatarContext } from './avatar.context';
import { avatarClassNames, avatarStyleSheet } from './avatar.styles';
import type {
  AvatarBackgroundProps,
  AvatarColor,
  AvatarFallbackProps,
  AvatarFallbackRef,
  AvatarImageAnimation,
  AvatarImageProps,
  AvatarImageRef,
  AvatarRootProps,
  AvatarRootRef,
  AvatarSize,
} from './avatar.types';
import type { PersonIconProps } from './person-icon';
import { PersonIcon } from './person-icon';

const AnimatedFallback = Animated.createAnimatedComponent(
  AvatarPrimitives.Fallback
);

/**
 * The image resolves `className` before Reanimated sees the style, so the
 * change of class once it loads (`data-loaded`) runs as a CSS transition.
 */
const MotionImage = createMotionComponent(Image);

/**
 * Hook to access Avatar primitive root context
 * Provides access to avatar status and other root-level state
 */
const useAvatar = AvatarPrimitives.useRootContext;

// --------------------------------------------------

/**
 * Generic absolute-fill background container rendered behind the avatar
 * content (clipped by the root's `overflow: hidden`). With no `children`,
 * the active library theme decides the default content: `glass` renders a
 * `GlassView` blur layer; other themes render nothing. Pass `children` to
 * host arbitrary content (gradients, images) with the container's
 * positioning and clipping applied.
 */
const AvatarBackground = forwardRef<ViewRef, AvatarBackgroundProps>(
  ({ className, ...props }, ref) => {
    const backgroundClassName = avatarClassNames.background({ className });

    return (
      <ThemeBackground
        ref={ref}
        className={backgroundClassName}
        fallbackColor="default"
        {...props}
      />
    );
  }
);

// --------------------------------------------------

const AvatarRoot = forwardRef<AvatarRootRef, AvatarRootProps>((props, ref) => {
  const {
    children,
    size = 'md',
    variant = 'default',
    color = 'accent',
    className,
    style,
    animation,
    background,
    ...restProps
  } = props;

  const hasDefaultThemeBackground = useHasDefaultThemeBackground();

  const rootClassName = avatarClassNames.root({
    variant,
    size,
    color,
    className,
  });

  const isAllAnimationsDisabled = useMotionRootDisabled(animation);

  const contextValue = useMemo(
    () => ({
      size,
      color,
    }),
    [size, color]
  );

  const animationSettingsContextValue = useMemo(
    () => ({
      isAllAnimationsDisabled,
    }),
    [isAllAnimationsDisabled]
  );

  /**
   * Background layer rendered behind the avatar content.
   * - `undefined`: theme-aware default for default-colored surfaces (default
   *   variant, or soft variant with the default color) when the active theme
   *   registers default background content
   * - custom node: replaces the default layer
   * - `null`: removes the layer
   */
  const backgroundElement =
    background !== undefined ? (
      background
    ) : hasDefaultThemeBackground &&
      (variant === 'default' || (variant === 'soft' && color === 'default')) ? (
      <AvatarBackground />
    ) : null;

  return (
    <AnimationSettingsProvider value={animationSettingsContextValue}>
      <AvatarProvider value={contextValue}>
        <AvatarPrimitives.Root
          ref={ref}
          className={rootClassName}
          style={[avatarStyleSheet.borderCurve, style]}
          {...restProps}
        >
          {backgroundElement}
          {children}
        </AvatarPrimitives.Root>
      </AvatarProvider>
    </AnimationSettingsProvider>
  );
});

// --------------------------------------------------

const AvatarImage = forwardRef<AvatarImageRef, AvatarImageProps>(
  (props, ref) => {
    const {
      className,
      style: styleProp,
      source,
      asChild,
      children,
      ...otherProps
    } = props;

    // `animation` exists only without `asChild`
    const { animation, ...restProps } = otherProps as typeof otherProps & {
      animation?: AvatarImageAnimation;
    };

    const { status } = useAvatar();

    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    const transition = useMotionTransition({
      animation,
      defaults: IMAGE_MOTION,
      isAllAnimationsDisabled,
    });

    const motionLayer = useMemo<MotionLayer>(
      () => ({ transition }),
      [transition]
    );

    const imageClassName = avatarClassNames.image({
      className,
    });

    // An image you pass with `asChild` renders as is, as in v1: no
    // `data-loaded` and no fade
    if (asChild) {
      return (
        <AvatarPrimitives.Image
          ref={ref}
          source={source}
          className={imageClassName}
          style={styleProp}
          asChild
          {...(restProps as Omit<ImageProps, 'source' | 'style' | 'asChild'>)}
        >
          {children}
        </AvatarPrimitives.Image>
      );
    }

    return (
      <AvatarPrimitives.Image
        ref={ref}
        source={source as ImageSourcePropType}
        asChild
      >
        <MotionImage
          className={imageClassName}
          style={styleProp as MotionStyle}
          motionLayer={motionLayer}
          data-loaded={status === 'loaded'}
          {...(restProps as Record<string, unknown>)}
        />
      </AvatarPrimitives.Image>
    );
  }
);

// --------------------------------------------------

const DefaultFallbackIcon: React.FC<{
  sizeVariant: AvatarSize;
  colorVariant: AvatarColor;
  iconProps?: PersonIconProps;
}> = ({ sizeVariant, colorVariant, iconProps }) => {
  const [
    themeColorDefaultForeground,
    themeColorAccent,
    themeColorSuccess,
    themeColorWarning,
    themeColorDanger,
  ] = useThemeColor([
    'default-soft-foreground',
    'accent-soft-foreground',
    'success-soft-foreground',
    'warning-soft-foreground',
    'danger-soft-foreground',
  ]);

  const iconSize = iconProps?.size ?? AVATAR_DEFAULT_ICON_SIZE[sizeVariant];

  const defaultIconColorMap: Record<AvatarColor, string> = {
    default: themeColorDefaultForeground,
    accent: themeColorAccent,
    success: themeColorSuccess,
    warning: themeColorWarning,
    danger: themeColorDanger,
  };

  const iconColor = iconProps?.color ?? defaultIconColorMap[colorVariant];

  return <PersonIcon size={iconSize} color={iconColor} />;
};

// --------------------------------------------------

const AvatarFallback = forwardRef<AvatarFallbackRef, AvatarFallbackProps>(
  (props, ref) => {
    const { size, color: contextColor } = useInnerAvatarContext();

    const {
      children,
      color: colorProp,
      className,
      classNames,
      style,
      styles,
      textProps,
      iconProps,
      delayMs,
      animation,
      ...restProps
    } = props;

    const stringifiedChildren = childrenToString(children);

    const color = colorProp ?? contextColor;

    const { container, text } = avatarClassNames.fallback({
      size,
      color,
    });

    const fallbackContainerClassName = container({
      className: [className, classNames?.container],
    });

    const fallbackTextClassName = text({
      className: [classNames?.text, textProps?.className],
    });

    const isAllAnimationsDisabled =
      useAnimationSettings()?.isAllAnimationsDisabled ?? false;

    // `delayMs` delays the default fade; a `delay` in `animation` wins
    const presenceDefaults = useMemo<MotionPresenceDefaults>(
      () => ({
        entering: {
          create: () => FadeIn.createInstance(),
          motion: { ...FALLBACK_ENTERING_MOTION, delay: delayMs ?? 0 },
        },
      }),
      [delayMs]
    );

    const { entering } = useMotionPresence({
      animation,
      defaults: presenceDefaults,
      isAllAnimationsDisabled,
    });

    return (
      <AnimatedFallback
        key={AVATAR_DISPLAY_NAME.FALLBACK}
        ref={ref}
        entering={entering}
        className={fallbackContainerClassName}
        style={[avatarStyleSheet.borderCurve, style, styles?.container]}
        {...restProps}
      >
        {children ? (
          stringifiedChildren ? (
            <HeroText
              className={fallbackTextClassName}
              style={styles?.text}
              maxFontSizeMultiplier={1.4}
              {...textProps}
            >
              {stringifiedChildren}
            </HeroText>
          ) : (
            children
          )
        ) : (
          <DefaultFallbackIcon
            sizeVariant={size}
            colorVariant={color}
            iconProps={iconProps}
          />
        )}
      </AnimatedFallback>
    );
  }
);

// --------------------------------------------------

AvatarRoot.displayName = AVATAR_DISPLAY_NAME.ROOT;
AvatarImage.displayName = AVATAR_DISPLAY_NAME.IMAGE;
AvatarFallback.displayName = AVATAR_DISPLAY_NAME.FALLBACK;
AvatarBackground.displayName = AVATAR_DISPLAY_NAME.BACKGROUND;

/**
 * Compound Avatar component with sub-components
 *
 * @component Avatar - Main container that manages avatar display state.
 * Provides color and size context to child components.
 *
 * @component Avatar.Image - Optional image component that displays the avatar image.
 * Handles loading states and errors automatically. Fades in once loaded:
 * `data-loaded` is a data attribute, so the loaded look is a class.
 *
 * @component Avatar.Fallback - Optional fallback component shown when image fails to load.
 * Supports text initials or custom content with optional delay.
 *
 * @component Avatar.Background - Absolute-fill background container behind the
 * avatar content. With no children, the active library theme decides the
 * default content (e.g. a glass blur layer)
 *
 * Props flow from Avatar to sub-components via context (size, color).
 * Fallback can override color with its own prop.
 *
 * @see Full documentation: https://heroui.com/docs/native/components/avatar
 */
const Avatar = Object.assign(AvatarRoot, {
  /** @optional Displays the avatar image with loading state management */
  Image: AvatarImage,
  /** @optional Shows fallback content when image is unavailable */
  Fallback: AvatarFallback,
  /** Avatar background - absolute-fill container behind the avatar content */
  Background: AvatarBackground,
});

export default Avatar;
export { Avatar, useAvatar };
