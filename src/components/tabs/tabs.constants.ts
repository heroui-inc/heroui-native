import type { MotionDefaults } from '../../helpers/internal/motion';
import type { TabsIndicatorChannel, TabsSeparatorChannel } from './tabs.types';

export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.Tabs.Root',
  LIST: 'HeroUINative.Tabs.List',
  LIST_BACKGROUND: 'HeroUINative.Tabs.ListBackground',
  SCROLL_VIEW: 'HeroUINative.Tabs.ScrollView',
  TRIGGER: 'HeroUINative.Tabs.Trigger',
  LABEL: 'HeroUINative.Tabs.Label',
  INDICATOR: 'HeroUINative.Tabs.Indicator',
  SEPARATOR: 'HeroUINative.Tabs.Separator',
  CONTENT: 'HeroUINative.Tabs.Content',
} as const;

/**
 * Indicator: its move and resize to the selected tab. v1's spring
 * (stiffness 1200, damping 120, mass 1) as a period and a bounce, rounded to
 * 5 ms (181.4 → 180): overdamped, so it settles without overshoot.
 */
const INDICATOR_SPRING = { duration: 180, bounce: -0.42 };

export const INDICATOR_MOTION: MotionDefaults<TabsIndicatorChannel> = {
  width: INDICATOR_SPRING,
  height: INDICATOR_SPRING,
  transform: INDICATOR_SPRING,
};

/**
 * Separator: its fade as the selection moves next to it. v1's `withTiming`
 * without an easing used Reanimated's default curve, the motion default.
 */
export const SEPARATOR_MOTION: MotionDefaults<TabsSeparatorChannel> = {
  opacity: { duration: 200 },
};
