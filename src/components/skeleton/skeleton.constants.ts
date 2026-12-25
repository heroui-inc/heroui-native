import type { CSSAnimationKeyframes } from 'react-native-reanimated';
import { FadeIn, FadeOut } from 'react-native-reanimated';
import {
  EASE_IN_OUT_QUAD,
  type MotionDefaults,
  type MotionLoopDefault,
  type MotionPresenceDefaults,
} from '../../helpers/internal/motion';
import { HIGHLIGHT_RATIO } from './skeleton.utils';

/**
 * Display name constants for the Skeleton component
 */
export const DISPLAY_NAME = {
  SKELETON: 'HeroUINative.Skeleton',
  SKELETON_TEXT: 'HeroUINative.Skeleton.Text',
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

/** `keepMounted`: the content is already there, so it fades in as a transition */
export const CONTENT_MOTION: MotionDefaults<'opacity'> = {
  opacity: { duration: 300, easing: EASE_IN_OUT_QUAD },
};

/**
 * One sweep, in widths of the highlight: from just before the skeleton's
 * start edge, for as long as the highlight takes to cross the window and
 * leave it. Every skeleton runs the same sweep, so all highlights have one
 * speed; `getSweepPhase` lines them up.
 */
const SWEEP_END = 100 / HIGHLIGHT_RATIO;

export const SWEEP_KEYFRAMES: Record<'ltr' | 'rtl', CSSAnimationKeyframes> = {
  ltr: {
    from: { transform: [{ translateX: '-100%' }] },
    to: { transform: [{ translateX: `${SWEEP_END}%` }] },
  },
  rtl: {
    from: { transform: [{ translateX: '100%' }] },
    to: { transform: [{ translateX: `-${SWEEP_END}%` }] },
  },
};

/** Shimmer: one sweep of the highlight across the window */
export const SHIMMER_LOOP: MotionLoopDefault = {
  motion: { duration: 1500, easing: 'linear' },
};

/** Pulse: from dim to full, then back (`alternate`) */
export const PULSE_LOOP: MotionLoopDefault = {
  motion: { duration: 1000, easing: 'ease-in-out' },
  direction: 'alternate',
};

/**
 * Pulse keyframes: from half the skeleton's opacity to all of it. The pulse
 * runs on the skeleton itself, so an `opacity-*` class sets the level it
 * pulses at instead of being replaced.
 */
export function getPulseKeyframes(opacity: number): CSSAnimationKeyframes {
  return {
    from: { opacity: opacity * 0.5 },
    to: { opacity },
  };
}

/** Placeholders say nothing: screen readers skip them and what they hold */
export const HIDDEN_FROM_SCREEN_READERS = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;
