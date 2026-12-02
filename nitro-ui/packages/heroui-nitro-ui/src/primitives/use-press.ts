import { useEffect, useMemo, useRef } from 'react';
import {
  AnimationCurve,
  GestureRecognizerState,
  LongPressGestureRecognizer,
  type ViewProps,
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
    const press = new LongPressGestureRecognizer();
    press.minimumPressDuration = 0;
    press.onLongPress = (recognizer, view) => {
      const { onPress, onPressIn, onPressOut, scale = 0.985 } = latest.current;
      switch (recognizer.state) {
        case GestureRecognizerState.Began:
          if (scale !== false) {
            view.animate(PRESS_IN_DURATION, AnimationCurve.EaseOut, () => view.setScale(scale, scale, 1)).startAnimation();
          }
          onPressIn?.();
          break;
        case GestureRecognizerState.Ended:
        case GestureRecognizerState.Cancelled:
        case GestureRecognizerState.Failed:
          if (scale !== false) {
            view.animateSpring(PRESS_OUT_DURATION, 1, () => view.setScale(1, 1, 1)).startAnimation();
          }
          onPressOut?.();
          if (recognizer.state === GestureRecognizerState.Ended) onPress?.();
          break;
      }
    };
    return [press];
  }, []);

  return options.isDisabled ? undefined : recognizers;
}
