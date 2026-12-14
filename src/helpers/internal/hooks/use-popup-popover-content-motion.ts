import { useMemo } from 'react';
import type { ViewStyle } from 'react-native';
import {
  FadeOut,
  type EntryOrExitLayoutType,
  type ExitAnimationsValues,
} from 'react-native-reanimated';
import { useAnimationSettings } from '../contexts/animation-settings-context';
import type {
  Motion,
  MotionDefaults,
  MotionLayer,
  MotionRootAnimation,
} from '../motion/motion.types';
import {
  isMotion,
  layerMotion,
  mergeMotion,
  pickMotion,
} from '../motion/motion.utils';
import {
  animateTo,
  toWorkletMotion,
  withLayoutMotion,
  type WorkletMotion,
} from '../motion/motion.worklets';
import { useMotionTransition } from '../motion/use-motion-transition';
import type { PopupPopoverContentAnimation } from '../types/animation';

/**
 * Placement options for popover/select content
 */
export type PopoverContentPlacement = 'top' | 'bottom' | 'left' | 'right';

/** What the content's entrance animates with tuned timing */
export type PopupPopoverContentChannel = 'opacity' | 'transform';

/**
 * The entrance, a CSS transition from the `data-ready=false` look (the
 * content's CSS: transparent, scale 0.97) to the placed one. v1's
 * `Easing.out(Easing.ease)` is CSS `ease-out`.
 */
export const POPOVER_CONTENT_MOTION: MotionDefaults<PopupPopoverContentChannel> =
  {
    opacity: { duration: 200, easing: 'ease-out' },
    transform: { duration: 200, easing: 'ease-out' },
  };

/** The exit: fades and slides back toward the trigger */
const EXIT_MOTION: Motion = { duration: 150, easing: 'ease-out' };

/** Keys of `animation` that are not per-property timings */
const NON_PROPERTY_KEYS = new Set([
  'duration',
  'easing',
  'bounce',
  'delay',
  'entering',
  'exiting',
]);

/** Farthest the content slides in and out, in px */
const MAX_SLIDE_DISTANCE = 12;

/**
 * The axis and signed distance the content slides from: toward the trigger,
 * `offset` px at most `MAX_SLIDE_DISTANCE`.
 */
function getSlide(
  placement: PopoverContentPlacement,
  offset: number
): { axis: 'x' | 'y'; distance: number } {
  const distance = Math.min(offset, MAX_SLIDE_DISTANCE);
  switch (placement) {
    case 'top':
      return { axis: 'y', distance };
    case 'bottom':
      return { axis: 'y', distance: -distance };
    case 'left':
      return { axis: 'x', distance };
    case 'right':
      return { axis: 'x', distance: -distance };
  }
}

/**
 * The default exit as a layout animation worklet, so it runs a curve or a
 * spring with the same `Motion` as everything else.
 */
function createSlideFadeExit(
  axis: 'x' | 'y',
  distance: number,
  motion: WorkletMotion
) {
  return (_values: ExitAnimationsValues) => {
    'worklet';
    const translate =
      axis === 'y'
        ? {
            from: { translateY: 0 },
            to: { translateY: animateTo(motion, distance) },
          }
        : {
            from: { translateX: 0 },
            to: { translateX: animateTo(motion, distance) },
          };
    return {
      initialValues: { opacity: 1, transform: [translate.from] },
      animations: {
        opacity: animateTo(motion, 0),
        transform: [translate.to],
      },
    };
  };
}

/**
 * Motion of popup content in the popover presentation (Popover, Select,
 * Menu).
 *
 * The content mounts once, hidden, to be measured and placed; it carries
 * `data-ready` and its CSS gives the hidden look on `data-ready=false`. So
 * the default entrance is a CSS transition that starts when the content is
 * placed, and className can restyle it. The slide toward the trigger depends
 * on `offset`, so the part owns it (`motionLayer.resolve`); it comes before
 * the className transform, which keeps the transform's shape in both states.
 *
 * `entering` / `exiting` take a timing for one direction (`entering` times
 * the CSS entrance, `exiting` the default exit) or a preset. A custom
 * `entering` preset has to play on mount, so then the caller mounts the
 * visible content only once a hidden copy has been placed
 * (`isCustomEntering`).
 */
