export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.Tabs.Root',
  LIST: 'HeroUINitro.Tabs.List',
  SCROLL_VIEW: 'HeroUINitro.Tabs.ScrollView',
  TRIGGER: 'HeroUINitro.Tabs.Trigger',
  LABEL: 'HeroUINitro.Tabs.Label',
  INDICATOR: 'HeroUINitro.Tabs.Indicator',
  SEPARATOR: 'HeroUINitro.Tabs.Separator',
  CONTENT: 'HeroUINitro.Tabs.Content',
} as const;

/** heroui-native's indicator spring */
export const DEFAULT_INDICATOR_SPRING_CONFIG = { stiffness: 1200, damping: 120, mass: 1 };

/** heroui-native's separator fade: 200 ms */
export const SEPARATOR_DURATION = 0.2;

/** Height of the secondary (underline) indicator, `border-bottom-width: 2px` in tabs.css */
export const SECONDARY_INDICATOR_HEIGHT = 2;
