import { useMemo } from 'react';
import type { ViewStyle } from 'react-native';
import { useAnimationSettings } from '../contexts/animation-settings-context';
import type {
  Motion,
  MotionDefaults,
  MotionProperties,
  MotionRootAnimation,
} from '../motion/motion.types';
import {
  layerMotion,
  pickMotion,
  resolveChannelTimings,
} from '../motion/motion.utils';
import { useMotionTransition } from '../motion/use-motion-transition';

/** What a popup part animates as it appears and disappears */
export type PopupPresenceChannel = 'opacity' | 'transform';

/**
 * Motion of a popup part that appears and disappears (content, overlay).
 * The part carries `data-open`: its hidden look is `data-[open=false]`, its
 * shown look `data-[open=true]`, and it transitions between the two. So a
 * close can be reversed, and className decides both looks.
 * - `undefined`: the part's default timing
 * - `false`: the part appears and disappears at once
 * - object: `{ duration, easing }` (a curve) or `{ duration, bounce }` (a
 *   spring) for both directions, per-property timings (`opacity`,
 *   `transform`), and `entering` / `exiting`: a timing for one direction
 *
 * @example
 * <Popover.Content animation={{ duration: 300, bounce: 0.2 }} />
 *
 * @example
 * <Popover.Content animation={{ exiting: { duration: 100 } }} />
 */
export type PopupPresenceAnimation =
  | false
  | (Motion &
      MotionProperties & {
        /** A timing for the entrance only */
        entering?: Motion;
        /** A timing for the exit only */
        exiting?: Motion;
      });

/** Keys of `animation` that are not per-property timings */
const NON_PROPERTY_KEYS = new Set([
  'duration',
  'easing',
  'bounce',
  'delay',
  'entering',
  'exiting',
]);

/** Time added to the exit before the part unmounts, so its last frame shows */
const EXIT_SLACK = 30;

/**
 * Content of an anchored popup: it fades in and grows from its trigger
 * with a light spring, and leaves faster than it came.
 */
export const POPUP_CONTENT_ENTER: MotionDefaults<PopupPresenceChannel> = {
  opacity: { duration: 150, easing: 'ease-out' },
  transform: { duration: 300, bounce: 0.1 },
};

export const POPUP_CONTENT_EXIT: MotionDefaults<PopupPresenceChannel> = {
  opacity: { duration: 150, easing: 'ease-out' },
  transform: { duration: 150, easing: 'ease-out' },
};

/** Overlay: a fade, 200 ms in and 150 ms out as before */
export const POPUP_OVERLAY_ENTER: MotionDefaults<PopupPresenceChannel> = {
  opacity: { duration: 200, easing: 'ease-in-out' },
  transform: { duration: 200, easing: 'ease-in-out' },
};

export const POPUP_OVERLAY_EXIT: MotionDefaults<PopupPresenceChannel> = {
  opacity: { duration: 150, easing: 'ease-in-out' },
  transform: { duration: 150, easing: 'ease-in-out' },
};

/**
 * Resolves the transition of a part that appears and disappears. CSS
 * transitions take the timing of the state they move into, so the part gets
 * the entrance's timing while the popup opens and the exit's while it
 * closes.
 *
 * `exitDuration` is how long the exit runs (0 with motion off): Reanimated
 * reports no end of a CSS transition, so the popup unmounts its content
 * after this time.
 */
export function usePopupPresenceMotion(options: {
  animation: PopupPresenceAnimation | undefined;
  enterDefaults: MotionDefaults<PopupPresenceChannel>;
  exitDefaults: MotionDefaults<PopupPresenceChannel>;
  /** Whether the popup is opening or open */
  isEntering: boolean;
}): { transition: ViewStyle; exitDuration: number } {
  const { animation, enterDefaults, exitDefaults, isEntering } = options;

  const isAllAnimationsDisabled =
    useAnimationSettings()?.isAllAnimationsDisabled ?? false;
  const isOff = isAllAnimationsDisabled || animation === false;

  const custom = typeof animation === 'object' ? animation : undefined;
  const animationKey = custom ? JSON.stringify(custom) : '';

  const [enterAnimation, exitAnimation] = useMemo(() => {
    if (!custom) {
      return [undefined, undefined];
    }
    const topLevel = pickMotion(custom);
    const properties = Object.fromEntries(
      Object.entries(custom).filter(([key]) => !NON_PROPERTY_KEYS.has(key))
    );
    return [
      { ...properties, ...layerMotion(topLevel, custom.entering) },
      { ...properties, ...layerMotion(topLevel, custom.exiting) },
    ] as (Motion & MotionProperties)[];
    // `animationKey` captures `custom`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animationKey]);

  const enterTransition = useMotionTransition({
    animation: (animation === false
      ? false
      : enterAnimation) as MotionRootAnimation,
    defaults: enterDefaults,
    isAllAnimationsDisabled,
  });

  const exitTransition = useMotionTransition({
    animation: (animation === false
      ? false
      : exitAnimation) as MotionRootAnimation,
    defaults: exitDefaults,
    isAllAnimationsDisabled,
  });

  const exitDuration = useMemo(() => {
    if (isOff) {
      return 0;
    }
    const channels = Object.keys(exitDefaults);
    const longest = resolveChannelTimings(exitDefaults, exitAnimation)
      .filter((timing) => channels.includes(timing.property))
      .reduce(
        (max, timing) => Math.max(max, timing.duration + timing.delay),
        0
      );
    return longest > 0 ? longest + EXIT_SLACK : 0;
  }, [isOff, exitDefaults, exitAnimation]);

  return {
    transition: isEntering ? enterTransition : exitTransition,
    exitDuration,
  };
}
