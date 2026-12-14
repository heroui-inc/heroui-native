import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

/**
 * Props every default icon takes for its size. A component passes the app's
 * `iconProps.size` as `size`, its own default as `defaultSize`, and the app's
 * `iconProps.className` as `className`, which `withUniwind` resolves into
 * `style` (matching the part's data attributes).
 */
export interface IconSizeProps {
  /** Explicit size in pixels; wins over the class */
  size?: number;
  /** Size when neither `size` nor a size class is set */
  defaultSize?: number;
  /** The icon's class, resolved: `size-*`, `w-*` and `h-*` size it */
  style?: StyleProp<ViewStyle>;
}

/**
 * An icon's width and height: its `size` prop, else the size of its class
 * (`size-6`, or one of `w-*` / `h-*` for a square), else its default.
 */
export function resolveIconSize(
  size: number | undefined,
  style: StyleProp<ViewStyle>,
  defaultSize: number
): { width: number; height: number } {
  if (size !== undefined) {
    return { width: size, height: size };
  }
  const flat = StyleSheet.flatten(style) as ViewStyle | undefined;
  const width = typeof flat?.width === 'number' ? flat.width : undefined;
  const height = typeof flat?.height === 'number' ? flat.height : undefined;
  return {
    width: width ?? height ?? defaultSize,
    height: height ?? width ?? defaultSize,
  };
}
