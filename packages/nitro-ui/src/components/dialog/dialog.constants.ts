/**
 * Display names for the Dialog components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.Dialog.Root',
  TRIGGER: 'HeroUINitro.Dialog.Trigger',
  PORTAL: 'HeroUINitro.Dialog.Portal',
  OVERLAY: 'HeroUINitro.Dialog.Overlay',
  CONTENT: 'HeroUINitro.Dialog.Content',
  CLOSE: 'HeroUINitro.Dialog.Close',
  TITLE: 'HeroUINitro.Dialog.Title',
  DESCRIPTION: 'HeroUINitro.Dialog.Description',
} as const;

/** heroui-native's content and overlay timings: in over 200 ms, out over 150 ms. */
export const ENTER_DURATION = 0.2;
export const EXIT_DURATION = 0.15;
/** The content starts and ends slightly smaller, like heroui-native's Keyframe. */
export const CONTENT_HIDDEN_SCALE = 0.96;
/** A downward drag past this progress (1 + drag / room below the content) dismisses. */
export const DISMISS_PROGRESS_THRESHOLD = 1.1;
