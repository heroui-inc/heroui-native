export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function decimalPlaces(value: number) {
  const [mantissa = '', exponent = '0'] = String(value).split('e');
  return Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent));
}

/** Snaps to the nearest step, rounded to the precision of `step` and `min` (no 0.30000000000000004). */
export function snapToStep(value: number, min: number, max: number, step: number) {
  const snapped = Math.round((value - min) / step) * step + min;
  return clamp(Number(snapped.toFixed(Math.max(decimalPlaces(step), decimalPlaces(min)))), min, max);
}

export function formatValue(value: number, formatOptions?: Intl.NumberFormatOptions) {
  if (formatOptions === undefined || typeof Intl === 'undefined') return String(value);
  return new Intl.NumberFormat(undefined, formatOptions).format(value);
}
