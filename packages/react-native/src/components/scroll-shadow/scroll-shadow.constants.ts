import type { Motion } from '../../helpers/internal/motion';

/**
 * Display name constants for ScrollShadow components
 */
export const SCROLL_SHADOW_DISPLAY_NAME = {
  ROOT: 'HeroUINative.ScrollShadow',
} as const;

/**
 * Default size for gradient shadows in pixels
 */
export const DEFAULT_SHADOW_SIZE = 50;

/**
 * A shadow's fade when it hides (disabled, or its edge not shown). v1's
 * `withTiming` without an easing used Reanimated's default curve, the
 * motion default.
 */
export const SHADOW_HIDE_MOTION: Motion = { duration: 200 };

/**
 * Default scroll event throttle for performance
 */
export const DEFAULT_SCROLL_EVENT_THROTTLE = 16;
