/**
 * How a toast moves as it goes back in the stack, like heroui-native's `animation` values. Each
 * pair is [front, one step back]; deeper toasts continue the same step. Durations in seconds.
 */
export interface ToastStackAnimation {
  /** Opacity [last visible, first hidden]: toasts past `maxVisibleToasts` fade out. @default [1, 0] */
  opacityStart: number
  opacityEnd: number
  opacityDuration: number
  /** Vertical offset in points [front, one back], away from the screen edge. @default [0, 10] */
  translateYStart: number
  translateYEnd: number
  translateYDuration: number
  /** Scale [front, one back]. @default [1, 0.97] */
  scaleStart: number
  scaleEnd: number
  scaleDuration: number
}
