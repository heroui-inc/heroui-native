import type { CSSAnimationKeyframes } from 'react-native-reanimated';
import { FadeIn, FadeOut } from 'react-native-reanimated';
import {
  EASE_IN_OUT_QUAD,
  type MotionLoopDefault,
  type MotionPresenceDefaults,
} from '../../helpers/internal/motion';

/**
 * Display names for Spinner components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.Spinner.Root',
  INDICATOR: 'HeroUINative.Spinner.Indicator',
  ICON: 'HeroUINative.Spinner.Icon',
} as const;

/**
 * Size mappings for spinner icon dimensions
 */
export const SPINNER_SIZE_MAP = {
  sm: 16,
  md: 24,
  lg: 32,
} as const;

/**
 * Root: fades in as it mounts and out as it unmounts. v1's
 * `Easing.out(Easing.ease)` is CSS `ease-out`; its exit had Reanimated's
 * default curve.
 */
export const ROOT_PRESENCE: MotionPresenceDefaults = {
  entering: {
    create: () => FadeIn.createInstance(),
    motion: { duration: 200, easing: 'ease-out' },
  },
  exiting: {
    create: () => FadeOut.createInstance(),
    motion: { duration: 100, easing: EASE_IN_OUT_QUAD },
  },
};

/** Indicator: one full turn */
export const SPIN_KEYFRAMES: CSSAnimationKeyframes = {
  from: { transform: [{ rotate: '0deg' }] },
  to: { transform: [{ rotate: '360deg' }] },
};

/** v1 turned at speed 1.1 of a 1000 ms period: 909 ms, rounded to 910 */
export const INDICATOR_LOOP: MotionLoopDefault = {
  motion: { duration: 910, easing: 'linear' },
};
