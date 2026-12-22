import type { ReactNode, Ref } from 'react';
import type { ColorValue, ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp } from '../../primitives';

export type CheckboxVariant = 'primary' | 'secondary';

export interface CheckboxRenderProps {
  isSelected: boolean;
  isInvalid: boolean;
  isDisabled: boolean;
}

/**
 * Root animation, like heroui-native's: `false`/`'disabled'` turns off the press scale,
 * `'disable-all'` also turns off the indicator's animations.
 */
export type CheckboxRootAnimation =
  | boolean
  | 'disabled'
  | 'disable-all'
  | {
      /** Scale [released, pressed]. @default [1, 0.96] */
      scale?: { value?: [number, number]; timingConfig?: { duration?: number } };
    };

type IndicatorValue = { value?: [number, number]; timingConfig?: { duration?: number } };

export type CheckboxIndicatorAnimation =
  | boolean
  | 'disabled'
  | {
      /** [unselected, selected]. @default [0, 1] over 100 ms */
      opacity?: IndicatorValue;
      /** [unselected, selected]. @default [8, 0] over 50 ms */
      borderRadius?: IndicatorValue;
      /** [unselected, selected]. @default [-4, 0] over 100 ms */
      translateX?: IndicatorValue;
      /** [unselected, selected]. @default [0.8, 1] over 100 ms */
      scale?: IndicatorValue;
    };

export interface CheckboxProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  /** Replaces the default indicator. A function receives the render props. */
  children?: ReactNode | ((props: CheckboxRenderProps) => ReactNode);
  /** @default false */
  isSelected?: boolean;
  onSelectedChange?: (isSelected: boolean) => void;
  /** @default false */
  isDisabled?: boolean;
  /** @default false */
  isInvalid?: boolean;
  /** Defaults to `secondary` on a Surface and `primary` elsewhere. */
  variant?: CheckboxVariant;
  animation?: CheckboxRootAnimation;
  /** When false, the root doesn't scale while pressed. */
  isAnimatedStyleActive?: boolean;
  onPressIn?: () => void;
  onPressOut?: () => void;
  /** Replaces the box's element; a function also gets `{ isSelected, isInvalid, isDisabled }`. */
  render?: RenderProp<PressableProps>;
}

export interface CheckboxIconProps {
  /** @default 18 */
  size?: number;
  /** The bundled check comes in 2.5 (default) and 1.5; widths up to 2 use the thin one. */
  strokeWidth?: number;
  /** @default theme `accent-foreground` */
  color?: ColorValue;
  /** @default 150 */
  enterDuration?: number;
  /** @default 150 */
  exitDuration?: number;
}

export interface CheckboxIndicatorProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  children?: ReactNode | ((props: CheckboxRenderProps) => ReactNode);
  iconProps?: CheckboxIconProps;
  animation?: CheckboxIndicatorAnimation;
  /** When false, the indicator isn't animated, so you can style it yourself. */
  isAnimatedStyleActive?: boolean;
}

export interface CheckboxContextValue extends CheckboxRenderProps {
  isAllAnimationsDisabled: boolean;
}
