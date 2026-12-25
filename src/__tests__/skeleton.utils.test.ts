import { createHighlightStyle } from '../components/skeleton/skeleton.utils';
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
