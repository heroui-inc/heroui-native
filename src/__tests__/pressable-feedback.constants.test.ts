jest.mock('react-native-reanimated', () => ({
  cubicBezier: (...args: number[]) => `cubic-bezier(${args.join(', ')})`,
  linear: (...points: number[]) => `linear(${points.length})`,
}));

import {
  getPressScale,
  getRippleDuration,
  PRESS_SCALE,
} from '../components/pressable-feedback/pressable-feedback.constants';

describe('getPressScale', () => {
  it('is the default press scale at 300 px and before the width is known', () => {
    expect(getPressScale(300)).toBeCloseTo(PRESS_SCALE, 10);
    expect(getPressScale(0)).toBeCloseTo(PRESS_SCALE, 10);
  });

  it('shrinks the same number of points at every width', () => {
    for (const width of [40, 150, 300, 600]) {
      const shrink = width * (1 - getPressScale(width));
      expect(shrink).toBeCloseTo(300 * (1 - PRESS_SCALE), 10);
    }
  });
});

describe('getRippleDuration', () => {
  it('is the duration at a 450 px diagonal and before the size is known', () => {
    expect(getRippleDuration(1000, 270, 360)).toBeCloseTo(1000, 6);
    expect(getRippleDuration(1000, 0, 0)).toBe(1000);
  });

  it('follows the diagonal between 750 ms and twice the duration', () => {
    expect(getRippleDuration(1000, 30, 40)).toBe(750);
    expect(getRippleDuration(1000, 2000, 2000)).toBe(2000);
    expect(getRippleDuration(1000, 540, 720)).toBeCloseTo(2000, 6);
  });

  it('never stretches a short ripple up to 750 ms', () => {
    expect(getRippleDuration(400, 30, 40)).toBe(400);
  });
});
