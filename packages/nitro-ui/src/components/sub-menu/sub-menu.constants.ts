export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.SubMenu.Root',
  TRIGGER: 'HeroUINitro.SubMenu.Trigger',
  TRIGGER_INDICATOR: 'HeroUINitro.SubMenu.TriggerIndicator',
  CONTENT: 'HeroUINitro.SubMenu.Content',
};

export const DEFAULT_INDICATOR_ICON_SIZE = 16;

/** Indicator rotation spring, as heroui-native. */
export const INDICATOR_SPRING_CONFIG = { damping: 140, stiffness: 1000, mass: 4 };

/** Indicator rotation [closed, open] in degrees. */
export const DEFAULT_ROTATION: [number, number] = [0, 90];

/**
 * The open sub-menu grows past the menu's padding (heroui-native's -16 margin) and pads its
 * items back in (6 sides, 12 top).
 */
export const PANEL_OUTSET = 16;
export const PANEL_PADDING_HORIZONTAL = 6;
export const PANEL_PADDING_TOP = 12;

export const ENTER_DURATION = 0.15;
/** heroui-native fades the open surface out over 200 ms. */
export const EXIT_DURATION = 0.2;
