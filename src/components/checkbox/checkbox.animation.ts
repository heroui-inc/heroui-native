import { useMemo } from 'react';
import {
  mergeMotion,
  pickMotion,
  toWorkletMotion,
  type WorkletMotion,
} from '../../helpers/internal/motion';
import { CHECK_DRAW_MOTION, CHECK_ERASE_MOTION } from './checkbox.constants';
import type { CheckboxIndicatorAnimation } from './checkbox.types';

/**
 * How the default check icon draws in and erases: default ← the
 * indicator's top-level timing ← `check`. The draw keeps its delay so it
 * starts after the indicator appears; the erase starts at once. `null`
 * draws the check instantly (`false`, or motion off).
 *
 * The stroke is an SVG prop, which CSS transitions cannot drive, so the
 * icon animates it with a worklet.
 */
export function useCheckMotion(options: {
  animation: CheckboxIndicatorAnimation | undefined;
  isAllAnimationsDisabled: boolean;
}): { draw: WorkletMotion; erase: WorkletMotion } | null {
  const { animation, isAllAnimationsDisabled } = options;

  const isOff =
    isAllAnimationsDisabled ||
    animation === false ||
    (typeof animation === 'object' && animation.check === false);

  const topLevel =
    typeof animation === 'object' ? pickMotion(animation) : undefined;
  const check =
    typeof animation === 'object' && typeof animation.check === 'object'
      ? animation.check
      : undefined;

  // A stable key, so the worklet config is rebuilt only when it changes
  const key = isOff ? 'off' : JSON.stringify([topLevel ?? null, check ?? null]);

  return useMemo(() => {
    if (isOff) {
      return null;
    }
    const draw = mergeMotion(mergeMotion(CHECK_DRAW_MOTION, topLevel), check);
    const erase = mergeMotion(mergeMotion(CHECK_ERASE_MOTION, topLevel), check);
    return {
      draw: toWorkletMotion(draw),
      // The erase never waits
      erase: toWorkletMotion({ ...erase, delay: 0 }),
    };
    // `key` captures `topLevel`, `check` and `isOff`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
