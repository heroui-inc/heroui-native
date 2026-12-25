import {
  createHighlightStyle,
  getLineAlignment,
  getSweepPhase,
  pickLineStyle,
} from '../components/skeleton/skeleton.utils';
import { BACKGROUND_IMAGE_STYLE_KEY } from '../helpers/internal/utils';

const readStops = (color: string) => {
  const style = createHighlightStyle(color) as Record<string, any>;
  const [gradient] = style[BACKGROUND_IMAGE_STYLE_KEY];

  return (gradient.colorStops as { color: string; positions: string[] }[]).map(
    (stop) => {
      const [r, g, b, a] = stop.color.match(/[\d.]+/g)!.map(Number);
      return { rgb: [r, g, b], a: a!, at: parseFloat(stop.positions[0]!) };
    }
  );
};

describe('createHighlightStyle', () => {
  it.each([
    ['rgba(59, 130, 246, 0.3)', [59, 130, 246], 0.3],
    ['#ffffff80', [255, 255, 255], 0.5],
    ['#22c55e', [34, 197, 94], 1],
  ])('keeps the color of %s from edge to edge', (color, rgb, alpha) => {
    const stops = readStops(color);

    // One color throughout: only the alpha changes, so no fringe
    stops.forEach((stop) => expect(stop.rgb).toEqual(rgb));

    expect(stops[0]).toMatchObject({ a: 0, at: 0 });
    expect(stops.at(-1)).toMatchObject({ a: 0, at: 100 });
    expect(Math.max(...stops.map((stop) => stop.a))).toBeCloseTo(alpha, 2);
    expect(stops.find((stop) => stop.at === 50)?.a).toBeCloseTo(alpha, 2);
  });

  it('rises once to the center and falls once, starting gently', () => {
    const stops = readStops('#ffffff');
    const rise = stops.filter((stop) => stop.at <= 50);
    const fall = stops.filter((stop) => stop.at >= 50);

    rise.slice(1).forEach((stop, i) => {
      expect(stop.a).toBeGreaterThanOrEqual(rise[i]!.a);
    });
    fall.slice(1).forEach((stop, i) => {
      expect(stop.a).toBeLessThanOrEqual(fall[i]!.a);
    });

    // Eased: below a straight line near the edge, above it near the center
    const near = (at: number) =>
      rise.reduce((a, b) =>
        Math.abs(b.at - at) < Math.abs(a.at - at) ? b : a
      );
    expect(near(10).a).toBeLessThan(near(10).at / 50);
    expect(near(40).a).toBeGreaterThan(near(40).at / 50);
  });
});

describe('getSweepPhase', () => {
  it('grows with the distance from the edge the highlight starts at', () => {
    expect(getSweepPhase({ x: 0, width: 50 }, 400, false)).toBe(0);
    expect(getSweepPhase({ x: 300, width: 50 }, 400, false)).toBe(0.5);
    // In RTL it starts at the right edge
    expect(getSweepPhase({ x: 350, width: 50 }, 400, true)).toBe(0);
    expect(getSweepPhase({ x: 50, width: 50 }, 400, true)).toBe(0.5);
  });
});

describe('Skeleton.Text lines', () => {
  it('take only what decides their height from the text', () => {
    expect(
      pickLineStyle({ fontSize: 16, lineHeight: 24, marginTop: 8, flex: 1 })
    ).toEqual({ fontSize: 16, lineHeight: 24 });
    expect(pickLineStyle(undefined)).toEqual({});
  });

  it('sit where the text is aligned', () => {
    expect(getLineAlignment({ textAlign: 'center' }).alignItems).toBe('center');
    expect(getLineAlignment({ textAlign: 'right' }).alignItems).toBe(
      'flex-end'
    );
    expect(getLineAlignment(undefined).alignItems).toBe('flex-start');
  });
});
