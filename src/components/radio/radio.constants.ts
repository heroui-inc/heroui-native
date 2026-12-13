import type { MotionDefaults } from '../../helpers/internal/motion';
import type { RadioIndicatorThumbChannel } from './radio.types';

/**
 * Display names for Radio components
 */
export const DISPLAY_NAME = {
  RADIO_ROOT: 'HeroUINative.Radio.Root',
  RADIO_INDICATOR: 'HeroUINative.Radio.Indicator',
  RADIO_INDICATOR_THUMB: 'HeroUINative.Radio.IndicatorThumb',
  RADIO_INDICATOR_BACKGROUND: 'HeroUINative.Radio.IndicatorBackground',
} as const;

/** Default hit slop for the pressable area */
export const DEFAULT_HIT_SLOP = 6;

/**
 * The root and the indicator have no tuned channels: their state colors
 * animate on the base timing (200 ms, `ease-out`).
 */
export const ROOT_MOTION: MotionDefaults<never> = {};
export const INDICATOR_MOTION: MotionDefaults<never> = {};

/**
 * Thumb: the scale into place. v1's `Easing.out(Easing.ease)` is CSS
 * `ease-out`. The opacity changes at once, as in v1: the thumb appears at
 * 1.5× and shrinks into place, and disappears at once when deselected.
 */
export const INDICATOR_THUMB_MOTION: MotionDefaults<RadioIndicatorThumbChannel> =
  {
    transform: { duration: 250, easing: 'ease-out' },
    opacity: false,
  };
