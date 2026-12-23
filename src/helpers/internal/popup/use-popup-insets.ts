import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface PopupInsets {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

/**
 * The screen-edge insets of anchored content: each side the app gives, and
 * for the others the component's default plus the safe area. So
 * `insets={{ bottom: 90 }}` (a tab bar) keeps the content clear of the
 * notch and the sides.
 */
export function usePopupInsets(
  insets: PopupInsets | undefined,
  defaults: Required<PopupInsets>
): Required<PopupInsets> {
  const safeArea = useSafeAreaInsets();
  const top = insets?.top;
  const bottom = insets?.bottom;
  const left = insets?.left;
  const right = insets?.right;

  return useMemo(
    () => ({
      top: top ?? defaults.top + safeArea.top,
      bottom: bottom ?? defaults.bottom + safeArea.bottom,
      left: left ?? defaults.left + safeArea.left,
      right: right ?? defaults.right + safeArea.right,
    }),
    [top, bottom, left, right, defaults, safeArea]
  );
}
