import type { ViewStyle } from 'react-native';

/**
 * Properties every Motion part transitions by default: they only repaint,
 * so animating them never re-lays out the screen. A state class that changes
 * any of them (`data-[selected=true]:border-success`) animates with no
 * `animation` prop.
 */
export const VISUAL_PROPERTIES = [
  // Color
  'backgroundColor',
  'borderColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'borderStartColor',
  'borderEndColor',
  'borderBlockColor',
  'borderBlockStartColor',
  'borderBlockEndColor',
  'outlineColor',
  'shadowColor',
  // Opacity, transform, filter
  'opacity',
  'transform',
  'filter',
  // Corners
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'borderTopStartRadius',
  'borderTopEndRadius',
  'borderBottomStartRadius',
  'borderBottomEndRadius',
  'borderStartStartRadius',
  'borderStartEndRadius',
  'borderEndStartRadius',
  'borderEndEndRadius',
  // Outline and shadow (drawn outside the layout)
  'outlineWidth',
  'outlineOffset',
  'shadowOpacity',
  'shadowRadius',
  'shadowOffset',
  'boxShadow',
  'elevation',
] as const satisfies readonly (keyof ViewStyle)[];

/**
 * Properties a part animates only when `animation` names them: changing them
 * re-lays out the view and its siblings on every frame.
 */
export const LAYOUT_PROPERTIES = [
  'width',
  'height',
  'minWidth',
  'minHeight',
  'maxWidth',
  'maxHeight',
  'top',
  'right',
  'bottom',
  'left',
  'start',
  'end',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'marginStart',
  'marginEnd',
  'marginHorizontal',
  'marginVertical',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'paddingStart',
  'paddingEnd',
  'paddingHorizontal',
  'paddingVertical',
  'rowGap',
  'columnGap',
  'borderWidth',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderStartWidth',
  'borderEndWidth',
] as const satisfies readonly (keyof ViewStyle)[];

/** A property that animates by default */
export type MotionVisualProperty = (typeof VISUAL_PROPERTIES)[number];

/** A property that animates only when `animation` names it */
export type MotionLayoutProperty = (typeof LAYOUT_PROPERTIES)[number];
