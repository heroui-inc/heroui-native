import { useEffect, useMemo, useRef } from 'react';
import {
  AnimationCurve,
  GestureRecognizerState,
  LongPressGestureRecognizer,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer';

type GestureRecognizers = NonNullable<ViewProps['gestureRecognizers']>;

export interface UsePressOptions {
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  isDisabled?: boolean;
  /** Scale while pressed. `false` turns the feedback off. Default 0.985 (heroui-native Button). */
  scale?: number | false;
}

const PRESS_IN_DURATION = 0.12;
const PRESS_OUT_DURATION = 0.2;

/**
 * NitroUI has no Pressable. A zero-duration long press gives press-in on touch
 * down (`Began`), press on lift (`Ended`), and cancel when the finger moves more
 * than `allowableMovement` (so scrolling a list does not fire `onPress`).
 *
 * Returns a stable recognizer list for the `gestureRecognizers` prop.
 */
export function usePress(options: UsePressOptions): GestureRecognizers | undefined {
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  const recognizers = useMemo((): GestureRecognizers => {
    // NitroUI 0.3.0 on iOS corrupts memory when a gesture callback throws (margelo/nitro-ui#925),
    // so app errors are reported to the dev error screen instead of crashing the app.
    const run = (callback: (() => void) | undefined) => {
      try {
        callback?.();
      } catch (error) {
        console.error(error);
      }
    };
    const press = new LongPressGestureRecognizer();
    press.minimumPressDuration = 0;
    // The press-in scale, stopped where it is when the press ends: a press cancelled right away (a
    // scroll taking the touch) would otherwise finish it after the release and stay scaled down.
    let pressIn: ReturnType<ViewRef['animate']> | undefined;
    press.onLongPress = (recognizer, view) => {
      const { onPress, onPressIn, onPressOut, scale = 0.985 } = latest.current;
      switch (recognizer.state) {
        case GestureRecognizerState.Began:
          if (scale !== false) {
            pressIn = view.animate(PRESS_IN_DURATION, AnimationCurve.EaseOut, () => view.setScale(scale, scale, 1));
            pressIn.startAnimation();
          }
          run(onPressIn);
          break;
        case GestureRecognizerState.Ended:
        case GestureRecognizerState.Cancelled:
        case GestureRecognizerState.Failed:
          pressIn?.stopAnimation(true);
          pressIn = undefined;
          if (scale !== false) {
            view.animateSpring(PRESS_OUT_DURATION, 1, () => view.setScale(1, 1, 1)).startAnimation();
          }
          run(onPressOut);
          if (recognizer.state === GestureRecognizerState.Ended) run(onPress);
          break;
      }
    };
    return [press];
  }, []);

  return options.isDisabled ? undefined : recognizers;
}
