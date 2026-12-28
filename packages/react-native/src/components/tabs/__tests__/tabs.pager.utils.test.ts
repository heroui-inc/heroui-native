import { interpolatePageFrame } from '../tabs.pager.utils';

describe('pager indicator', () => {
  const left = { x: 0, width: 60, height: 32 };
  const right = { x: 64, width: 120, height: 40 };

  it('follows unequal trigger sizes in logical page order, including RTL', () => {
    const frame = { x: 16, width: 75, height: 34 };
    expect(interpolatePageFrame([left, right], 0.25)).toEqual(frame);
    expect(interpolatePageFrame([right, left], 0.75)).toEqual(frame);
  });

  it('clamps native overscroll at both edges', () => {
    expect(interpolatePageFrame([left, right], -0.1)).toEqual(left);
    expect(interpolatePageFrame([left, right], 1.1)).toEqual(right);
  });

  it('uses available measurements until the other trigger is laid out', () => {
    expect(interpolatePageFrame([], 0)).toBeUndefined();
    expect(interpolatePageFrame([left, undefined], 0.5)).toEqual(left);
    expect(interpolatePageFrame([undefined, right], 0.5)).toEqual(right);
  });
});
