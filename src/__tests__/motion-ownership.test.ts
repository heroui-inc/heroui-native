import {
  getWorkletProperties,
  keyframesWithout,
  transitionWithout,
} from '../helpers/internal/motion/motion.ownership';

/** The shape of a `useAnimatedStyle` result, as Reanimated hands it over */
const worklet = (value: Record<string, unknown>) => ({
  viewDescriptors: {},
  initial: { value },
});

describe('getWorkletProperties', () => {
  it('reads the keys of every animated style, nested arrays included', () => {
    const style = [
      { borderWidth: 3 },
      [worklet({ transform: [], opacity: 1 })],
      worklet({ backgroundColor: 'red' }),
    ];
    expect(getWorkletProperties(style)).toEqual([
      'backgroundColor',
      'opacity',
      'transform',
    ]);
  });

  it('ignores plain values: they keep the part motion', () => {
    expect(getWorkletProperties({ transform: [], opacity: 0.5 })).toEqual([]);
    expect(getWorkletProperties(undefined)).toEqual([]);
  });
});

describe('transitionWithout', () => {
  const transition = {
    transitionProperty: ['backgroundColor', 'transform', 'borderRadius'],
    transitionDuration: [200, 350, 250],
    transitionTimingFunction: ['ease', 'linear', 'ease-out'],
    transitionDelay: [0, 10, 0],
  } as never;

  it('drops the owned properties with their index-matched timings', () => {
    expect(transitionWithout(transition, ['transform'])).toEqual({
      transitionProperty: ['backgroundColor', 'borderRadius'],
      transitionDuration: [200, 250],
      transitionTimingFunction: ['ease', 'ease-out'],
      transitionDelay: [0, 0],
    });
  });

  it('turns the transition off when every property is owned', () => {
    expect(
      transitionWithout(transition, [
        'backgroundColor',
        'transform',
        'borderRadius',
      ])
    ).toEqual({ transitionProperty: 'none', transitionDuration: 0 });
  });

  it('returns the same object when nothing is owned', () => {
    expect(transitionWithout(transition, ['opacity'])).toBe(transition);
  });
});

describe('keyframesWithout', () => {
  const spin = {
    animationName: {
      from: { transform: [{ rotate: '0deg' }] },
      to: { transform: [{ rotate: '360deg' }] },
    },
    animationDuration: 1200,
  };

  it('drops an animation that only animates owned properties', () => {
    expect(keyframesWithout(spin, ['transform'])).toBeUndefined();
  });

  it('keeps the rest of a mixed animation', () => {
    const pulse = {
      animationName: {
        from: { opacity: 1, transform: [{ scale: 1 }] },
        to: { opacity: 0.5, transform: [{ scale: 1.1 }] },
      },
    };
    expect(keyframesWithout(pulse, ['transform'])).toEqual({
      animationName: { from: { opacity: 1 }, to: { opacity: 0.5 } },
    });
  });

  it('leaves worklet styles and untouched animations as they are', () => {
    const handle = worklet({ transform: [] });
    expect(keyframesWithout(handle, ['transform'])).toBe(handle);
    expect(keyframesWithout(spin, ['opacity'])).toBe(spin);
  });
});
