import {
  Easing,
  withDelay,
  withSpring,
  withTiming,
  type AnimationCallback,
  type EasingFunction,
  type EasingFunctionFactory,
  type WithSpringConfig,
  type WithTimingConfig,
} from 'react-native-reanimated';
import type { Motion } from './motion.types';

/*
 * The same `Motion` (`{ duration, easing }` or `{ duration, bounce }`) for
 * the engines that are not CSS: worklets (gestures, choreography) and layout
 * animations (presence).
 */

type WorkletEasing = EasingFunction | EasingFunctionFactory;

const KEYWORD_CURVES: Record<string, [number, number, number, number]> = {
  'ease': [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

/** `EASE_IN_OUT_QUAD`, the default curve of a `Motion` without an easing */
const DEFAULT_CURVE: [number, number, number, number] = [
  0.455, 0.03, 0.515, 0.955,
];

function isCubicBezier(
  easing: unknown
): easing is { x1: number; y1: number; x2: number; y2: number } {
  return typeof easing === 'object' && easing !== null && 'x1' in easing;
}

/**
 * A CSS easing as a Reanimated easing function. Keywords and
 * `cubicBezier(…)` map exactly; `linear(…)` and `steps(…)` have no worklet
 * form and fall back to the default curve.
 */
export function toWorkletEasing(easing: Motion['easing']): WorkletEasing {
  if (easing === 'linear') {
    return Easing.linear;
  }
  if (typeof easing === 'string' && KEYWORD_CURVES[easing]) {
    return Easing.bezier(...KEYWORD_CURVES[easing]);
  }
  if (isCubicBezier(easing)) {
    return Easing.bezier(easing.x1, easing.y1, easing.x2, easing.y2);
  }
  if (__DEV__ && easing !== undefined) {
    console.warn(
      `[HeroUI Native] easing ${String(easing)} has no worklet form; ` +
        'this part uses the default curve. Use a keyword or cubicBezier(…).'
    );
  }
  return Easing.bezier(...DEFAULT_CURVE);
}

/**
 * A spring's `bounce` as Reanimated's `dampingRatio` (SwiftUI convention):
 * `0` is critically damped, `0.3` bouncy, below `0` overdamped.
 */
export function bounceToDampingRatio(bounce: number): number {
  return bounce >= 0 ? 1 - bounce : 1 / (1 + bounce);
}

/**
 * A spring `Motion` as Reanimated physics: `duration` is our natural
 * period (`2π / ω`, with mass 1), `bounce` the damping ratio. Reanimated's
 * own `duration` option means a settle time instead, so it is not used.
 */
export function toSpringPhysics(motion: { duration?: number; bounce: number }) {
  const period = (motion.duration ?? 300) / 1000;
  const omega = (2 * Math.PI) / period;
  const stiffness = omega * omega;
  const damping = 2 * bounceToDampingRatio(motion.bounce) * omega;
  return { stiffness, damping, mass: 1 };
}

/** A `Motion` resolved for `withSpring` / `withTiming`; plain data, safe to capture in a worklet */
export type WorkletMotion =
  | { type: 'spring'; delay: number; config: WithSpringConfig }
  | { type: 'timing'; delay: number; config: WithTimingConfig };

export function toWorkletMotion(motion: Motion): WorkletMotion {
  const duration = motion.duration ?? 300;
  const delay = motion.delay ?? 0;
  if (typeof motion.bounce === 'number') {
    return {
      type: 'spring',
      delay,
      config: toSpringPhysics({ duration, bounce: motion.bounce }),
    };
  }
  return {
    type: 'timing',
    delay,
    config: { duration, easing: toWorkletEasing(motion.easing) },
  };
}

/**
 * Animates a shared value to `toValue` with a resolved motion. Pass the
 * gesture's velocity so a release spring continues the finger's movement.
 */
export function animateTo(
  motion: WorkletMotion,
  toValue: number,
  velocity = 0,
  callback?: AnimationCallback
) {
  'worklet';
  const animation =
    motion.type === 'spring'
      ? withSpring(toValue, { ...motion.config, velocity }, callback)
      : withTiming(toValue, motion.config, callback);
  return motion.delay > 0 ? withDelay(motion.delay, animation) : animation;
}

/** The builder methods of Reanimated's entering / exiting presets */
export interface LayoutAnimationBuilder<T> {
  duration(durationMs: number): T;
  delay(delayMs: number): T;
  easing(easing: WorkletEasing): T;
  springify(duration?: number): T;
  stiffness(value: number): T;
  damping(value: number): T;
  mass(value: number): T;
}

/**
 * Times a layout animation preset (`ZoomIn`, `FadeOut`, `LinearTransition`…)
 * with a `Motion`. Builders change in place: pass a fresh instance
 * (`FadeIn.createInstance()`), never a shared one.
 */
export function withLayoutMotion<T extends LayoutAnimationBuilder<T>>(
  builder: T,
  motion: Motion
): T {
  const duration = motion.duration ?? 300;
  let timed: T;
  if (typeof motion.bounce === 'number') {
    const physics = toSpringPhysics({ duration, bounce: motion.bounce });
    timed = builder
      .springify()
      .stiffness(physics.stiffness)
      .damping(physics.damping)
      .mass(physics.mass);
  } else {
    timed = builder.duration(duration).easing(toWorkletEasing(motion.easing));
  }
  return motion.delay ? timed.delay(motion.delay) : timed;
}

/** Opacity and scale at one end of a {@link scaleFadeLayoutAnimation} */
export interface ScaleFadeState {
  opacity: number;
  scale: number;
}

/**
 * A layout animation (entering or exiting) between two opacity and scale
 * states, timed by a `Motion`: a curve or a spring, which a `Keyframe`
 * cannot run.
 */
export function scaleFadeLayoutAnimation(
  from: ScaleFadeState,
  to: ScaleFadeState,
  motion: Motion
) {
  const resolved = toWorkletMotion(motion);
  return () => {
    'worklet';
    return {
      initialValues: {
        opacity: from.opacity,
        transform: [{ scale: from.scale }],
      },
      animations: {
        opacity: animateTo(resolved, to.opacity),
        transform: [{ scale: animateTo(resolved, to.scale) }],
      },
    };
  };
}
