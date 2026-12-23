import type { MotionDefaults } from '../../helpers/internal/motion';
import type { PopupPresenceChannel } from '../../helpers/internal/popup';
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
 * padding (`sub-menu__content`). The card is placed so that its header lies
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

/**
 * The card's entrance, in two steps, because it opens over the rows of the
 * menu behind: a card that fades in slowly shows its rows and the menu's at
 * once. So the card itself (its surface and its first row, which lies over
 * the trigger row) turns solid in 60 ms, and its other rows fade in on that
 * surface ({@link ROWS_MOTION}). Meanwhile it grows from the trigger row
 * with the menu's light spring.
 */
export const CONTENT_ENTER: MotionDefaults<PopupPresenceChannel> = {
  opacity: { duration: 60, easing: 'ease-out' },
  transform: { duration: 300, bounce: 0.1 },
};

/**
 * The card's exit: it shrinks back toward the trigger row and stays solid
 * for the first 100 ms of that, then fades out in another 100 ms, so it is
 * gone 200 ms after it started to close. One fade of the whole card is
 * enough here: the rows of the menu behind are faded while the card is up.
 */
export const CONTENT_EXIT: MotionDefaults<PopupPresenceChannel> = {
  opacity: { duration: 100, easing: 'ease-out', delay: 100 },
  transform: { duration: 150, easing: 'ease-out' },
};

/** The fade in of the card's rows below its first row, as the card opens */
export const ROWS_MOTION: MotionDefaults<'opacity'> = {
  opacity: { duration: 150, easing: 'ease-out', delay: 40 },
};
