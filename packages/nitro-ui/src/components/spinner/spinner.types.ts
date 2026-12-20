import type { ReactNode, Ref } from 'react';
import type { ColorValue, ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';

/**
 * Spinner size variants
 */
export type SpinnerSize = 'sm' | 'md' | 'lg';

/**
 * Spinner theme colors. Any other string is used as the color itself.
 */
export type SpinnerColor = 'default' | 'success' | 'warning' | 'danger';

/**
 * Root animation, like heroui-native's: `false` or `'disabled'` turns off the root's fade in,
 * `'disable-all'` turns off every Spinner animation, including the indicator's rotation.
 * heroui-native's custom `entering`/`exiting` layout animations have no NitroUI equivalent.
 */
export type SpinnerRootAnimation = boolean | 'disabled' | 'disable-all';

export interface SpinnerProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** Replaces the default indicator, usually with a `Spinner.Indicator`. */
  children?: ReactNode;
  /** @default 'md' */
  size?: SpinnerSize;
  /** A theme color, or any color string. @default 'default' */
  color?: SpinnerColor | (string & {});
  /** Shows the indicator when true. @default true */
  isLoading?: boolean;
  animation?: SpinnerRootAnimation;
}

export interface SpinnerIconProps {
  width?: number;
  height?: number;
  color?: ColorValue;
}

/**
 * Indicator animation. heroui-native also accepts a rotation `easing`; the native loop always
 * turns at a constant speed, which is heroui-native's default (linear) easing.
 */
export type SpinnerIndicatorAnimation =
  | boolean
  | 'disabled'
  | {
      rotation?: {
        /** Turns per second relative to one turn a second. @default 1.1 */
        speed?: number;
      };
    };

export interface SpinnerIndicatorProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /** Replaces the default icon. It rotates like the icon. */
  children?: ReactNode;
  /** Size and color of the default icon. */
  iconProps?: SpinnerIconProps;
  animation?: SpinnerIndicatorAnimation;
  /**
   * When false, the indicator doesn't rotate, so you can animate it yourself.
   * @default true
   */
  isAnimatedStyleActive?: boolean;
}

export interface SpinnerContextValue {
  size: SpinnerSize;
  color: SpinnerColor | (string & {});
  isLoading: boolean;
  isAllAnimationsDisabled: boolean;
}
