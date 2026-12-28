import type {
  Motion,
  MotionDefaults,
} from '../../helpers/internal/motion/motion.types';
import { EASE_IN_OUT_QUAD } from '../../helpers/internal/motion/motion.utils';
import type {
  PressableFeedbackHighlightChannel,
  PressableFeedbackScaleChannel,
} from './pressable-feedback.types';

/**
 * Display names for PressableFeedback components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.PressableFeedback.Root',
  SCALE: 'HeroUINative.PressableFeedback.Scale',
  HIGHLIGHT: 'HeroUINative.PressableFeedback.Highlight',
  RIPPLE: 'HeroUINative.PressableFeedback.Ripple',
} as const;

/**
 * The root and PressableFeedback.Scale: the press scale. v1's
 * `Easing.out(Easing.ease)` is CSS `ease-out`.
 */
export const SCALE_MOTION: MotionDefaults<PressableFeedbackScaleChannel> = {
  transform: { duration: 300, easing: 'ease-out' },
};

/** Highlight: the fade in and out, on `withTiming`'s default curve as in v1 */
export const HIGHLIGHT_MOTION: MotionDefaults<PressableFeedbackHighlightChannel> =
  {
    opacity: { duration: 200, easing: EASE_IN_OUT_QUAD },
  };

/**
 * Ripple: one wave at a 450 px diagonal. The duration follows the size
 * (see {@link getRippleDuration}).
 */
export const RIPPLE_MOTION: Motion & { duration: number } = {
  duration: 1000,
  easing: EASE_IN_OUT_QUAD,
};

/** The default press scale at a 300 px width */
export const PRESS_SCALE = 0.985;

const PRESS_SCALE_WIDTH = 300;
const RIPPLE_DIAGONAL = 450;
const RIPPLE_MIN_DURATION = 750;

/**
 * The default press scale for an element `width` wide: the same visible
 * shrink in points at every width. A 300 px element scales to 0.985, a
 * 150 px one to 0.97, a 600 px one to 0.9925. Before the width is known,
 * 0.985.
 */
export function getPressScale(width: number): number {
  const coefficient = width > 0 ? PRESS_SCALE_WIDTH / width : 1;
  return 1 - (1 - PRESS_SCALE) * coefficient;
}

/**
 * The ripple's duration for an element of this size: `duration` at a
 * 450 px diagonal, proportional to the diagonal, between 750 ms (or
 * `duration` when it is shorter) and twice `duration`.
 */
export function getRippleDuration(
  duration: number,
  width: number,
  height: number
): number {
  const diagonal = Math.sqrt(width ** 2 + height ** 2);
  if (diagonal === 0) {
    return duration;
  }
  const scaled = (duration * diagonal) / RIPPLE_DIAGONAL;
  return Math.min(
    Math.max(scaled, Math.min(RIPPLE_MIN_DURATION, duration)),
    duration * 2
  );
}
