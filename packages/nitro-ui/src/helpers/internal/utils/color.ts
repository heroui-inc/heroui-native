import { processColor } from 'nitro-ui-renderer';

/** A theme color (as `useCSSVariable` returns it) with its alpha multiplied by `alpha`, as an RGBA number. */
export function withAlpha(color: string | number, alpha: number) {
  const rgba = processColor(color) >>> 0;
  const nextAlpha = Math.round((rgba & 0xff) * alpha);

  return ((rgba & 0xffffff00) | nextAlpha) >>> 0;
}
