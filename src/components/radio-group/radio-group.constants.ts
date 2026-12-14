import type { MotionDefaults } from '../../helpers/internal/motion';

/**
 * Display names for RadioGroup components
 */
export const DISPLAY_NAME = {
  RADIO_GROUP_ROOT: 'HeroUINative.RadioGroup.Root',
  RADIO_GROUP_ITEM: 'HeroUINative.RadioGroup.Item',
} as const;

/**
 * The item row has no tuned channels: the state classes the app adds
 * animate on the base timing (200 ms, `ease-out`).
 */
export const ITEM_MOTION: MotionDefaults<never> = {};
