/* global jest */
// Reanimated is not transformed in this Jest setup: its easing helpers are
// stubbed; the conversions under test are plain math.
jest.mock('react-native-reanimated', () => ({
  Easing: {
    linear: 'linear',
    bezier: (...args: number[]) => `bezier(${args.join(',')})`,
  },
  withDelay: jest.fn(),
  withSpring: jest.fn(),
  withTiming: jest.fn(),
}));

import {
  toSpringPhysics,
  toWorkletMotion,
  withLayoutMotion,
  type LayoutAnimationBuilder,
} from '../helpers/internal/motion/motion.worklets';

/** A chainable builder that records every call, like Reanimated's presets */
function createRecorder() {
  const calls: [string, unknown][] = [];
  const builder = {} as LayoutAnimationBuilder<any> & { calls: typeof calls };
  for (const method of [
    'duration',
    'delay',
    'easing',
    'springify',
    'stiffness',
    'damping',
    'mass',
  ] as const) {
    (builder as any)[method] = (value: unknown) => {
      calls.push([method, value]);
      return builder;
    };
  }
  builder.calls = calls;
  return builder;
}

describe('toSpringPhysics', () => {
  it('keeps the natural period of a v1 spring', () => {
    // v1 Accordion layout: stiffness 1600, damping 140, mass 4
    const { stiffness, damping, mass } = toSpringPhysics({
      duration: 314.159,
      bounce: 0.125,
    });
    expect(mass).toBe(1);
    // Same ω (√(k/m) = 20) and the same damping ratio (0.875)
    expect(Math.sqrt(stiffness / mass)).toBeCloseTo(20, 2);
    expect(damping / (2 * Math.sqrt(stiffness * mass))).toBeCloseTo(0.875, 5);
  });

  it('is overdamped for a negative bounce', () => {
    const { stiffness, damping } = toSpringPhysics({
      duration: 222,
      bounce: -0.06,
    });
    expect(damping / (2 * Math.sqrt(stiffness))).toBeGreaterThan(1);
  });
});

describe('toWorkletMotion', () => {
  it('gives a spring physics, never Reanimated’s settle-time duration', () => {
    const motion = toWorkletMotion({ duration: 400, bounce: 0.3, delay: 50 });
    expect(motion.type).toBe('spring');
    expect(motion.delay).toBe(50);
    expect(motion.config).not.toHaveProperty('duration');
    expect(motion.config).toEqual(
      toSpringPhysics({ duration: 400, bounce: 0.3 })
    );
  });

  it('gives a curve its duration and easing', () => {
    const motion = toWorkletMotion({ duration: 200, easing: 'ease-out' });
    expect(motion).toEqual({
      type: 'timing',
      delay: 0,
      config: { duration: 200, easing: 'bezier(0,0,0.58,1)' },
    });
  });
});

describe('withLayoutMotion', () => {
  it('times a preset with a curve', () => {
    const builder = createRecorder();
    withLayoutMotion(builder, { duration: 200, easing: 'ease-in', delay: 30 });
    expect(builder.calls).toEqual([
      ['duration', 200],
      ['easing', 'bezier(0.42,0,1,1)'],
      ['delay', 30],
    ]);
  });

  it('times a preset with spring physics', () => {
    const builder = createRecorder();
    withLayoutMotion(builder, { duration: 314.159, bounce: 0.125 });
    const physics = toSpringPhysics({ duration: 314.159, bounce: 0.125 });
    expect(builder.calls).toEqual([
      ['springify', undefined],
      ['stiffness', physics.stiffness],
      ['damping', physics.damping],
      ['mass', 1],
    ]);
  });
});
