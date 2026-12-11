/* global jest */
// The solver and the merge rules are pure logic; Reanimated is not transformed
// in this Jest setup, so its easing factories are stubbed.
jest.mock('react-native-reanimated', () => ({
  cubicBezier: (...args: number[]) => ({
    toString: () => `cubic-bezier(${args.join(', ')})`,
  }),
  linear: (...points: number[]) => ({
    points,
    toString: () => `linear(${points.length})`,
  }),
}));

import type {
  AccordionContentAnimation,
  AccordionIndicatorAnimation,
  AccordionRootAnimation,
} from '../components/accordion/accordion.types';
import type {
  AvatarFallbackAnimation,
  AvatarImageAnimation,
} from '../components/avatar/avatar.types';
import type { RadioIndicatorThumbAnimation } from '../components/radio/radio.types';
import { VISUAL_PROPERTIES } from '../helpers/internal/motion/motion.properties';
import type {
  MotionAnimation,
  MotionDefaults,
  MotionLoopAnimation,
  MotionPresenceAnimation,
  MotionRootAnimation,
} from '../helpers/internal/motion/motion.types';
import {
  BASE_MOTION,
  mergeMotion,
  resolveChannelTimings,
  type ChannelTiming,
} from '../helpers/internal/motion/motion.utils';
import { springToCurve } from '../helpers/internal/motion/spring';

describe('springToCurve', () => {
  it('starts at 0 and ends exactly at 1', () => {
    const { points } = springToCurve({ duration: 300, bounce: 0.3 });
    expect(points[0]).toBe(0);
    expect(points[points.length - 1]).toBe(1);
  });

  it('does not overshoot when bounce is 0 or negative', () => {
    for (const bounce of [0, -0.06, -0.42]) {
      const { points } = springToCurve({ duration: 222, bounce });
      expect(Math.max(...points)).toBeLessThanOrEqual(1);
    }
  });

  it('overshoots when bounce is positive', () => {
    const { points } = springToCurve({ duration: 400, bounce: 0.5 });
    expect(Math.max(...points)).toBeGreaterThan(1.05);
  });

  it('runs for the settle time, which outlasts the perceived duration of a bouncy spring', () => {
    const calm = springToCurve({ duration: 300, bounce: 0 });
    const bouncy = springToCurve({ duration: 300, bounce: 0.6 });
    expect(bouncy.durationMs).toBeGreaterThan(calm.durationMs);
    expect(bouncy.durationMs).toBeGreaterThan(300);
  });

  it('returns the cached curve for the same shape', () => {
    expect(springToCurve({ duration: 250, bounce: 0.1 })).toBe(
      springToCurve({ duration: 250, bounce: 0.1 })
    );
  });
});

describe('mergeMotion', () => {
  const spring = { duration: 222, bounce: -0.06 };
  const curve = { duration: 175, easing: 'ease' as const };

  it('keeps a spring a spring when only duration changes', () => {
    expect(mergeMotion(spring, { duration: 400 })).toEqual({
      duration: 400,
      bounce: -0.06,
      delay: undefined,
    });
  });

  it('keeps the easing of a curve when only duration changes', () => {
    expect(mergeMotion(curve, { duration: 300 })).toEqual({
      duration: 300,
      easing: 'ease',
      delay: undefined,
    });
  });

  it('turns a curve into a spring when the override has bounce', () => {
    expect(mergeMotion(curve, { bounce: 0.2 })).toEqual({
      duration: 175,
      bounce: 0.2,
      delay: undefined,
    });
  });

  it('turns a spring into a curve when the override has easing', () => {
    expect(mergeMotion(spring, { easing: 'linear' })).toEqual({
      duration: 222,
      easing: 'linear',
      delay: undefined,
    });
  });
});

