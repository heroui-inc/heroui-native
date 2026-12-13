import { useMemo } from 'react';
import type { ViewStyle } from 'react-native';
import { useCombinedAnimationDisabledState } from '../hooks/use-combined-animation-disabled-state';
import { LAYOUT_PROPERTIES, VISUAL_PROPERTIES } from './motion.properties';
import type {
  MotionDefaults,
  MotionProperty,
  MotionRootAnimation,
} from './motion.types';
import { resolveChannelTimings, type ChannelTiming } from './motion.utils';
import { recordNamedProperties } from './motion.warnings';

/** Every property key `animation` can name */
const MOTION_PROPERTIES: ReadonlySet<string> = new Set([
  ...VISUAL_PROPERTIES,
  ...LAYOUT_PROPERTIES,
]);

// The explicit duration keeps Reanimated from warning about a transition
// with no duration
export const NO_TRANSITION = {
  transitionProperty: 'none',
  transitionDuration: 0,
} as ViewStyle;

function toTransitionStyle(timings: ChannelTiming[]): ViewStyle {
  if (timings.length === 0) {
    return NO_TRANSITION;
  }
  return {
    transitionProperty: timings.map((timing) => timing.property),
    transitionDuration: timings.map((timing) => timing.duration),
    transitionTimingFunction: timings.map((timing) => timing.timingFunction),
    transitionDelay: timings.map((timing) => timing.delay),
  } as ViewStyle;
}

/**
 * Transition style of a part with no `animation` prop. Parts keep their
 * defaults in module constants, so this is built once per part type.
 */
const defaultStyles = new WeakMap<object, ViewStyle>();

function getDefaultTransitionStyle<TChannel extends MotionProperty>(
  defaults: MotionDefaults<TChannel>
): ViewStyle {
  let style = defaultStyles.get(defaults);
  if (!style) {
    style = toTransitionStyle(resolveChannelTimings(defaults, undefined));
    defaultStyles.set(defaults, style);
  }
  return style;
}

/**
 * Builds the Reanimated CSS transition style for one part.
 *
 * It always owns the transition props: when motion is off it returns
 * `transitionProperty: 'none'`, so a `transition-*` class in `className`
 * can never bring motion back.
 *
 * The part's channels get their tuned timing, every other visual property
 * the base timing, and layout properties animate only when `animation`
 * names them (Reanimated matches the arrays by index). Without an
 * `animation` prop the style is shared by every instance of the part; with
 * one it is memoized on the resolved timings, so Reanimated does not
 * reconfigure the transition on renders that don't change them.
 */
export function useMotionTransition<TChannel extends MotionProperty>(options: {
  animation: MotionRootAnimation | undefined;
  defaults: MotionDefaults<TChannel>;
  /** Motion disabled from above: global setting, Reduce Motion or a `'disable-all'` ancestor */
  isAllAnimationsDisabled: boolean;
}): ViewStyle {
  const { animation, defaults, isAllAnimationsDisabled } = options;

  const isOff =
    isAllAnimationsDisabled ||
    animation === false ||
    animation === 'disable-all';

  const custom =
    !isOff && typeof animation === 'object'
      ? resolveChannelTimings(defaults, animation)
      : undefined;

  const key = isOff
    ? 'off'
    : custom
      ? custom.map((timing) => timing.key).join('|')
      : 'default';

  return useMemo(() => {
    if (isOff) {
      return NO_TRANSITION;
    }
    if (!custom) {
      return getDefaultTransitionStyle(defaults);
    }
    const style = toTransitionStyle(custom);
    if (__DEV__ && typeof animation === 'object') {
      // For the part's check that every named property has a value
      recordNamedProperties(
        style,
        animation as Record<string, unknown>,
        MOTION_PROPERTIES
      );
    }
    return style;
    // `key` captures every value of `custom` and `isOff`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, defaults]);
}

/**
 * Whether motion is off for a compound root and everything inside it:
 * the global provider, Reduce Motion, a `'disable-all'` ancestor, or the
 * root's own `animation="disable-all"`.
 */
export function useMotionRootDisabled(animation: unknown): boolean {
  return useCombinedAnimationDisabledState(
    animation === 'disable-all' ? 'disable-all' : undefined
  );
}
