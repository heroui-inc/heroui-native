import type { CSSTransitionTimingFunction } from 'react-native-reanimated';

/**
 * How a part moves between its states. What it looks like in each state
 * (colors, scale, offsets) is defined by className, never here.
 */
export interface MotionTransition {
  /** Transition duration in milliseconds */
  duration?: number;
  /**
   * CSS timing function: a keyword (`'ease-out'`), `cubicBezier(...)`,
   * `linear(...)` or `steps(...)` from `react-native-reanimated`
   */
  easing?: CSSTransitionTimingFunction;
  /** Delay before the transition starts, in milliseconds */
  delay?: number;
}

/**
 * `animation` prop of a compound part
 * - `undefined`: default motion
 * - `false`: state changes apply instantly
 * - object: override parts of the default motion
 */
export type MotionAnimation = false | MotionTransition;

/**
 * `animation` prop of a compound root
 * - `'disable-all'`: disable motion for the root and every part inside it
 */
export type MotionRootAnimation = MotionAnimation | 'disable-all';

/**
 * Library defaults for one part: which style properties transition, and how
 */
export interface MotionDefaults {
  /** Style properties (camelCase) that transition between states */
  properties: readonly string[];
  duration: number;
  easing: CSSTransitionTimingFunction;
  delay?: number;
}