describe('resolveChannelTimings', () => {
  type Channel = 'backgroundColor' | 'transform';
  const defaults: MotionDefaults<Channel> = {
    backgroundColor: { duration: 175, easing: 'ease' },
    transform: { duration: 150, easing: 'linear' },
  };
  const find = (timings: ChannelTiming[], property: string) =>
    timings.find((t) => t.property === property);

  it('puts the channels first, on their tuned defaults', () => {
    const timings = resolveChannelTimings(defaults, undefined);
    expect(timings.slice(0, 2).map((t) => [t.property, t.duration])).toEqual([
      ['backgroundColor', 175],
      ['transform', 150],
    ]);
  });

  it('animates every other visual property on the base motion', () => {
    const timings = resolveChannelTimings(defaults, undefined);
    const properties = timings.map((t) => t.property);
    expect(properties).toHaveLength(VISUAL_PROPERTIES.length);
    expect(new Set(properties)).toEqual(new Set(VISUAL_PROPERTIES));
    const borderColor = find(timings, 'borderColor');
    expect(borderColor?.duration).toBe(BASE_MOTION.duration);
    expect(borderColor?.timingFunction).toBe('ease-out');
  });

  it('leaves layout properties out unless they are named', () => {
    const timings = resolveChannelTimings(defaults, undefined);
    expect(find(timings, 'width')).toBeUndefined();
    expect(find(timings, 'borderWidth')).toBeUndefined();
  });

  it('applies the top-level timing to every animated property', () => {
    const timings = resolveChannelTimings(defaults, { duration: 400 });
    expect(new Set(timings.map((t) => t.duration))).toEqual(new Set([400]));
  });

  it('lets a property override win over the top level', () => {
    const timings = resolveChannelTimings(defaults, {
      duration: 400,
      transform: { duration: 100 },
      borderRadius: { duration: 300 },
    });
    expect(find(timings, 'backgroundColor')?.duration).toBe(400);
    expect(find(timings, 'transform')?.duration).toBe(100);
    expect(find(timings, 'borderRadius')?.duration).toBe(300);
  });

  it('leaves out a property set to false, so it changes instantly', () => {
    const timings = resolveChannelTimings(defaults, {
      backgroundColor: false,
      borderColor: false,
    });
    expect(find(timings, 'backgroundColor')).toBeUndefined();
    expect(find(timings, 'borderColor')).toBeUndefined();
    expect(find(timings, 'transform')).toBeDefined();
  });

  it('keeps a channel that defaults to false instant until given a timing', () => {
    const thumb: MotionDefaults<'transform' | 'opacity'> = {
      transform: { duration: 250, easing: 'ease-out' },
      opacity: false,
    };
    expect(find(resolveChannelTimings(thumb, undefined), 'opacity')).toBe(
      undefined
    );
    // The top-level timing does not turn it on
    expect(
      find(resolveChannelTimings(thumb, { duration: 400 }), 'opacity')
    ).toBeUndefined();
    const fade = find(
      resolveChannelTimings(thumb, { duration: 400, opacity: { delay: 50 } }),
      'opacity'
    );
    expect([fade?.duration, fade?.delay]).toEqual([400, 50]);
  });

  it('adds a named layout property, after the visual ones', () => {
    const timings = resolveChannelTimings(defaults, {
      width: true,
      marginTop: { duration: 300 },
    });
    expect(timings.slice(-2).map((t) => [t.property, t.duration])).toEqual([
      ['width', BASE_MOTION.duration],
      ['marginTop', 300],
    ]);
  });

  it('ignores a layout property set to false and keys that are not properties', () => {
    const timings = resolveChannelTimings(defaults, {
      width: false,
      ...({ display: true } as object),
    });
    expect(find(timings, 'width')).toBeUndefined();
    expect(find(timings, 'display')).toBeUndefined();
  });

  it('runs a spring channel over its settle time', () => {
    const timings = resolveChannelTimings(defaults, {
      transform: { duration: 222, bounce: -0.06 },
    });
    expect(find(timings, 'transform')?.duration).toBe(
      springToCurve({ duration: 222, bounce: -0.06 }).durationMs
    );
  });
});

describe('animation types', () => {
  // Compile-time checks: tsc fails if an expected error disappears
  it('accepts only the keys each kind of motion uses', () => {
    const state: MotionAnimation = {
      duration: 300,
      borderColor: { duration: 400 },
      opacity: false,
      width: true,
    };
    // @ts-expect-error a visual property already animates, `true` adds nothing
    const visualTrue: MotionAnimation = { borderColor: true };
    // @ts-expect-error `display` is not a property that transitions
    const discrete: MotionAnimation = { display: { duration: 300 } };
    // @ts-expect-error a layout animation is not a CSS transition
    const presence: MotionPresenceAnimation = { opacity: { duration: 300 } };
    // @ts-expect-error a loop has one timing, no per-property keys
    const loop: MotionLoopAnimation = { transform: { duration: 300 } };
    const root: MotionRootAnimation = 'disable-all';

    expect([state, visualTrue, discrete, presence, loop, root]).toHaveLength(6);
  });

  it('types the migrated parts by their kind', () => {
    const indicator: AccordionIndicatorAnimation = {
      duration: 360,
      bounce: 0.4,
    };
    const content: AccordionContentAnimation = { duration: 300 };
    // @ts-expect-error content fades with a layout animation, not a CSS transition
    const contentOpacity: AccordionContentAnimation = { opacity: false };
    // @ts-expect-error the accordion moves its items, it has no CSS states
    const rootColor: AccordionRootAnimation = { backgroundColor: false };
    const thumb: RadioIndicatorThumbAnimation = {
      transform: { duration: 400 },
    };
    const image: AvatarImageAnimation = { opacity: { duration: 400 } };
    // @ts-expect-error the fallback only appears: no `exiting`
    const fallbackExit: AvatarFallbackAnimation = { exiting: undefined };

    expect([
      indicator,
      content,
      contentOpacity,
      rootColor,
      thumb,
      image,
      fallbackExit,
    ]).toHaveLength(7);
  });
});
