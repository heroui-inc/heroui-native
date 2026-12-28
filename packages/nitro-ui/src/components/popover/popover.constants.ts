export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.Popover.Root',
  TRIGGER: 'HeroUINitro.Popover.Trigger',
  PORTAL: 'HeroUINitro.Popover.Portal',
  OVERLAY: 'HeroUINitro.Popover.Overlay',
  CONTENT: 'HeroUINitro.Popover.Content',
  CLOSE: 'HeroUINitro.Popover.Close',
  TITLE: 'HeroUINitro.Popover.Title',
  DESCRIPTION: 'HeroUINitro.Popover.Description',
  ARROW: 'HeroUINitro.Popover.Arrow',
} as const;

/** Distance from the trigger */
export const DEFAULT_OFFSET = 9;
export const DEFAULT_ALIGN_OFFSET = 0;
/** Space kept from the window edges, added to the safe area */
export const DEFAULT_INSET = 12;

/** heroui-native's content timings: in over 200 ms (ease out), out over 150 ms */
export const ENTER_DURATION = 0.2;
export const EXIT_DURATION = 0.15;
/** The content starts slightly smaller and up to 12 pt towards the trigger */
export const CONTENT_HIDDEN_SCALE = 0.97;
export const MAX_TRANSLATE_DISTANCE = 12;
