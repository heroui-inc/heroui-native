import {
  EASE_IN_OUT_QUAD,
  type MotionDefaults,
} from '../../helpers/internal/motion';
import type { SwitchRootChannel, SwitchThumbChannel } from './switch.types';

export const DISPLAY_NAME = {
  SWITCH_ROOT: 'HeroUINative.Switch.Root',
  SWITCH_THUMB: 'HeroUINative.Switch.Thumb',
  SWITCH_START_CONTENT: 'HeroUINative.Switch.StartContent',
  SWITCH_END_CONTENT: 'HeroUINative.Switch.EndContent',
  SWITCH_BACKGROUND: 'HeroUINative.Switch.Background',
} as const;

/**
 * Root: track color and press scale.
 * `ease` is v1's `Easing.bezier(0.25, 0.1, 0.25, 1)`.
 */
export const ROOT_MOTION: MotionDefaults<SwitchRootChannel> = {
  backgroundColor: { duration: 175, easing: 'ease' },
  transform: { duration: 150, easing: EASE_IN_OUT_QUAD },
};

/**
 * Start / end content: no tuned channels; the state classes the app adds
 * animate on the base timing (200 ms, `ease-out`).
 */
export const CONTENT_MOTION: MotionDefaults<never> = {};

/**
 * Thumb: travel and color. The travel spring is v1's
 * `{ damping: 120, stiffness: 1600, mass: 2 }` as duration + bounce.
 */
export const THUMB_MOTION: MotionDefaults<SwitchThumbChannel> = {
  backgroundColor: { duration: 175, easing: 'ease' },
  transform: { duration: 222, bounce: -0.06 },
};
