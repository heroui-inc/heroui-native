import { useMemo } from 'react';
import type { EntryOrExitLayoutType } from 'react-native-reanimated';
import type {
  Motion,
  MotionPresence,
  MotionPresenceAnimation,
} from './motion.types';
import { mergeMotion, pickMotion } from './motion.utils';
import {
  withLayoutMotion,
  type LayoutAnimationBuilder,
} from './motion.worklets';

type AnyLayoutBuilder = LayoutAnimationBuilder<any>;

/**
 * A part's default layout animation: a fresh preset instance (builders
 * change in place, so it is created per use) and its timing.
 */
export interface MotionPresenceDefault {
  create: () => AnyLayoutBuilder;
  motion: Motion;
}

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
 *   top-level timing of `animation`.
 */
export function useMotionPresence(options: {
  animation: MotionPresenceAnimation | undefined;
  defaults: MotionPresenceDefaults;
  isAllAnimationsDisabled: boolean;
}): MotionPresence {
  const { animation, defaults, isAllAnimationsDisabled } = options;

  const isOff = isAllAnimationsDisabled || animation === false;
  const custom = typeof animation === 'object' ? animation : undefined;
  const topLevel = custom ? pickMotion(custom) : undefined;
  const topLevelKey = topLevel ? JSON.stringify(topLevel) : '';

  const entering = custom?.entering;
  const exiting = custom?.exiting;
  const layout = custom?.layout;

  return useMemo(() => {
    if (isOff) {
      return {};
    }
    const resolve = (
      own: unknown,
      fallback: MotionPresenceDefault | undefined
    ) => {
      if (own !== undefined) {
        return own;
      }
      if (!fallback) {
        return undefined;
      }
      return withLayoutMotion(
        fallback.create(),
        mergeMotion(fallback.motion, topLevel)
      );
    };
    return {
      entering: resolve(entering, defaults.entering) as
        | EntryOrExitLayoutType
        | undefined,
      exiting: resolve(exiting, defaults.exiting) as
        | EntryOrExitLayoutType
        | undefined,
      layout: resolve(layout, defaults.layout) as MotionPresence['layout'],
    };
    // `topLevelKey` captures `topLevel`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOff, topLevelKey, entering, exiting, layout, defaults]);
}
