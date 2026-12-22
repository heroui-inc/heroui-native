export const DISPLAY_NAME = {
  ROOT: 'HeroUINitro.Select.Root',
  TRIGGER: 'HeroUINitro.Select.Trigger',
  VALUE: 'HeroUINitro.Select.Value',
  TRIGGER_INDICATOR: 'HeroUINitro.Select.TriggerIndicator',
  PORTAL: 'HeroUINitro.Select.Portal',
  OVERLAY: 'HeroUINitro.Select.Overlay',
  CONTENT: 'HeroUINitro.Select.Content',
  CLOSE: 'HeroUINitro.Select.Close',
  LIST_LABEL: 'HeroUINitro.Select.ListLabel',
  ITEM: 'HeroUINitro.Select.Item',
  ITEM_LABEL: 'HeroUINitro.Select.ItemLabel',
  ITEM_DESCRIPTION: 'HeroUINitro.Select.ItemDescription',
  ITEM_INDICATOR: 'HeroUINitro.Select.ItemIndicator',
};

export const DEFAULT_ICON_SIZE = 16;

/** Indicator rotation spring and [closed, open] degrees, as heroui-native. */
export const INDICATOR_SPRING_CONFIG = { damping: 140, stiffness: 1000, mass: 4 };
export const DEFAULT_ROTATION: [number, number] = [0, -180];

/** Popover distance from the trigger (heroui-native's Select uses 8, Popover 9). */
export const DEFAULT_OFFSET = 8;

/** Dialog presentation: fades and scales in like heroui-native's popup dialog. */
export const DIALOG_ENTER_DURATION = 0.2;
export const DIALOG_EXIT_DURATION = 0.15;
export const DIALOG_HIDDEN_SCALE = 0.95;
