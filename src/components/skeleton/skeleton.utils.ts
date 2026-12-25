import type { ViewStyle } from 'react-native';
import colorKit from '../../helpers/external/utils/color-kit';
import {
  createGradientStyle,
  easeGradient,
} from '../../helpers/internal/utils';

/**
 * The shimmer's highlight as a native gradient: clear at both edges, the
 * color (with its own alpha) in the center, eased in and out so it has no
 * visible edge or peak line. The edges are the same color at zero alpha:
 * fading from `transparent` would mix another color in on the way.
 *
 * @param color - The highlight's color
 */
export function createHighlightStyle(color: string): ViewStyle {
  const peak = colorKit.setAlpha(color, colorKit.getAlpha(color)).hex();
  const clear = colorKit.setAlpha(color, 0).hex();

  const { colors, locations } = easeGradient({
    colorStops: {
      0: { color: clear },
      0.5: { color: peak },
      1: { color: clear },
    },
  });

  return createGradientStyle('to right', colors, locations);
}
