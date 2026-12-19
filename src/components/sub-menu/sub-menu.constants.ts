import type { MotionDefaults } from '../../helpers/internal/motion';
import type { SubMenuTriggerIndicatorChannel } from './sub-menu.types';

/**
 * Display names for the SubMenu components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.SubMenu.Root',
  BACKGROUND: 'HeroUINative.SubMenu.Background',
  TRIGGER: 'HeroUINative.SubMenu.Trigger',
  TRIGGER_INDICATOR: 'HeroUINative.SubMenu.TriggerIndicator',
  CONTENT: 'HeroUINative.SubMenu.Content',
};

/** Default icon size for the trigger indicator chevron */
export const DEFAULT_INDICATOR_ICON_SIZE = 16;

/**
 * Space between the card's top edge and its header row: the card's top
 * padding (`menu__content`). The card is placed so that its header lies
 * over the trigger row.
 */
export const CARD_HEADER_OFFSET = 12;

/**
 * Trigger: no tuned channels; its pressed look, and any state class the app
 * adds, animate on the base timing (200 ms, `ease-out`).
 */
export const TRIGGER_MOTION: MotionDefaults<never> = {};

/**
 * Trigger indicator: the chevron's turn, a spring with a period of 395 ms
 * and a bounce of -0.1.
 */
export const TRIGGER_INDICATOR_MOTION: MotionDefaults<SubMenuTriggerIndicatorChannel> =
  {
    transform: { duration: 395, bounce: -0.1 },
  };
