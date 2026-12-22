import type { ViewRef } from 'nitro-ui-renderer';
import type { ReactNode, Ref } from 'react';
import type { ViewProps } from '../../helpers/internal/types';
import type { PressableProps, RenderProp } from '../../primitives';
import type { RippleSlots } from './pressable-feedback.styles';

/** `false` or `'disabled'` turns an animation off. */
type Disableable<T> = T | false | 'disabled';

export type PressableFeedbackScaleAnimation = Disableable<{
  /**
   * Scale while pressed.
   * @default 0.985
   */
  value?: number;
  /**
   * Skips heroui-native's width coefficient (300 / width), so the scale is used as given.
   * @default false
   */
  ignoreScaleCoefficient?: boolean;
}>;

export type PressableFeedbackHighlightAnimation = Disableable<{
  opacity?: {
    /** [unpressed, pressed] @default [0, 0.1] */
    value?: [number, number];
    /** Fade duration in milliseconds. @default 200 */
    duration?: number;
  };
  backgroundColor?: {
    /** @default the theme's `--color-foreground` */
    value?: string;
  };
}>;

export type PressableFeedbackRippleAnimation = Disableable<{
  backgroundColor?: {
    /** @default the theme's `--color-foreground` */
    value?: string;
  };
  progress?: {
    /** Duration of each step (expand, fade) in milliseconds for a 450 pt diagonal. @default 1000 */
    baseDuration?: number;
    /** Shortest step duration in milliseconds. @default 750 */
    minBaseDuration?: number;
    /** Uses `baseDuration` whatever the size. @default false */
    ignoreDurationCoefficient?: boolean;
  };
  opacity?: {
    /** [start, expanded, released] @default [0, 0.1, 0] */
    value?: [number, number, number];
  };
  scale?: {
    /** [start, expanded, released] @default [0, 1, 1] */
    value?: [number, number, number];
  };
}>;

/**
 * Root animation: `false` / `'disabled'` turns the built-in scale off, `'disable-all'` turns off
 * every part's animation too.
 */
export type PressableFeedbackRootAnimation =
  | boolean
  | 'disabled'
  | 'disable-all'
  | { scale?: PressableFeedbackScaleAnimation };

export interface PressableFeedbackProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  /** @default false */
  isDisabled?: boolean;
  children?: ReactNode;
  animation?: PressableFeedbackRootAnimation;
  /**
   * Whether the built-in scale runs. `false` leaves the root's scale to you.
   * @default true
   */
  isAnimatedStyleActive?: boolean;
  /**
   * Replaces the root's element: an element to merge the root's props into (press handlers,
   * `pressScale`, className, ref), or a function that gets the props and `{ isPressed, isDisabled }`.
   * The children stay the root's.
   */
  render?: RenderProp<PressableProps>;
}

export interface PressableFeedbackScaleProps extends ViewProps {
  ref?: Ref<ViewRef>;
  animation?: PressableFeedbackScaleAnimation;
  /** @default true */
  isAnimatedStyleActive?: boolean;
}

export interface PressableFeedbackHighlightProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  animation?: PressableFeedbackHighlightAnimation;
  /**
   * `false` skips the animated color and opacity, so className / style apply as given.
   * @default true
   */
  isAnimatedStyleActive?: boolean;
}

export interface PressableFeedbackRippleProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ViewRef>;
  classNames?: Partial<Record<RippleSlots, string>>;
  animation?: PressableFeedbackRippleAnimation;
  /**
   * `false` skips the ripple animation.
   * @default true
   */
  isAnimatedStyleActive?: boolean;
}
