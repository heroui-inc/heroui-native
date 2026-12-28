/**
 * Display names for the InputOTP components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.InputOTP.Root',
  GROUP: 'HeroUINitro.InputOTP.Group',
  SLOT: 'HeroUINitro.InputOTP.Slot',
  SLOT_BACKGROUND: 'HeroUINitro.InputOTP.SlotBackground',
  SLOT_PLACEHOLDER: 'HeroUINitro.InputOTP.SlotPlaceholder',
  SLOT_VALUE: 'HeroUINitro.InputOTP.SlotValue',
  SLOT_CARET: 'HeroUINitro.InputOTP.SlotCaret',
  SEPARATOR: 'HeroUINitro.InputOTP.Separator',
} as const;

/** Caret blink, like heroui-native's: opacity [low, high] and height [low, high] in points, per half cycle. */
export const CARET_OPACITY: [number, number] = [0, 1];
export const CARET_HEIGHT: [number, number] = [16, 18];
export const CARET_DURATION = 500;

/** Slot value enter (fade 250 ms, the character drops in) and exit (fade 100 ms), in ms. */
export const VALUE_ENTER_DURATION = 250;
export const VALUE_EXIT_DURATION = 100;
