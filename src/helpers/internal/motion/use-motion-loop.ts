import { useMemo } from 'react';
import type { ViewStyle } from 'react-native';
import {
  css,
  type CSSAnimationDirection,
  type CSSAnimationKeyframes,
  type CSSKeyframesRule,
} from 'react-native-reanimated';
import type { Motion, MotionLoopAnimation } from './motion.types';
import { mergeMotion, pickMotion, toChannelTiming } from './motion.utils';

/** A part's default loop: the timing of one cycle and its direction */
export interface MotionLoopDefault {
  motion: Motion & { duration: number };
  /** `alternate` runs every other cycle backwards, as a pulse does */
  direction?: CSSAnimationDirection;
}

/**
 * One Reanimated keyframes rule per keyframes object. Reanimated compares a
 * rule by reference on every render, but turns a plain object into JSON to
 * look its rule up, so a list of skeletons would stringify on each render.
 */
const keyframesRules = new WeakMap<CSSAnimationKeyframes, CSSKeyframesRule>();

function toKeyframesRule(keyframes: CSSAnimationKeyframes): CSSKeyframesRule {
  let rule = keyframesRules.get(keyframes);
  if (!rule) {
    rule = css.keyframes(keyframes);
    keyframesRules.set(keyframes, rule);
  }
  return rule;
}

/** Where a loop runs on the clock it shares with the others */
export interface MotionLoopClock {
  /** When the loop starts, in ms */
  startedAt: number;
  /** How far it runs behind the shared clock, in cycles */
  phase: number;
}

/**
 * The delay that puts a loop on the shared clock: negative, so it starts
 * partway through its cycle. Loops with the same duration then agree on
 * where they are, whenever each of them mounted.
 */
export function toClockDelay(
  { startedAt, phase }: MotionLoopClock,
  duration: number,
  delay: number
): number {
  if (duration <= 0) {
    return delay;
  }
  const elapsed = (startedAt - delay - phase * duration) % duration;
  return elapsed < 0 ? -(elapsed + duration) : -elapsed;
}

/**
 * The Reanimated CSS animation style of a loop: the keyframes, repeated
 * forever, timed by `motion`. A spring becomes its `linear(…)` curve over
 * its settle time, as in transitions.
 */
export function toLoopStyle(
  keyframes: CSSAnimationKeyframes,
  motion: Motion,
  direction: CSSAnimationDirection = 'normal',
  clock?: MotionLoopClock
): ViewStyle {
  const timing = toChannelTiming('loop', motion);
  return {
    animationName: toKeyframesRule(keyframes),
    animationDuration: timing.duration,
    animationTimingFunction: timing.timingFunction,
    animationDelay: clock
      ? toClockDelay(clock, timing.duration, timing.delay)
      : timing.delay,
    animationIterationCount: 'infinite',
    animationDirection: direction,
  } as ViewStyle;
}

/**
 * Resolves the loop a part runs (a spinner turning, a caret blinking).
 *
 * - Motion off (`false`, the global setting, Reduce Motion or a
 *   `'disable-all'` ancestor), or no keyframes yet (a size still to be
 *   measured): no loop, so the view rests on its own style.
 * - Otherwise the keyframes, timed by the part's default ← the top-level
 *   timing of `animation`. Other keys of `animation` (a part's `entering`)
 *   are ignored here.
 *
 * Put the style on a view of its own: while the loop runs, its keyframes
 * own the properties they animate, so a class on the same view could not
 * set them (a `scale-*` on a spinning view).
 */
export function useMotionLoop(options: {
  animation: MotionLoopAnimation | (Motion & object) | undefined;
  keyframes: CSSAnimationKeyframes | undefined;
  defaults: MotionLoopDefault;
  isAllAnimationsDisabled: boolean;
  /**
   * Puts the loop on a clock shared by all loops of the same duration, this
   * many cycles behind it. `animation.delay` then shifts the loop on that
   * clock. Without it, the loop starts when it mounts.
   */
  phase?: number;
}): ViewStyle | undefined {
  const { animation, keyframes, defaults, isAllAnimationsDisabled, phase } =
    options;

  const isOff =
    isAllAnimationsDisabled || animation === false || keyframes === undefined;
  const topLevel =
    typeof animation === 'object' ? pickMotion(animation) : undefined;
  const topLevelKey = topLevel ? JSON.stringify(topLevel) : '';

  // Reanimated starts a new run only for new keyframes; a new delay or
  // duration changes the running one, which keeps its start time
  const startedAt = useMemo(
    () => Date.now(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isOff, keyframes]
  );

  return useMemo(
    () =>
      isOff || keyframes === undefined
        ? undefined
        : toLoopStyle(
            keyframes,
            mergeMotion(defaults.motion, topLevel),
            defaults.direction,
            phase === undefined ? undefined : { startedAt, phase }
          ),
    // `topLevelKey` captures `topLevel`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isOff, topLevelKey, keyframes, defaults, phase, startedAt]
  );
}
