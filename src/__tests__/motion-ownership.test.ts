import {
  getWorkletProperties,
  hasPseudoStyle,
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

describe('hasPseudoStyle', () => {
  const pseudo = { opacity: { 'default': 1, ':active': 0.5 } };

  it('finds values per pseudo-selector, nested arrays included', () => {
    expect(hasPseudoStyle(pseudo)).toBe(true);
    expect(hasPseudoStyle([undefined, [{ borderWidth: 1 }, pseudo]])).toBe(
      true
    );
  });

  it('ignores plain values, object values and animated styles', () => {
    expect(hasPseudoStyle(undefined)).toBe(false);
    expect(hasPseudoStyle({ opacity: 1, transform: [{ scale: 1 }] })).toBe(
      false
    );
    expect(hasPseudoStyle({ shadowOffset: { width: 0, height: 1 } })).toBe(
      false
    );
    expect(hasPseudoStyle(worklet(pseudo))).toBe(false);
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

describe('useAppOwnedWorkletProperties', () => {
  const { renderHook } = require('@testing-library/react-native');
  const {
    useAppOwnedWorkletProperties,
  } = require('../helpers/internal/motion/motion.ownership');

  it('returns the part properties the app animates, and warns once', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const style = [
      { opacity: 0.5 },
      worklet({ opacity: 1, backgroundColor: 'red' }),
    ];

    const { result, rerender } = await renderHook(() =>
      useAppOwnedWorkletProperties(style, ['opacity', 'transform'], 'Part')
    );
    await rerender({});

    expect(result.current).toEqual(['opacity']);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('leaves plain values to the part', async () => {
    const { result } = await renderHook(() =>
      useAppOwnedWorkletProperties({ opacity: 0.5 }, ['opacity'], 'Plain')
    );

    expect(result.current).toEqual([]);
  });
});
