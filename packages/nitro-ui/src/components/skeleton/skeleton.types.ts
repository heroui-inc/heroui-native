import type { ReactNode, Ref } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import type { ViewProps } from '../../helpers/internal/types';

/**
 * Skeleton animation type - defines the animation style
 */
export type SkeletonAnimation = 'shimmer' | 'pulse' | 'none';

/**
 * An easing function: maps linear progress from 0 to 1 to eased progress.
 * heroui-native takes a Reanimated `EasingFunction`, which has the same shape.
 */
export type SkeletonEasing = (t: number) => number;

/**
 * Like heroui-native's `Animation`: `false` or `'disabled'` turns the animation off, an object
 * customizes it and may set `state` to turn it off while keeping the settings.
 */
export type SkeletonAnimationConfig<TConfig extends Record<string, unknown>> =
  | boolean
  | 'disabled'
  | (TConfig & { state?: 'disabled' | boolean });

/**
 * Shimmer animation configuration
 */
export type SkeletonShimmerAnimation = SkeletonAnimationConfig<{
  /**
   * Animation duration in milliseconds
   * @default 1500
   */
  duration?: number;
  /**
   * Speed multiplier for the animation
   * @default 1
   */
  speed?: number;
  /**
   * Highlight color for the shimmer effect
   */
  highlightColor?: string;
  /**
   * Easing function for the animation
   * @default linear
   */
  easing?: SkeletonEasing;
}>;

/**
 * Pulse animation configuration
 */
export type SkeletonPulseAnimation = SkeletonAnimationConfig<{
  /**
   * Animation duration in milliseconds, one way
   * @default 1000
   */
  duration?: number;
  /**
   * Minimum opacity value
   * @default 0.5
   */
  minOpacity?: number;
  /**
   * Maximum opacity value
   * @default 1
   */
  maxOpacity?: number;
  /**
   * Easing function for the animation
   * @default ease in out
   */
  easing?: SkeletonEasing;
}>;

/**
 * Fade in when the skeleton or its content mounts. heroui-native takes a Reanimated layout
 * animation in `value`; NitroUI has none, so this only sets the fade's duration.
 */
export type SkeletonEnteringAnimation = SkeletonAnimationConfig<{
  /**
   * Fade duration in milliseconds
   * @default 300
   */
  duration?: number;
}>;

/**
 * Animation configuration for the Skeleton root, like heroui-native's `AnimationRoot`:
 * `false` or `'disabled'` turns off the root's animations, `'disable-all'` turns off every
 * animation, an object customizes them.
 *
 * NitroUI keeps no unmounted views, so there is no `exiting` animation.
 */
export type SkeletonRootAnimation =
  | boolean
  | 'disabled'
  | 'disable-all'
  | {
      state?: 'disabled' | 'disable-all' | boolean;
      /** Fade in when the skeleton or its content mounts */
      entering?: SkeletonEnteringAnimation;
      /** Shimmer animation configuration */
      shimmer?: SkeletonShimmerAnimation;
      /** Pulse animation configuration */
      pulse?: SkeletonPulseAnimation;
    };

/**
 * Props for the main Skeleton component
 */
export interface SkeletonProps extends ViewProps {
  ref?: Ref<ViewRef>;
  /**
   * Child components to show when not loading
   */
  children?: ReactNode;

  /**
   * Whether the skeleton is currently loading
   * @default true
   */
  isLoading?: boolean;

  /**
   * Animation variant
   * @default 'shimmer'
   *
   * `none` is a static placeholder: no shimmer, pulse, or default fade in.
   * Pass `animation.entering` to opt back into the fade.
   */
  variant?: SkeletonAnimation;

  /**
   * Animation configuration
   */
  animation?: SkeletonRootAnimation;

  /**
   * When false, the shimmer stays still and the pulse leaves the opacity alone, so you can
   * animate the skeleton yourself.
   * @default true
   */
  isAnimatedStyleActive?: boolean;

  /**
   * Additional CSS classes for styling. Size and shape the placeholder with them,
   * like `h-4 w-32 rounded-md`.
   *
   * @note The pulse variant animates `opacity` on a wrapper view, and the shimmer variant
   * moves an inner gradient, so neither is affected by these classes. Customize both with
   * the `animation` prop.
   */
  className?: string;
}
