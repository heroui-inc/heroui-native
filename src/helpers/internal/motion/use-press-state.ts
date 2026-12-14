import { useCallback, useState } from 'react';
import type {
  GestureResponderEvent,
  PressableStateCallbackType,
} from 'react-native';
import type { MotionPressableStyle, MotionStyle } from './motion.types';

/**
 * Pressed state as React state, for `data-pressed` on Motion components.
 *
 * Returns press handlers that keep calling the caller's own `onPressIn` /
 * `onPressOut`.
 */
export function usePressState(options: {
  onPressIn?: ((event: GestureResponderEvent) => void) | null;
  onPressOut?: ((event: GestureResponderEvent) => void) | null;
}) {
  const { onPressIn, onPressOut } = options;
  const [isPressed, setIsPressed] = useState(false);

  const handlePressIn = useCallback(
    (event: GestureResponderEvent) => {
      setIsPressed(true);
      onPressIn?.(event);
    },
    [onPressIn]
  );

  const handlePressOut = useCallback(
    (event: GestureResponderEvent) => {
      setIsPressed(false);
      onPressOut?.(event);
    },
    [onPressOut]
  );

  return { isPressed, handlePressIn, handlePressOut };
}

/**
 * Resolves a Pressable function style with our own pressed state.
 *
 * Motion components resolve `className` through `withUniwind`, which merges
 * `[classStyle, style]`; a function inside that array would break. Calling it
 * here keeps `style={({ pressed }) => …}` working.
 */
export function resolvePressableStyle(
  style: MotionPressableStyle | undefined,
  isPressed: boolean
): MotionStyle {
  if (typeof style === 'function') {
    return style({ pressed: isPressed } as PressableStateCallbackType);
  }
  return style;
}
