import { useLayoutEffect, useState, type RefObject } from 'react';
import { AnimationCurve, type Animator, type ViewRef } from 'nitro-ui-renderer';
import {
  CARET_DURATION,
  CARET_HEIGHT,
  CARET_OPACITY,
  VALUE_ENTER_DURATION,
  VALUE_EXIT_DURATION,
} from './input-otp.constants';
import type { InputOTPSlotCaretAnimation } from './input-otp.types';

/**
 * The caret blink, like heroui-native's `withRepeat(withSequence(...))`: opacity and height go to
 * their low values and back, each half over `duration` ms, until the caret unmounts. Each half is
 * a native animation; its completion starts the next, so nothing runs in JS between them. Height
 * is a vertical scale, since the layout engine owns the frame.
 */
export function useInputOTPCaretBlink(
  ref: RefObject<ViewRef | null>,
  { animation, isDisabled }: { animation: InputOTPSlotCaretAnimation | undefined; isDisabled: boolean }
) {
  const config = typeof animation === 'object' ? animation : undefined;
  const [opacityLow, opacityHigh] = config?.opacity?.value ?? CARET_OPACITY;
  const [heightLow, heightHigh] = config?.height?.value ?? CARET_HEIGHT;
  const duration = config?.opacity?.duration ?? config?.height?.duration ?? CARET_DURATION;
  const isOff = isDisabled || animation === false || animation === 'disabled';

  useLayoutEffect(() => {
    const view = ref.current;
    if (!view) return;
    view.opacity = opacityHigh;
    view.setScale(1, 1, 1);
    if (isOff) return;
    let isRunning = true;
    let current: Animator | undefined;
    const half = (toLow: boolean) => {
      current = view.animate(duration / 1000, AnimationCurve.EaseInOut, () => {
        view.opacity = toLow ? opacityLow : opacityHigh;
        view.setScale(1, toLow ? heightLow / heightHigh : 1, 1);
      });
      current.addCompletion((finished) => {
        if (finished && isRunning) half(!toLow);
      });
      current.startAnimation();
    };
    half(true);
    return () => {
      isRunning = false;
      current?.stopAnimation(true);
    };
  }, [ref, isOff, duration, opacityLow, opacityHigh, heightLow, heightHigh]);
}

/**
 * The slot value's enter and exit, like heroui-native's fade plus `FlipInXDown`/`FlipOutXDown`: a
 * new character fades in and drops into place; a removed one fades out before it unmounts. NitroUI
 * has no 3D flip, so the drop is a short slide with a vertical scale. Returns the character to
 * render, which stays while it animates out.
 */
export function useInputOTPValuePresence(
  ref: RefObject<ViewRef | null>,
  { char, isDisabled }: { char: string; isDisabled: boolean }
) {
  const [shown, setShown] = useState(char);
  // A new character replaces the shown one right away; an empty one waits for the exit.
  if (char !== '' && char !== shown) setShown(char);

  useLayoutEffect(() => {
    const view = ref.current;
    if (!view || char === '') return;
    if (isDisabled) {
      view.opacity = 1;
      return;
    }
    view.opacity = 0;
    view.setTranslation(0, -6, 0);
    view.setScale(1, 0.4, 1);
    const enter = view.animate(VALUE_ENTER_DURATION / 1000, AnimationCurve.EaseOut, () => {
      view.opacity = 1;
      view.setTranslation(0, 0, 0);
      view.setScale(1, 1, 1);
    });
    enter.startAnimation();
    return () => enter.stopAnimation(true);
  }, [ref, char, isDisabled]);

  useLayoutEffect(() => {
    const view = ref.current;
    if (char !== '' || shown === '') return;
    if (!view || isDisabled) {
      setShown('');
      return;
    }
    const exit = view.animate(VALUE_EXIT_DURATION / 1000, AnimationCurve.EaseIn, () => {
      view.opacity = 0;
      view.setTranslation(0, 4, 0);
    });
    // A character typed before the exit ends stops it (this effect re-runs), so it stays shown.
    exit.addCompletion((finished) => {
      if (finished) setShown('');
    });
    exit.startAnimation();
    return () => exit.stopAnimation(true);
  }, [ref, char, shown, isDisabled]);

  return shown;
}
