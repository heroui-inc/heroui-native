import type { CSSAnimationKeyframes } from 'react-native-reanimated';
import { FadeIn, FadeOut } from 'react-native-reanimated';
import {
  EASE_IN_OUT_QUAD,
  type MotionLoopDefault,
  type MotionPresenceDefaults,
} from '../../helpers/internal/motion';

/**
 * Display name constants for the Skeleton component
 */
export const DISPLAY_NAME = {
  SKELETON: 'HeroUINative.Skeleton',
  LINEAR_GRADIENT: 'HeroUINative.Skeleton.LinearGradient',
};

/**
 * The fade as the skeleton and its content swap. v1 used the presets'
 * own defaults: 300 ms on Reanimated's default curve.
 */
export const ROOT_PRESENCE: MotionPresenceDefaults = {
  entering: {
    create: () => FadeIn.createInstance(),
    motion: { duration: 300, easing: EASE_IN_OUT_QUAD },
  },
  exiting: {
    create: () => FadeOut.createInstance(),
    motion: { duration: 300, easing: EASE_IN_OUT_QUAD },
  },
};

/** `variant="none"`: no default fade; your own `entering` / `exiting` apply */
export const NO_PRESENCE: MotionPresenceDefaults = {};

/** Shimmer: one sweep of the highlight across the screen */
export const SHIMMER_LOOP: MotionLoopDefault = {
  motion: { duration: 1500, easing: 'linear' },
};

/** Pulse: from dim to full, then back (`alternate`) */
export const PULSE_LOOP: MotionLoopDefault = {
  motion: { duration: 1000, easing: 'ease-in-out' },
  direction: 'alternate',
};

export const PULSE_KEYFRAMES: CSSAnimationKeyframes = {
  from: { opacity: 0.5 },
  to: { opacity: 1 },
};