export function usePopupPopoverContentMotion(options: {
  placement: PopoverContentPlacement;
  offset: number;
  animation: PopupPopoverContentAnimation | undefined;
  /** Whether the content is measured and placed on screen */
  isReady: boolean;
  /** The part's tuned timings, when they differ from the entrance's */
  defaults?: MotionDefaults<PopupPopoverContentChannel>;
  /** Static library styles of the content, see {@link MotionLayer.base} */
  base?: ViewStyle;
  /**
   * Whether the content's transitions are still its entrance, so a timing
   * in `entering` applies (Menu: until a sub-menu opens, after which the
   * transform runs the scale behind it)
   * @default true
   */
  isEntrance?: boolean;
}) {
  const {
    placement,
    offset,
    animation,
    isReady,
    defaults = POPOVER_CONTENT_MOTION,
    base,
    isEntrance = true,
  } = options;

  const { isAllAnimationsDisabled } = useAnimationSettings();

  const isOff = isAllAnimationsDisabled || animation === false;
  const custom = typeof animation === 'object' ? animation : undefined;
  const topLevel = custom ? pickMotion(custom) : undefined;

  // Each direction takes a timing (for the default) or a preset
  const ownEntering = custom?.entering;
  const ownExiting = custom?.exiting;
  const enteringMotion = isMotion(ownEntering) ? ownEntering : undefined;
  const enteringPreset = isMotion(ownEntering) ? undefined : ownEntering;
  const exitingMotion = isMotion(ownExiting) ? ownExiting : undefined;
  const exitingPreset = isMotion(ownExiting) ? undefined : ownExiting;

  const exitTiming = layerMotion(topLevel, exitingMotion);
  const exitTimingKey = exitTiming ? JSON.stringify(exitTiming) : '';

  const { axis, distance } = getSlide(placement, offset);

  /**
   * The entrance's timing: default ← top level ← `entering` ← per-property
   * keys, so `entering` replaces the top level for the entrance only.
   */
  let entranceAnimation = animation as MotionRootAnimation | undefined;
  if (custom && enteringMotion && isEntrance) {
    const properties = Object.fromEntries(
      Object.entries(custom).filter(([key]) => !NON_PROPERTY_KEYS.has(key))
    );
    entranceAnimation = {
      ...properties,
      ...layerMotion(topLevel, enteringMotion),
    } as MotionRootAnimation;
  }

  const transition = useMotionTransition({
    animation: entranceAnimation,
    defaults,
    isAllAnimationsDisabled,
  });

  const motionLayer = useMemo<MotionLayer>(
    () => ({
      base,
      transition,
      resolve: () => ({
        transform: [
          axis === 'y'
            ? { translateY: isReady ? 0 : distance }
            : { translateX: isReady ? 0 : distance },
        ],
      }),
    }),
    [base, transition, axis, distance, isReady]
  );

  const exitMotion = useMemo(
    () => mergeMotion(EXIT_MOTION, exitTiming),
    // `exitTimingKey` captures `exitTiming`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [exitTimingKey]
  );

  const exiting = useMemo<EntryOrExitLayoutType | undefined>(() => {
    if (isOff) {
      return undefined;
    }
    return (
      exitingPreset ??
      createSlideFadeExit(axis, distance, toWorkletMotion(exitMotion))
    );
  }, [isOff, exitingPreset, axis, distance, exitMotion]);

  /** A plain fade with the exit's timing (Menu, while a sub-menu is open) */
  const fadeExiting = useMemo<EntryOrExitLayoutType | undefined>(
    () =>
      isOff
        ? undefined
        : withLayoutMotion(FadeOut.createInstance(), exitMotion),
    [isOff, exitMotion]
  );

  return {
    motionLayer,
    /** A custom `entering` preset replaces the CSS entrance */
    isCustomEntering: enteringPreset !== undefined,
    entering: isOff ? undefined : enteringPreset,
    exiting,
    fadeExiting,
  };
}
