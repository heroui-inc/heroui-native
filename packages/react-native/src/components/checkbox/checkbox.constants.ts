import {
  EASE_IN_OUT_QUAD,
  type Motion,
  type MotionDefaults,
} from '../../helpers/internal/motion';
import type {
  CheckboxIndicatorChannel,
  CheckboxRootChannel,
} from './checkbox.types';

export const DISPLAY_NAME = {
  CHECKBOX_ROOT: 'HeroUINative.Checkbox.Root',
  CHECKBOX_INDICATOR: 'HeroUINative.Checkbox.Indicator',
  CHECKBOX_BACKGROUND: 'HeroUINative.Checkbox.Background',
} as const;

export const DEFAULT_HIT_SLOP = 6;

/*
 * v1 timings. v1 used `withTiming` without an easing, whose default curve is
 * `EASE_IN_OUT_QUAD`.
 */

/** Root: the press scale */
export const ROOT_MOTION: MotionDefaults<CheckboxRootChannel> = {
  transform: { duration: 150, easing: EASE_IN_OUT_QUAD },
};

/** Indicator: fade, corners, slide and scale when selected */
export const INDICATOR_MOTION: MotionDefaults<CheckboxIndicatorChannel> = {
  opacity: { duration: 100, easing: EASE_IN_OUT_QUAD },
  borderRadius: { duration: 50, easing: EASE_IN_OUT_QUAD },
  transform: { duration: 100, easing: EASE_IN_OUT_QUAD },
};

/**
 * The check's stroke draws in after the indicator has started to appear,
 * and erases at once. `Easing.out(Easing.ease)` in v1 is CSS `ease-out`.
 */
export const CHECK_DRAW_MOTION: Motion = {
  duration: 150,
  easing: 'ease-out',
  delay: 100,
};

export const CHECK_ERASE_MOTION: Motion = {
  duration: 150,
  easing: EASE_IN_OUT_QUAD,
};
