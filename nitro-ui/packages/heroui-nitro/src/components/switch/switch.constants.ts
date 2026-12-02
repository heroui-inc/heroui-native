/**
 * Display names for Switch components
 */
export const DISPLAY_NAME = {
  SWITCH_ROOT: 'HeroUINitro.Switch.Root',
  SWITCH_THUMB: 'HeroUINitro.Switch.Thumb',
  SWITCH_START_CONTENT: 'HeroUINitro.Switch.StartContent',
  SWITCH_END_CONTENT: 'HeroUINitro.Switch.EndContent',
} as const;

/** heroui-native's color transition: 175 ms, `Easing.bezier(0.25, 0.1, 0.25, 1)` (CSS `ease`) */
export const COLOR_DURATION = 0.175;

/** heroui-native's press scale transition: 150 ms */
export const PRESS_DURATION = 0.15;

/** heroui-native's thumb spring */
export const DEFAULT_SPRING_CONFIG = { damping: 120, stiffness: 1600, mass: 2 };

/** Distance between the thumb and the track's edge, in points */
export const DEFAULT_THUMB_OFFSET = 2;

export const DEFAULT_PRESSED_SCALE: [number, number] = [1, 0.96];
