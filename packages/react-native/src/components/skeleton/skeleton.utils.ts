import { Children, type ReactNode } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';
import colorKit from '../../helpers/external/utils/color-kit';
import {
  createGradientStyle,
  easeGradient,
} from '../../helpers/internal/utils';

/** The highlight's width, as a share of the window's */
export const HIGHLIGHT_RATIO = 0.5;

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

/**
 * How far behind the shared clock a skeleton's sweep runs, in cycles: the
 * time the highlight takes from the window's start edge to the skeleton's.
 * All skeletons then show their part of one highlight crossing the window.
 *
 * @param frame - The skeleton's position in the window
 * @param windowWidth - The window's width
 * @param isRTL - Whether the highlight starts at the right edge
 */
export function getSweepPhase(
  frame: { x: number; width: number },
  windowWidth: number,
  isRTL: boolean
): number {
  const start = isRTL ? windowWidth - (frame.x + frame.width) : frame.x;
  return start / (windowWidth * (1 + HIGHLIGHT_RATIO));
}

/**
 * The loaded content: a function child gets the data, once there is some.
 * `null` when nothing would show, so no empty view is left in the layout.
 */
export function resolveContent<TData>(
  children: ReactNode | ((data: NonNullable<TData>) => ReactNode),
  data: TData | undefined
): ReactNode {
  let content: ReactNode;
  if (typeof children !== 'function') {
    content = children;
  } else if (data !== undefined && data !== null) {
    content = children(data);
  }
  return content === '' || Children.toArray(content).length === 0
    ? null
    : content;
}

/** The styles that decide how tall a line of text is */
const LINE_HEIGHT_STYLES = [
  'fontFamily',
  'fontSize',
  'fontStyle',
  'fontWeight',
  'includeFontPadding',
  'lineHeight',
] as const;

/** Keeps only what decides a line's height, leaving margins and the like out */
export function pickLineStyle(style: TextStyle | undefined): TextStyle {
  return Object.fromEntries(
    LINE_HEIGHT_STYLES.filter((key) => style?.[key] !== undefined).map(
      (key) => [key, style?.[key]]
    )
  );
}

/** React Native's font size for text that sets none */
const DEFAULT_FONT_SIZE = 14;

/** A bar as tall as the letters look: a bit less than the font size */
const BAR_RATIO = 0.875;

/**
 * Height of the bar drawn in a line of text.
 *
 * @param style - The text's style
 * @param fontScale - How much the system's text size enlarges the text
 */
export function getBarHeight(
  style: TextStyle | undefined,
  fontScale: number
): number {
  return Math.round(
    (style?.fontSize ?? DEFAULT_FONT_SIZE) * BAR_RATIO * fontScale
  );
}

/** Where a line shorter than the text sits, from the text's alignment */
export function getLineAlignment(style: TextStyle | undefined): ViewStyle {
  switch (style?.textAlign as string | undefined) {
    case 'center':
      return { alignItems: 'center' };
    // React Native reads `right` as the end edge in both directions
    case 'right':
    case 'end':
      return { alignItems: 'flex-end' };
    default:
      return { alignItems: 'flex-start' };
  }
}
