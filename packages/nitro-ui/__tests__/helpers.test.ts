import { getContentPosition, getEnterTranslation, getMaxContentHeight } from '../src/components/popover/popover.utils';
import { formatValue, snapToStep } from '../src/components/slider/slider.utils';
import { withAlpha } from '../src/helpers/internal/utils/color';
import { composeRefs, mergeProps } from '../src/primitives/render';

const portrait = { width: 400, height: 800 };
const insets = { top: 50, bottom: 30, left: 10, right: 10 };

describe('getContentPosition', () => {
  const base = {
    placement: 'bottom',
    align: 'center',
    avoidCollisions: true,
    offset: 8,
    alignOffset: 0,
    trigger: { x: 150, y: 300, width: 100, height: 40 },
    content: { width: 200, height: 120 },
    window: portrait,
    insets,
  } as const;

  test.each([
    ['bottom', { left: 100, top: 348 }],
    ['top', { left: 100, top: 172 }],
  ] as const)('places the content on the %s, centered on the trigger', (placement, position) => {
    expect(getContentPosition({ ...base, placement })).toEqual({ ...position, placement });
  });

  test.each([
    ['left', { left: 82, top: 310 }],
    ['right', { left: 258, top: 310 }],
  ] as const)('places the content on the %s', (placement, position) => {
    const content = { width: 60, height: 20 };

    expect(getContentPosition({ ...base, placement, content })).toEqual({ ...position, placement });
  });

  test('aligns to the start and end of the trigger, moved by alignOffset', () => {
    expect(getContentPosition({ ...base, align: 'start' }).left).toBe(150);
    expect(getContentPosition({ ...base, align: 'end' }).left).toBe(50);
    expect(getContentPosition({ ...base, align: 'start', alignOffset: 12 }).left).toBe(162);
  });

  test('keeps the content inside the safe area', () => {
    const atLeftEdge = { ...base.trigger, x: 0, width: 40 };
    const atRightEdge = { ...base.trigger, x: 360, width: 40 };

    expect(getContentPosition({ ...base, trigger: atLeftEdge }).left).toBe(10);
    expect(getContentPosition({ ...base, trigger: atRightEdge }).left).toBe(190);
  });

  test('flips to the opposite side when only that side has room', () => {
    const nearBottom = { ...base.trigger, y: 700 };

    expect(getContentPosition({ ...base, trigger: nearBottom })).toEqual({ left: 100, top: 572, placement: 'top' });
  });

  test('stays on the requested side without collision avoidance', () => {
    const nearBottom = { ...base.trigger, y: 700 };

    expect(getContentPosition({ ...base, trigger: nearBottom, avoidCollisions: false })).toMatchObject({
      top: 748,
      placement: 'bottom',
    });
  });
});

describe('getMaxContentHeight', () => {
  const landscape = {
    placement: 'bottom',
    avoidCollisions: true,
    offset: 8,
    trigger: { x: 300, y: 200, width: 100, height: 40 },
    window: { width: 800, height: 400 },
    insets: { top: 0, bottom: 20, left: 0, right: 0 },
  } as const;

  test('is the roomier side of the trigger, so tall content never covers it', () => {
    expect(getMaxContentHeight(landscape)).toBe(192);
  });

  test('is the requested side without collision avoidance', () => {
    expect(getMaxContentHeight({ ...landscape, avoidCollisions: false })).toBe(132);
  });

  test('is the safe window height beside the trigger', () => {
    expect(getMaxContentHeight({ ...landscape, placement: 'right' })).toBe(380);
  });
});

test('getEnterTranslation starts towards the trigger, up to the maximum', () => {
  expect(getEnterTranslation('top', 8, 12)).toEqual({ x: 0, y: 8 });
  expect(getEnterTranslation('bottom', 20, 12)).toEqual({ x: 0, y: -12 });
  expect(getEnterTranslation('left', 8, 12)).toEqual({ x: 8, y: 0 });
  expect(getEnterTranslation('right', 8, 12)).toEqual({ x: -8, y: 0 });
});

describe('slider values', () => {
  test('snap to the nearest step from the minimum', () => {
    expect(snapToStep(23, 0, 100, 5)).toBe(25);
    expect(snapToStep(6, 1, 10, 3)).toBe(7);
  });

  test('keep the precision of the step', () => {
    expect(snapToStep(0.31, 0, 1, 0.1)).toBe(0.3);
    expect(snapToStep(0.0000014, 0, 1, 1e-6)).toBe(0.000001);
  });

  test('stay within the range', () => {
    expect(snapToStep(140, 0, 100, 5)).toBe(100);
    expect(snapToStep(-3, 0, 100, 5)).toBe(0);
  });

  test('format with Intl options', () => {
    expect(formatValue(30)).toBe('30');
    expect(formatValue(0.3, { style: 'percent' })).toBe('30%');
  });
});

test('withAlpha multiplies the alpha of a color', () => {
  expect(withAlpha('#ff0000', 0.5)).toBe(0xff000080);
  expect(withAlpha('#ff000080', 0.5)).toBe(0xff000040);
  expect(withAlpha('#0485f7', 0)).toBe(0x0485f700);
});

describe('mergeProps', () => {
  test("runs both handlers, the element's first", () => {
    const calls: string[] = [];
    const merged = mergeProps({ onPress: () => calls.push('part') }, { onPress: () => calls.push('element') });

    merged.onPress();

    expect(calls).toEqual(['element', 'part']);
  });

  test('joins classes and combines style and layout', () => {
    const merged = mergeProps(
      { className: 'a', style: { opacity: 1, cornerRadius: 4 }, layout: { width: 10 } },
      { className: 'b', style: { opacity: 0.5 }, layout: { height: 20 } }
    );

    expect(merged).toEqual({
      className: 'a b',
      style: { opacity: 0.5, cornerRadius: 4 },
      layout: { width: 10, height: 20 },
    });
  });

  test("prefers the element's other props, unless they are undefined", () => {
    expect(mergeProps({ size: 'sm', id: 1 }, { size: 'lg', id: undefined })).toEqual({ size: 'lg', id: 1 });
  });
});

test('composeRefs sets every ref', () => {
  const object = { current: null as string | null };
  const callback = vi.fn();

  composeRefs<string>(object, undefined, callback)('view');

  expect(object.current).toBe('view');
  expect(callback).toHaveBeenCalledWith('view');
});
