import { useMemo } from 'react';
import type { ViewStyle } from 'react-native';
import type {
  MotionDefaults,
  MotionRootAnimation,
  MotionTransition,
} from './motion.types';

/**
 * Builds the Reanimated CSS transition style for one part.
 *
 * Returns `undefined` when motion is off, so state changes apply instantly
 * (no transition props reach Reanimated at all).
 *
 * The result is memoized on primitive inputs: Reanimated reconfigures the
 * transition whenever these props change, so they must stay referentially
 * stable across renders that do not change them.
 */
export function useMotionTransition(options: {
  animation: MotionRootAnimation | undefined;
  defaults: MotionDefaults;
  /** Motion disabled from above: global setting, Reduce Motion or a `'disable-all'` ancestor */
  isAllAnimationsDisabled: boolean;
  /** Extra local condition that switches motion off (e.g. layout not settled yet) */
  isSuspended?: boolean;
}): ViewStyle | undefined {
  const { animation, defaults, isAllAnimationsDisabled, isSuspended } = options;

  const isOff =
    isAllAnimationsDisabled ||
    isSuspended === true ||
    animation === false ||
    animation === 'disable-all';

  const override: MotionTransition | undefined =
    typeof animation === 'object' ? animation : undefined;

  const duration = override?.duration ?? defaults.duration;
  const easing = override?.easing ?? defaults.easing;
  const delay = override?.delay ?? defaults.delay ?? 0;
  const { properties } = defaults;

  return useMemo(() => {
    if (isOff) {
      return undefined;
    }

    return {
      transitionProperty: properties,
      transitionDuration: duration,
      transitionTimingFunction: easing,
      transitionDelay: delay,
    } as ViewStyle;
  }, [isOff, properties, duration, easing, delay]);
}
