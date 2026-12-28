import type { MotionDefaults } from '../../helpers/internal/motion';

/**
 * A tag and its label have no tuned channels: the selected colors fade on
 * the base timing (200 ms, `ease-out`).
 */
export const ITEM_MOTION: MotionDefaults<never> = {};

/**
 * Display names for TagGroup components
 */
export const DISPLAY_NAME = {
  TAG_GROUP_ROOT: 'HeroUINative.TagGroup.Root',
  TAG_GROUP_LIST: 'HeroUINative.TagGroup.List',
  TAG_GROUP_ITEM: 'HeroUINative.TagGroup.Item',
  TAG_GROUP_ITEM_BACKGROUND: 'HeroUINative.TagGroup.ItemBackground',
  TAG_GROUP_ITEM_LABEL: 'HeroUINative.TagGroup.ItemLabel',
  TAG_GROUP_ITEM_REMOVE_BUTTON: 'HeroUINative.TagGroup.ItemRemoveButton',
} as const;
