import type { ViewStyle } from 'react-native';
import type { Motion } from './motion.types';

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

/**
 * Per-property timing in `animation`, one key per animatable style
 * property. Written out (not a mapped type) so each key shows its
 * documentation in autocomplete.
 */
export interface MotionPropertyTimings {
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  backgroundColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderTopColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderRightColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderBottomColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderLeftColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderStartColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderEndColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderBlockColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderBlockStartColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderBlockEndColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  outlineColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  shadowColor?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  opacity?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  transform?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  filter?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderTopLeftRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderTopRightRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderBottomLeftRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderBottomRightRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderTopStartRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderTopEndRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderBottomStartRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderBottomEndRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderStartStartRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderStartEndRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderEndStartRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  borderEndEndRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  outlineWidth?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  outlineOffset?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  shadowOpacity?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  shadowRadius?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  shadowOffset?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  boxShadow?: Motion | false;
  /**
   * Timing of this property's changes (`false`: instant). A part animates
   * the properties its own states change; for any other, set the value in
   * className, in the base state too (`border-transparent
   * data-[selected=true]:border-success`), or this timing has no effect.
   */
  elevation?: Motion | false;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  width?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  height?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  minWidth?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  minHeight?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  maxWidth?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  maxHeight?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  top?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  right?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  bottom?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  left?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  start?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  end?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  margin?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  marginTop?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  marginRight?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  marginBottom?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  marginLeft?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  marginStart?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  marginEnd?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  marginHorizontal?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  marginVertical?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  padding?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  paddingTop?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  paddingRight?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  paddingBottom?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  paddingLeft?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  paddingStart?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  paddingEnd?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  paddingHorizontal?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  paddingVertical?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  rowGap?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  columnGap?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  borderWidth?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  borderTopWidth?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  borderRightWidth?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  borderBottomWidth?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  borderLeftWidth?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  borderStartWidth?: Motion | boolean;
  /**
   * Layout property: it changes instantly unless named here (`true`: the
   * part's timing, or a timing of its own). Set the value in className, in
   * the base state too, or this has no effect.
   */
  borderEndWidth?: Motion | boolean;
}

/** Fails to compile when the interface and the two lists drift apart */
type SameKeys<A, B> = [A] extends [B]
  ? [B] extends [A]
    ? true
    : false
  : false;
type ExpectTrue<T extends true> = T;
export type MotionPropertyTimingsInSync = ExpectTrue<
  SameKeys<
    keyof MotionPropertyTimings,
    MotionVisualProperty | MotionLayoutProperty
  >
>;
