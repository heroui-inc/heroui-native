/**
 * Display names for PressableFeedback components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.PressableFeedback.Root',
  SCALE: 'HeroUINitro.PressableFeedback.Scale',
  HIGHLIGHT: 'HeroUINitro.PressableFeedback.Highlight',
  RIPPLE: 'HeroUINitro.PressableFeedback.Ripple',
};

/** Pressed scale; heroui-native scales it by 300 / width so wide surfaces move as little as a button. */
export const DEFAULT_SCALE = 0.985;
export const SCALE_REFERENCE_WIDTH = 300;
export const SCALE_DURATION = 0.3;

/** Highlight opacity [unpressed, pressed] and fade duration in seconds. */
export const DEFAULT_HIGHLIGHT_OPACITY: [number, number] = [0, 0.1];
export const HIGHLIGHT_DURATION = 0.2;

/** Ripple opacity and scale at [start, expanded, released]. */
export const DEFAULT_RIPPLE_OPACITY: [number, number, number] = [0, 0.1, 0];
export const DEFAULT_RIPPLE_SCALE: [number, number, number] = [0, 1, 1];
/** Ripple step duration in milliseconds for a 450 pt diagonal, scaled by the real diagonal. */
export const BASE_RIPPLE_PROGRESS_DURATION = 1000;
export const BASE_RIPPLE_PROGRESS_DURATION_MIN = 750;
export const RIPPLE_REFERENCE_DIAGONAL = 450;

