/**
 * Display names for Spinner components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.Spinner.Root',
  INDICATOR: 'HeroUINitro.Spinner.Indicator',
  ICON: 'HeroUINitro.Spinner.Icon',
} as const;

/**
 * Duration of one turn at speed 1, in milliseconds (heroui-native's DEFAULT_ROTATION_DURATION)
 */
export const DEFAULT_ROTATION_DURATION = 1000;

/**
 * heroui-native's default rotation speed
 */
export const DEFAULT_ROTATION_SPEED = 1.1;

/**
 * Size mappings for spinner icon dimensions
 */
export const SPINNER_SIZE_MAP = {
  sm: 16,
  md: 24,
  lg: 32,
} as const;

/**
 * Theme color variables for the named spinner colors
 */
export const SPINNER_COLOR_VARIABLES = {
  default: '--color-accent',
  success: '--color-success',
  warning: '--color-warning',
  danger: '--color-danger',
} as const;
