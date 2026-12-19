import {
  getClosestThumbIndex,
  snapToStep,
} from '../primitives/slider/slider.utils';

describe('snapToStep', () => {
  it('snaps to the nearest integer step', () => {
    expect(snapToStep(42.4, 0, 100, 1)).toBe(42);
    expect(snapToStep(42.6, 0, 100, 5)).toBe(45);
  });

  it('clamps the snapped value to the range', () => {
    expect(snapToStep(-3, 0, 10, 1)).toBe(0);
    expect(snapToStep(13, 0, 10, 1)).toBe(10);
  });

  it('returns values free of floating point noise for decimal steps', () => {
    expect(snapToStep(0.3, 0, 1, 0.1)).toBe(0.3);
    expect(snapToStep(0.62, 0, 1, 0.1)).toBe(0.6);
    expect(snapToStep(0.7, 0, 1, 0.1)).toBe(0.7);
    expect(snapToStep(0.57, 0, 1, 0.01)).toBe(0.57);
  });

  it('respects the precision of a decimal minimum value', () => {
    expect(snapToStep(0.36, 0.05, 1, 0.1)).toBe(0.35);
  });

  it('supports steps written in exponent notation', () => {
    expect(snapToStep(0.0000003, 0, 1, 1e-7)).toBe(0.0000003);
  });
});

describe('getClosestThumbIndex', () => {
  it('returns the only thumb of a single slider', () => {
    expect(getClosestThumbIndex([30], 80)).toBe(0);
  });

  it('returns the closest thumb', () => {
    expect(getClosestThumbIndex([20, 60], 30)).toBe(0);
    expect(getClosestThumbIndex([20, 60], 50)).toBe(1);
  });

  it('keeps the first thumb when the target is halfway between two', () => {
    expect(getClosestThumbIndex([20, 40], 30)).toBe(0);
  });

  it('moves the thumb that keeps the values in order when thumbs overlap', () => {
    expect(getClosestThumbIndex([50, 50], 80)).toBe(1);
    expect(getClosestThumbIndex([50, 50], 20)).toBe(0);
    expect(getClosestThumbIndex([50, 50, 50], 80)).toBe(2);
  });
});
