import {
  cubicBezier,
  FadeIn,
  FadeOut,
  FlipInXDown,
  FlipOutXDown,
  type CSSAnimationKeyframes,
  type EntryOrExitLayoutType,
} from 'react-native-reanimated';
import {
  EASE_IN_OUT_QUAD,
  withLayoutMotion,
  type Motion,
  type MotionLoopDefault,
  type MotionPresenceDefault,
  type MotionPresenceDefaults,
} from '../../helpers/internal/motion';

/**
 * Display names for InputOTP components
 */
export const DISPLAY_NAME = {
  ROOT: 'HeroUINative.InputOTP.Root',
  GROUP: 'HeroUINative.InputOTP.Group',
  SLOT: 'HeroUINative.InputOTP.Slot',
  SLOT_BACKGROUND: 'HeroUINative.InputOTP.SlotBackground',
  SLOT_PLACEHOLDER: 'HeroUINative.InputOTP.SlotPlaceholder',
  SLOT_VALUE: 'HeroUINative.InputOTP.SlotValue',
  SLOT_CARET: 'HeroUINative.InputOTP.SlotCaret',
  SEPARATOR: 'HeroUINative.InputOTP.Separator',
};

// Share the finished worklet across digits. Custom timings still get a fresh
// builder because applying motion mutates the preset.
function digitFlip(
  create: () => FlipInXDown | FlipOutXDown,
  motion: Motion
): MotionPresenceDefault {
  let defaultFlip: EntryOrExitLayoutType | undefined;

  return {
    motion,
    build(timing) {
      if (timing !== motion) return withLayoutMotion(create(), timing);

      defaultFlip ??= withLayoutMotion(create(), motion).build();
      return defaultFlip;
    },
  };
}

export const SLOT_VALUE_PRESENCE: MotionPresenceDefaults = {
  entering: digitFlip(() => FlipInXDown.createInstance(), {
    duration: 250,
    easing: cubicBezier(0, 0.75, 0.5, 0.9),
  }),
  exiting: digitFlip(() => FlipOutXDown.createInstance(), {
    duration: 250,
    easing: cubicBezier(0.6, 0.1, 0.4, 0.8),
  }),
};

/**
 * SlotValue: a short fade around the flip. Not configurable: it follows the
 * flip on and off.
 */
export const SLOT_VALUE_FADE_IN = FadeIn.duration(250).build();
export const SLOT_VALUE_FADE_OUT = FadeOut.duration(100).build();

/**
 * SlotCaret: fades out and shrinks from 18 to 16 px, then back. `scaleY`
 * instead of v1's `height`, so no layout runs per frame.
 */
export const CARET_KEYFRAMES: CSSAnimationKeyframes = {
  from: { opacity: 1, transform: [{ scaleY: 1 }] },
  to: { opacity: 0, transform: [{ scaleY: 16 / 18 }] },
};

/** v1's 500 ms each way, on `withTiming`'s default curve */
export const CARET_LOOP: MotionLoopDefault = {
  motion: { duration: 500, easing: EASE_IN_OUT_QUAD },
  direction: 'alternate',
};
