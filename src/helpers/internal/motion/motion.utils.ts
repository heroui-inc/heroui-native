import {
  cubicBezier,
  linear,
  type CSSTransitionTimingFunction,
} from 'react-native-reanimated';
import { LAYOUT_PROPERTIES, VISUAL_PROPERTIES } from './motion.properties';
import type {
  Motion,
  MotionDefaults,
  MotionProperties,
  MotionProperty,
} from './motion.types';
import { springToCurve } from './spring';

/**
 * Reanimated's `withTiming` default curve, `Easing.inOut(Easing.quad)`, as a
 * CSS curve. v1 timings without an easing used it, so defaults keep the feel.
 */
export const EASE_IN_OUT_QUAD = cubicBezier(0.455, 0.03, 0.515, 0.955);

function isSpring(motion: Motion): motion is Motion & { bounce: number } {
  return typeof motion.bounce === 'number';
}

/**
 * Applies an override on top of a base motion.
 * - `bounce` in the override makes a spring, `easing` makes a curve.
 * - Only `duration` / `delay` keep the base's kind: a spring stays a spring
 *   with the new duration, a curve keeps its easing.
 */
export function mergeMotion(
  base: Motion,
  override: Motion | undefined
): Motion {
  if (!override) {
    return base;
  }

  const duration = override.duration ?? base.duration;
  const delay = override.delay ?? base.delay;

  if (typeof override.bounce === 'number') {
    return { duration, bounce: override.bounce, delay };
  }
  if (override.easing !== undefined) {
    return { duration, easing: override.easing, delay };
  }
  return isSpring(base)
    ? { duration, bounce: base.bounce, delay }
    : { duration, easing: base.easing, delay };
}

export interface ChannelTiming {
  property: string;
  duration: number;
  timingFunction: CSSTransitionTimingFunction;
  delay: number;
  /** Stable identity of this timing, for memoization */
  key: string;
}

/**
 * Turns a motion into Reanimated CSS transition values. A spring becomes a
 * `linear(...)` curve over its real settle time.
 */
export function toChannelTiming(
  property: string,
  motion: Motion
): ChannelTiming {
  const delay = motion.delay ?? 0;

  if (isSpring(motion)) {
    const curve = springToCurve({
      duration: motion.duration ?? 300,
      bounce: motion.bounce,
    });
    return {
      property,
      duration: curve.durationMs,
      timingFunction: linear(...curve.points),
      delay,
      key: `${property}:s${motion.duration}:${motion.bounce}:${delay}`,
    };
  }

  const timingFunction = motion.easing ?? EASE_IN_OUT_QUAD;
  return {
    property,
    duration: motion.duration ?? 300,
    timingFunction,
    delay,
    key: `${property}:c${motion.duration}:${String(timingFunction)}:${delay}`,
  };
}

/**
 * Timing of a visual property that is not one of the part's channels, and
 * of a layout property named in `animation`, before the `animation` prop's
 * own fields apply
 */
export const BASE_MOTION: Motion = { duration: 200, easing: 'ease-out' };

/**
 * Resolves the timing of every animated property: default ← the part's
 * top-level motion ← the per-property motion.
 *
 * 1. The part's channels, from their tuned defaults
 * 2. Every other visual property, from {@link BASE_MOTION}
 * 3. Layout properties named in `animation`, from {@link BASE_MOTION}
 *
 * A property set to `false` is left out, so its changes apply instantly.
 * Keys that are not motion properties are ignored.
 */
export function resolveChannelTimings<TChannel extends MotionProperty>(
  defaults: MotionDefaults<TChannel>,
  animation: (Motion & MotionProperties) | undefined
): ChannelTiming[] {
  const timings: ChannelTiming[] = [];
  const topLevel = animation ? pickMotion(animation) : undefined;
  const values = animation as Partial<Record<MotionProperty, unknown>>;

  const push = (property: string, base: Motion, value: unknown) => {
    if (value === false) {
      return;
    }
    const override = typeof value === 'object' ? (value as Motion) : undefined;
    const motion = mergeMotion(mergeMotion(base, topLevel), override);
    timings.push(toChannelTiming(property, motion));
  };

  for (const channel of Object.keys(defaults) as TChannel[]) {
    const base = defaults[channel];
    const value = values?.[channel];
    if (base !== false) {
      push(channel, base, value);
    } else if (typeof value === 'object') {
      // Instant by default: only a timing of its own turns it on
      push(channel, BASE_MOTION, value);
    }
  }

  for (const property of VISUAL_PROPERTIES) {
    if (!(property in defaults)) {
      push(property, BASE_MOTION, values?.[property]);
    }
  }

  if (animation) {
    for (const property of LAYOUT_PROPERTIES) {
      const value = values[property];
      if (value !== undefined && !(property in defaults)) {
        push(property, BASE_MOTION, value);
      }
    }
  }

  return timings;
}

/** The top-level motion fields of an `animation` object, without its keys */
export function pickMotion(animation: Motion): Motion | undefined {
  const { duration, easing, bounce, delay } = animation;
  if (
    duration === undefined &&
    easing === undefined &&
    bounce === undefined &&
    delay === undefined
  ) {
    return undefined;
  }
  return typeof bounce === 'number'
    ? { duration, bounce, delay }
    : { duration, easing, delay };
}

/**
 * Whether a presence key holds a timing (`{ duration, bounce }`) rather than
 * a preset. Presets are classes, builder or `Keyframe` instances and
 * worklet functions; a timing is a plain object literal.
 */
export function isMotion(value: unknown): value is Motion {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** `override` on top of `base`, when either may be missing */
export function layerMotion(
  base: Motion | undefined,
  override: Motion | undefined
): Motion | undefined {
  if (!base) {
    return override;
  }
  return mergeMotion(base, override);
}
