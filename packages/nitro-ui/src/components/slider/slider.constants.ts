export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.Slider.Root',
  OUTPUT: 'HeroUINitro.Slider.Output',
  TRACK: 'HeroUINitro.Slider.Track',
  FILL: 'HeroUINitro.Slider.Fill',
  THUMB: 'HeroUINitro.Slider.Thumb',
} as const;

/** heroui-native's knob spring while dragging */
export const THUMB_SPRING_CONFIG = { damping: 15, stiffness: 200, mass: 0.5 };

/** Knob scale, idle → dragging */
export const DEFAULT_THUMB_SCALE: [number, number] = [1, 0.9];
