/**
 * Display names for the Input component
 */
export const DISPLAY_NAME = {
  INPUT: 'HeroUINitro.Input',
} as const;

/** heroui-native's `--field-shadow` (light themes). Uniwind's NitroUI bridge drops `box-shadow`. */
export const FIELD_SHADOW = [
  { offsetX: 0, offsetY: 2, blurRadius: 4, color: 'rgba(0, 0, 0, 0.04)' },
  { offsetX: 0, offsetY: 1, blurRadius: 2, color: 'rgba(0, 0, 0, 0.06)' },
  { offsetX: 0, offsetY: 0, blurRadius: 1, color: 'rgba(0, 0, 0, 0.06)' },
];

/** React Native's default TextInput font size; heroui's Input classes don't set one. */
export const DEFAULT_FONT_SIZE = 14;
