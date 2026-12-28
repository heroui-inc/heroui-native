import type { MotionDefaults } from '../../helpers/internal/motion';

/**
 * The label has no tuned channels: the state classes the app adds animate on
 * the base timing (200 ms, `ease-out`).
 */
export const LABEL_MOTION: MotionDefaults<never> = {};

/**
 * Display names for Button components
 */
export const DISPLAY_NAME = {
  BUTTON_ROOT: 'HeroUINative.Button.Root',
  BUTTON_LABEL: 'HeroUINative.Button.Label',
  BUTTON_BACKGROUND: 'HeroUINative.Button.Background',
};
