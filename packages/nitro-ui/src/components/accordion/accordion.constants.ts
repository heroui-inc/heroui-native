export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.Accordion.Root',
  ITEM: 'HeroUINitro.Accordion.Item',
  TRIGGER: 'HeroUINitro.Accordion.Trigger',
  INDICATOR: 'HeroUINitro.Accordion.Indicator',
  CONTENT: 'HeroUINitro.Accordion.Content',
} as const;

export const DEFAULT_ICON_SIZE = 16;

/** heroui-native's chevron spring */
export const INDICATOR_SPRING_CONFIG = { damping: 140, stiffness: 1000, mass: 4 };

/** Chevron rotation, collapsed → expanded, in degrees */
export const DEFAULT_ROTATION: [number, number] = [0, -180];

/** heroui-native's content FadeIn / FadeOut: 200 ms */
export const CONTENT_FADE_DURATION = 0.2;
