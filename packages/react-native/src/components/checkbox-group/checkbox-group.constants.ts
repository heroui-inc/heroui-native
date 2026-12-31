import type { MotionDefaults } from '../../helpers/internal/motion';

/**
 * Display names for CheckboxGroup components
 */
export const DISPLAY_NAME = {
  CHECKBOX_GROUP_ROOT: 'HeroUINative.CheckboxGroup.Root',
  CHECKBOX_GROUP_ITEM: 'HeroUINative.CheckboxGroup.Item',
} as const;

/**
 * The item row has no tuned channels: the state classes the app adds
 * animate on the base timing (200 ms, `ease-out`).
 */
export const ITEM_MOTION: MotionDefaults<never> = {};
