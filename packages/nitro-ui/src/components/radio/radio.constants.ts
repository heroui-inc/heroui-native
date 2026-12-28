/**
 * Display names for Radio components
 */
export const DISPLAY_NAME = {
  RADIO_ROOT: 'HeroUINitro.Radio.Root',
  RADIO_INDICATOR: 'HeroUINitro.Radio.Indicator',
  RADIO_INDICATOR_THUMB: 'HeroUINitro.Radio.IndicatorThumb',
  RADIO_INDICATOR_BACKGROUND: 'HeroUINitro.Radio.IndicatorBackground',
} as const;

/** heroui-native's thumb scale, [unselected, selected], over 300 ms with `Easing.out(Easing.ease)` */
export const THUMB_SCALE: [number, number] = [1.5, 1];
export const THUMB_SCALE_DURATION = 0.3;
