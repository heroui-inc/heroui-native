import type { MotionDefaults } from '../../helpers/internal/motion';
import type { SliderThumbChannel } from './slider.types';

/**
 * Display names for Slider components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUI.Slider.Root',
  OUTPUT: 'HeroUI.Slider.Output',
  TRACK: 'HeroUI.Slider.Track',
  TRACK_BACKGROUND: 'HeroUI.Slider.TrackBackground',
  FILL: 'HeroUI.Slider.Fill',
  THUMB: 'HeroUI.Slider.Thumb',
};

/**
 * Thumb knob: the squeeze while dragging. v1's spring (stiffness 200,
 * damping 15, mass 0.5) as a period and a bounce, rounded to 5 ms
 * (314.2 → 315).
 */
export const THUMB_KNOB_MOTION: MotionDefaults<SliderThumbChannel> = {
  transform: { duration: 315, bounce: 0.25 },
};
