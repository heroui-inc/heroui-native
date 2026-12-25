import { cn } from '../../helpers/external/utils/cn';
import { layerMotion, pickMotion } from '../../helpers/internal/motion';
import { createContext } from '../../helpers/internal/utils';
import type { SkeletonRootAnimation, SkeletonSettings } from './skeleton.types';

/**
 * Settings of the nearest SkeletonGroup, `undefined` outside of one. It
 * lives here because every Skeleton reads it.
 */
export const [SkeletonGroupProvider, useSkeletonGroup] = createContext<
  SkeletonSettings | undefined
>({
  name: 'SkeletonGroupContext',
  strict: false,
});

/** `own` on top of `base`: two timings merge, anything else replaces */
function mergeAnimation(
  base: SkeletonRootAnimation | undefined,
  own: SkeletonRootAnimation | undefined
): SkeletonRootAnimation | undefined {
  if (own === undefined) {
    return base;
  }
  if (typeof own !== 'object' || typeof base !== 'object') {
    return own;
  }
  return {
    ...layerMotion(pickMotion(base), pickMotion(own)),
    entering: own.entering ?? base.entering,
    exiting: own.exiting ?? base.exiting,
  };
}

/** A skeleton's (or an inner group's) settings on top of its group's */
export function mergeSettings(
  base: SkeletonSettings | undefined,
  own: SkeletonSettings
): SkeletonSettings {
  if (!base) {
    return own;
  }
  return {
    isLoading: own.isLoading ?? base.isLoading,
    variant: own.variant ?? base.variant,
    animation: mergeAnimation(base.animation, own.animation),
    // The color wins over the class, but not over a class set closer
    highlightColor:
      own.highlightColor ??
      (own.classNames?.highlight ? undefined : base.highlightColor),
    classNames: {
      highlight: cn(base.classNames?.highlight, own.classNames?.highlight),
      content: cn(base.classNames?.content, own.classNames?.content),
    },
  };
}
