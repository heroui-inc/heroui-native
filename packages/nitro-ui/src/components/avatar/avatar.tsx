import { Children, createContext, isValidElement, useContext, type ReactNode } from 'react';
import { Image, View } from 'nitro-ui-renderer';
import { useCSSVariable } from 'uniwind';
import person from '../../assets/person.svg';
import { HeroText } from '../../helpers/internal/components';
import { Render } from '../../primitives';
import { AVATAR_DEFAULT_ICON_SIZE, AVATAR_DISPLAY_NAME } from './avatar.constants';
import { avatarClassNames } from './avatar.styles';
import type {
  AvatarBackgroundProps,
  AvatarColor,
  AvatarContextValue,
  AvatarFallbackProps,
  AvatarImageProps,
  AvatarRootProps,
} from './avatar.types';

const AvatarContext = createContext<AvatarContextValue>({ size: 'md', color: 'accent' });

export const useAvatar = () => useContext(AvatarContext);

// --------------------------------------------------

function AvatarBackground({ className, ...rest }: AvatarBackgroundProps) {
  return <View className={avatarClassNames.background({ className })} {...rest} />;
}

// --------------------------------------------------

/**
 * heroui-native shows the fallback only when the image isn't loaded. NitroUI's Image has no
 * load events, so the fallback is an absolute layer drawn first and a loaded image covers it;
 * a missing or failed image leaves the fallback visible. The image stays in the layout, like
 * heroui-native's, so a padded root (a gradient ring) still frames it. Children keep their
 * order otherwise.
 */
function fallbacksFirst(children: ReactNode): ReactNode[] {
  const all = Children.toArray(children);
  const isFallback = (child: ReactNode) => isValidElement(child) && child.type === AvatarFallback;
  return [...all.filter(isFallback), ...all.filter((child) => !isFallback(child))];
}

function AvatarRoot({
  size = 'md',
  variant = 'default',
  color = 'accent',
  background,
  render,
  className,
  style,
  children,
  ...rest
}: AvatarRootProps) {
  return (
    <AvatarContext.Provider value={{ size, color }}>
      <Render.View
        render={render}
        className={avatarClassNames.root({ variant, size, color, className })}
        style={{ cornerCurve: 'continuous', ...style }}
        {...rest}
      >
        {background}
        {fallbacksFirst(children)}
      </Render.View>
    </AvatarContext.Provider>
  );
}

// --------------------------------------------------

function AvatarImage({ render, className, resizeMode = 'cover', ...rest }: AvatarImageProps) {
  return (
    <Render.Image render={render} className={avatarClassNames.image({ className })} resizeMode={resizeMode} {...rest} />
  );
}

// --------------------------------------------------

const ICON_COLOR_VARIABLES: Record<AvatarColor, string> = {
  default: '--color-default-soft-foreground',
  accent: '--color-accent-soft-foreground',
  success: '--color-success-soft-foreground',
  warning: '--color-warning-soft-foreground',
  danger: '--color-danger-soft-foreground',
};

function DefaultFallbackIcon({ color, iconProps }: { color: AvatarColor; iconProps: AvatarFallbackProps['iconProps'] }) {
  const { size } = useAvatar();
  const themeColor = useCSSVariable(ICON_COLOR_VARIABLES[color]);
  const iconSize = iconProps?.size ?? AVATAR_DEFAULT_ICON_SIZE[size];
  const tintColor = iconProps?.color ?? (typeof themeColor === 'string' ? themeColor : undefined);
  return <Image image={person} resizeMode="contain" layout={{ width: iconSize, height: iconSize }} style={{ tintColor }} />;
}

function AvatarFallback({
  color: colorProp,
  textProps,
  iconProps,
  classNames,
  render,
  className,
  style,
  children,
  ...rest
}: AvatarFallbackProps) {
  const { size, color: contextColor } = useAvatar();
  const color = colorProp ?? contextColor;
  const { container, text } = avatarClassNames.fallback({ size, color });
  const isText = typeof children === 'string' || typeof children === 'number';
  return (
    <Render.View
      render={render}
      // Absolute so a loaded image, drawn after it, covers it (see fallbacksFirst).
      className={container({ className: ['absolute inset-0', className, classNames?.container] })}
      style={{ cornerCurve: 'continuous', ...style }}
      {...rest}
    >
      {children === undefined || children === null ? (
        <DefaultFallbackIcon color={color} iconProps={iconProps} />
      ) : isText ? (
        <HeroText className={text({ className: [classNames?.text, textProps?.className] })} {...textProps}>
          {String(children)}
        </HeroText>
      ) : (
        children
      )}
    </Render.View>
  );
}

// --------------------------------------------------

AvatarRoot.displayName = AVATAR_DISPLAY_NAME.ROOT;
AvatarImage.displayName = AVATAR_DISPLAY_NAME.IMAGE;
AvatarFallback.displayName = AVATAR_DISPLAY_NAME.FALLBACK;
AvatarBackground.displayName = AVATAR_DISPLAY_NAME.BACKGROUND;

const Avatar = Object.assign(AvatarRoot, {
  /** Displays the avatar image; it covers the fallback once loaded */
  Image: AvatarImage,
  /** Shows initials, custom content or a person icon when there's no image */
  Fallback: AvatarFallback,
  /** Absolute-fill background container behind the avatar content */
  Background: AvatarBackground,
});

export default Avatar;
