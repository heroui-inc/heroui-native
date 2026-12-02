/**
 * Display names for Checkbox components
 */
export const DISPLAY_NAME = {
  CHECKBOX_ROOT: 'HeroUINitro.Checkbox.Root',
  CHECKBOX_INDICATOR: 'HeroUINitro.Checkbox.Indicator',
} as const;

/** heroui-native's press scale transition: 150 ms */
export const PRESS_DURATION = 0.15;

export const DEFAULT_PRESSED_SCALE: [number, number] = [1, 0.96];

/** heroui-native's indicator transitions, [unselected, selected] values and durations in seconds */
export const INDICATOR_DEFAULTS = {
  opacity: { value: [0, 1] as [number, number], duration: 0.1 },
  borderRadius: { value: [8, 0] as [number, number], duration: 0.05 },
  translateX: { value: [-4, 0] as [number, number], duration: 0.1 },
  scale: { value: [0.8, 1] as [number, number], duration: 0.1 },
};
