import type {
  BaseAnimationBuilder,
  EntryOrExitLayoutType,
  LayoutAnimationFunction,
  WithSpringConfig,
  WithTimingConfig,
} from 'react-native-reanimated';
import type { Motion, MotionProperties } from '../motion/motion.types';

/**
 * Universal animation prop type
 * - `true` or `undefined`: Use default animations
 * - `false` or `"disabled"`: Disable all animations
 * - `object`: Custom animation configuration
 *   - Can include `state?: 'disabled' | boolean | undefined` to disable animations while customizing properties
 */
export type Animation<
  TConfig extends Record<string, any> = Record<string, any>,
> = boolean | 'disabled' | (TConfig & { state?: 'disabled' | boolean });

export type AnimationDisabled = 'disabled' | false;

/**
 * Root-level animation prop type with cascading control
 * - `true` or `undefined`: Use default animations
 * - `false` or `"disabled"`: Disable only root animations (children can still animate)
 * - `"disable-all"`: Disable all animations including children (cascades down)
 * - `object`: Custom animation configuration
 *   - Can include `state?: 'disabled' | 'disable-all' | boolean` to disable animations while customizing properties
 */
export type AnimationRoot<
  TConfig extends Record<string, any> = Record<string, any>,
> =
  | boolean
  | 'disabled'
  | 'disable-all'
  | (TConfig & { state?: 'disabled' | 'disable-all' | boolean });

export type AnimationRootDisableAll = Extract<AnimationRoot, 'disable-all'>;

/**
 * Animation value that can be a custom config
 * Used for granular animation control within a component
 */
export type AnimationValue<
  TConfig extends Record<string, any> = Record<string, any>,
> = TConfig;

export type LayoutTransition =
  | BaseAnimationBuilder
  | LayoutAnimationFunction
  | typeof BaseAnimationBuilder
  | undefined;

/**
 * Spring animation configuration
 */
export interface SpringAnimationConfig {
  type: 'spring';
  config?: WithSpringConfig;
}

/**
 * Timing animation configuration
 */
export interface TimingAnimationConfig {
  type: 'timing';
  config?: WithTimingConfig;
}

/**
 * Animation configuration for popup overlay components (Dialog, Select, Popover, Menu)
 * Supports both progress-based opacity animation and entering/exiting animations
 */
export type PopupOverlayAnimation = Animation<{
  /**
   * Opacity animation configuration (progress-based)
   * Takes effect for bottom-sheet/dialog presentation
   * @default [0, 1, 0] - opacity values for [idle, open, close] states
   */
  opacity?: AnimationValue<{
    /**
     * Opacity values [idle, open, close]
     * @default [0, 1, 0]
     */
    value?: [number, number, number];
  }>;
  /**
   * Takes effect for popover presentation
   * @default FadeIn with duration 200ms
   */
  entering?: EntryOrExitLayoutType;
  /**
   * Takes effect for popover presentation
   * @default FadeOut with duration 150ms
   */
  exiting?: EntryOrExitLayoutType;
}>;

/**
 * Animation configuration for popup dialog content components (Dialog, Select dialog presentation)
 * Supports opacity and scale animations
 */
export type PopupDialogContentAnimation = Animation<{
  /**
   * Custom Keyframe animation for entering transition
   * @default Keyframe with scale, and opacity (200ms)
   */
  entering?: EntryOrExitLayoutType;
  /**
   * Custom Keyframe animation for exiting transition
   * @default Keyframe mirroring entering animation (150ms)
   */
  exiting?: EntryOrExitLayoutType;
}>;

/**
 * Motion of popup content in the popover presentation (Popover, Select,
 * Menu). The content carries `data-ready`: `false` while it is measured and
 * placed, `true` once it is on screen, so the entrance is a CSS transition
 * between the two looks (`data-[ready=false]:scale-90` changes it).
 * - `undefined`: default motion: once placed, the content fades in, grows
 *   from 0.97 and slides in from the trigger over 200 ms (`ease-out`); on
 *   close it fades and slides back over 150 ms (`ease-out`)
 * - `false`: the content appears and disappears at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for the entrance and the exit, per-property timings for the
 *   entrance (`opacity`, `transform`), and `entering` / `exiting`: a timing
 *   for that direction only, or a preset that replaces the default
 *
 * @example
 * <Popover.Content animation={{ duration: 300, bounce: 0.2 }} />
 * <Popover.Content
 *   animation={{
 *     entering: { duration: 300, bounce: 0.5 },
 *     exiting: { duration: 150, easing: 'ease-in' },
 *   }}
 * />
 * <Popover.Content animation={{ entering: ZoomIn, exiting: ZoomOut }} />
 */
export type PopupPopoverContentAnimation =
  | false
  | (Motion &
      MotionProperties & {
        /**
         * A timing for the default entrance only, or a preset that replaces
         * it (played once the content is placed)
         */
        entering?: EntryOrExitLayoutType | Motion;
        /** A timing for the default exit only, or a preset that replaces it */
        exiting?: EntryOrExitLayoutType | Motion;
      });
