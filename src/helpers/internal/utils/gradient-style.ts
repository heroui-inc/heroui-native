import { Platform, type ViewStyle } from 'react-native';

/**
 * Style key used to draw native gradients.
 *
 * React Native 0.87 made `backgroundImage` stable. Older supported versions
 * (0.81 - 0.86) only accept the `experimental_backgroundImage` key, so the
 * key is resolved once from the running React Native version.
 *
 * `Platform.constants` is undefined on react-native-web, so the lookup is
 * guarded to keep the package importable there.
 *
 * @see https://reactnative.dev/docs/view-style-props#backgroundimage
 */
const { major: RN_MAJOR = 0, minor: RN_MINOR = 0 } =
  Platform.constants?.reactNativeVersion ?? {};

export const BACKGROUND_IMAGE_STYLE_KEY =
  RN_MAJOR > 0 || RN_MINOR >= 87
    ? 'backgroundImage'
    : 'experimental_backgroundImage';

export type GradientDirection = 'to bottom' | 'to top' | 'to right' | 'to left';

/**
 * Builds a `linear-gradient` background image style from color stops.
 * Uses `backgroundImage` on React Native 0.87+ and
 * `experimental_backgroundImage` on older versions.
 *
 * @param direction - CSS gradient direction, from the first stop to the last
 * @param colors - Gradient colors
 * @param locations - Gradient stop locations in the 0-1 range
 * @returns A view style that draws the gradient
 * @see https://reactnative.dev/docs/view-style-props#backgroundimage
 */
export function createGradientStyle(
  direction: GradientDirection,
  colors: readonly string[],
  locations: readonly number[]
): ViewStyle {
  const colorStops = colors.map((stopColor, index) => ({
    color: stopColor,
    positions: [`${(locations[index] ?? 0) * 100}%`],
  }));

  return {
    [BACKGROUND_IMAGE_STYLE_KEY]: [
      { type: 'linear-gradient', direction, colorStops },
    ],
  } as ViewStyle;
}
