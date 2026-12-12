import { useMemo } from 'react';
import type { EntryOrExitLayoutType } from 'react-native-reanimated';
import type {
  Motion,
  MotionPresenceAnimation,
  MotionPresenceResolved,
} from './motion.types';
import { isMotion, mergeMotion, pickMotion } from './motion.utils';
import {
  withLayoutMotion,
  type LayoutAnimationBuilder,
} from './motion.worklets';

type AnyLayoutBuilder = LayoutAnimationBuilder<any>;

/**
 * A part's default layout animation and its timing: either a preset,
 * created fresh per use (builders change in place) and timed with
 * `withLayoutMotion`, or an animation built from the resolved timing (a
 * worklet, for looks no preset has).
 */
export type MotionPresenceDefault =
  | { create: () => AnyLayoutBuilder; motion: Motion }
  | { build: (motion: Motion) => EntryOrExitLayoutType; motion: Motion };

export interface MotionPresenceDefaults {
  entering?: MotionPresenceDefault;
  exiting?: MotionPresenceDefault;
  layout?: MotionPresenceDefault;
}

/**
 * Resolves the layout animations of a part that mounts and unmounts.
 *
 * - Motion off (`false`, the global setting, Reduce Motion or a
 *   `'disable-all'` ancestor): none, so the part appears and disappears at
 *   once.
 * - A preset passed in `animation` (`entering: ZoomIn`) is used as is, with
 *   its own timing.
 * - Otherwise the part's default preset, timed by its default ← the
 *   top-level timing of `animation` ← a timing passed for that key
 *   (`entering: { duration: 300, bounce: 0.3 }`).
 */
export function useMotionPresence(options: {
  animation: MotionPresenceAnimation | undefined;
  defaults: MotionPresenceDefaults;
  isAllAnimationsDisabled: boolean;
}): MotionPresenceResolved {
  const { animation, defaults, isAllAnimationsDisabled } = options;

  const isOff = isAllAnimationsDisabled || animation === false;
  const custom = typeof animation === 'object' ? animation : undefined;
  const topLevel = custom ? pickMotion(custom) : undefined;
  const topLevelKey = topLevel ? JSON.stringify(topLevel) : '';

  const entering = custom?.entering;
  const exiting = custom?.exiting;
  const layout = custom?.layout;

  // A timing per key is a new object on every render: its values are its
  // identity. Presets are compared by reference.
  const timingKey = [entering, exiting, layout]
    .map((value) => (isMotion(value) ? JSON.stringify(value) : ''))
    .join('|');
  const enteringPreset = isMotion(entering) ? undefined : entering;
  const exitingPreset = isMotion(exiting) ? undefined : exiting;
  const layoutPreset = isMotion(layout) ? undefined : layout;

  return useMemo(() => {
    if (isOff) {
      return {};
    }
    const resolve = (
      own: unknown,
      fallback: MotionPresenceDefault | undefined
    ) => {
      if (own !== undefined && !isMotion(own)) {
        return own;
      }
      if (!fallback) {
        return undefined;
      }
      const motion = mergeMotion(
        mergeMotion(fallback.motion, topLevel),
        isMotion(own) ? own : undefined
      );
      return 'build' in fallback
        ? fallback.build(motion)
        : withLayoutMotion(fallback.create(), motion);
    };
    return {
      entering: resolve(entering, defaults.entering) as
        | EntryOrExitLayoutType
        | undefined,
      exiting: resolve(exiting, defaults.exiting) as
        | EntryOrExitLayoutType
        | undefined,
      layout: resolve(
        layout,
        defaults.layout
      ) as MotionPresenceResolved['layout'],
    };
    // `topLevelKey` captures `topLevel`; `timingKey` the timings per key,
    // so only presets are compared by identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isOff,
    topLevelKey,
    timingKey,
    enteringPreset,
    exitingPreset,
    layoutPreset,
    defaults,
  ]);
}
