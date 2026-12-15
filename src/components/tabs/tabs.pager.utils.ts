import type { ItemMeasurements } from './tabs.types';

export function interpolatePageFrame(
  frames: readonly (ItemMeasurements | undefined)[],
  progress: number
) {
  'worklet';

  const position = Math.max(0, Math.min(progress, frames.length - 1));
  const index = Math.floor(position);
  const start = frames[index];
  const end = frames[index + 1];

  if (!start) return end;
  if (!end) return start;

  const offset = position - index;

  return {
    x: start.x + (end.x - start.x) * offset,
    width: start.width + (end.width - start.width) * offset,
    height: start.height + (end.height - start.height) * offset,
  };
}
