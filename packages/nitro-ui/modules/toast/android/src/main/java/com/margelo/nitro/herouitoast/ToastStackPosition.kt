package com.margelo.nitro.herouitoast

/**
 * Where a toast sits in the stack, from its depth (0 = front), like heroui-native's interpolation:
 * each step back moves it away from the screen edge (in dp) and shrinks it; past the visible
 * toasts it fades out. `sign` is 1 for a top stack and -1 for a bottom one.
 */
internal class ToastStackPosition(depth: Int, maxVisible: Int, animation: ToastStackAnimation, sign: Float) {
  val translateY: Float =
    ((animation.translateYStart + (animation.translateYEnd - animation.translateYStart) * depth) * sign).toFloat()
  val scale: Float = (animation.scaleStart + (animation.scaleEnd - animation.scaleStart) * depth).toFloat()
  val alpha: Float

  init {
    // [last visible, first hidden] = depths [maxVisible - 1, maxVisible], extended both ways.
    val fade = (depth - (maxVisible - 1)).toDouble()
    val opacity = animation.opacityStart + (animation.opacityEnd - animation.opacityStart) * fade
    alpha = opacity.coerceIn(0.0, 1.0).toFloat()
  }
}
