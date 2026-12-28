import type { ReactNode, Ref } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp } from '../../primitives';

export interface SwitchRenderProps {
  isSelected: boolean;
  isDisabled: boolean;
}

/** Reanimated-style spring, converted to a native spring (settling time and damping ratio). */
export interface SwitchSpringConfig {
  damping?: number;
  stiffness?: number;
  mass?: number;
}

/**
 * Root animation, like heroui-native's: `false`/`'disabled'` turns off the root's own
 * animations, `'disable-all'` also turns off the thumb's.
 */
export type SwitchRootAnimation =
  | boolean
  | 'disabled'
  | 'disable-all'
  | {
      /** Scale [released, pressed]. @default [1, 0.96] */
      scale?: { value?: [number, number] };
      /** Track color [off, on]. @default theme `default` and `accent` */
      backgroundColor?: { value?: [string, string] };
    };

export type SwitchThumbAnimation =
  | boolean
  | 'disabled'
  | {
      /** Distance from the track's edges and the spring that moves the thumb. @default 2 */
      left?: { value?: number; springConfig?: SwitchSpringConfig };
      /** Thumb color [off, on]. @default white and theme `accent-foreground` */
      backgroundColor?: { value?: [string, string] };
    };

export interface SwitchProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  /** Replaces the default thumb. A function receives the render props. */
  children?: ReactNode | ((props: SwitchRenderProps) => ReactNode);
  /** @default false */
  isSelected?: boolean;
  onSelectedChange?: (isSelected: boolean) => void;
  /** @default false */
  isDisabled?: boolean;
  animation?: SwitchRootAnimation;
  /** When false, the track's color and press scale aren't animated, so you can style them. */
  isAnimatedStyleActive?: boolean;
  onPressIn?: () => void;
  onPressOut?: () => void;
  /** Replaces the track's element; a function also gets `{ isSelected, isDisabled }`. */
  render?: RenderProp<PressableProps>;
}

export interface SwitchThumbProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  children?: ReactNode | ((props: SwitchRenderProps) => ReactNode);
  animation?: SwitchThumbAnimation;
  /** When false, the thumb doesn't move or change color, so you can position it yourself. */
  isAnimatedStyleActive?: boolean;
}

export interface SwitchContentProps extends ViewProps {
  children?: ReactNode;
}

export interface SwitchContextValue {
  isSelected: boolean;
  isDisabled: boolean;
  isAllAnimationsDisabled: boolean;
  /** The track's native view, which the thumb measures to find how far to travel. */
  root: { current: ViewRef | null };
}
