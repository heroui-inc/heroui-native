import { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import {
  withLayoutMotion,
  type Motion,
  type MotionDefaults,
  type MotionPresenceDefaults,
} from '../../helpers/internal/motion';
import type { AccordionIndicatorChannel } from './accordion.types';

/**
 * Display names for Accordion components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.Accordion.Root',
  BACKGROUND: 'HeroUINative.Accordion.Background',
  ITEM: 'HeroUINative.Accordion.Item',
  TRIGGER: 'HeroUINative.Accordion.Trigger',
  INDICATOR: 'HeroUINative.Accordion.Indicator',
  CONTENT: 'HeroUINative.Accordion.Content',
  CHEVRON_DOWN_ICON: 'HeroUINative.Accordion.ChevronDownIcon',
} as const;

/**
 * Default icon size for the indicator
 */
export const DEFAULT_ICON_SIZE = 16;

/**
 * Root and items: the layout transition that moves the items below an item
 * that opens or closes. v1's spring (stiffness 1600, damping 140, mass 4)
 * as a period and a bounce, rounded to 5 ms (314.16 → 315).
 */
const LAYOUT_MOTION: Motion = { duration: 315, bounce: 0.125 };

export const ROOT_PRESENCE: MotionPresenceDefaults = {
  layout: {
    create: () => LinearTransition.createInstance(),
    motion: LAYOUT_MOTION,
  },
};

/**
 * The default layout transition, for views next to the accordion that
 * should move with its items
 */
export const ACCORDION_LAYOUT_TRANSITION = withLayoutMotion(
  LinearTransition.createInstance(),
  LAYOUT_MOTION
);

/** Indicator: the chevron's rotation */
export const INDICATOR_MOTION: MotionDefaults<AccordionIndicatorChannel> = {
  transform: { duration: 300, easing: 'ease-out' },
};

/**
 * Content: fades in and out. v1's `Easing.out(Easing.ease)` and
 * `Easing.in(Easing.ease)` are CSS `ease-out` and `ease-in`.
 */
export const CONTENT_PRESENCE: MotionPresenceDefaults = {
  entering: {
    create: () => FadeIn.createInstance(),
    motion: { duration: 200, easing: 'ease-out' },
  },
  exiting: {
    create: () => FadeOut.createInstance(),
    motion: { duration: 200, easing: 'ease-in' },
  },
};
