internal import UIKit

/// Where a toast sits in the stack, from its depth (0 = front), like heroui-native's interpolation:
/// each step back moves it away from the screen edge and shrinks it; past the visible toasts it
/// fades out.
struct ToastStackPosition {
  let translateY: CGFloat
  let scale: CGFloat
  let alpha: CGFloat

  /// `sign` is 1 for a top stack (back toasts move down) and -1 for a bottom one.
  init(depth: Int, maxVisible: Int, animation: ToastStackAnimation, sign: CGFloat) {
    let step = CGFloat(depth)
    translateY = CGFloat(animation.translateYStart + (animation.translateYEnd - animation.translateYStart) * Double(step)) * sign
    scale = CGFloat(animation.scaleStart + (animation.scaleEnd - animation.scaleStart) * Double(step))
    // [last visible, first hidden] = depths [maxVisible - 1, maxVisible], extended both ways.
    let fade = Double(depth - (maxVisible - 1))
    let opacity = animation.opacityStart + (animation.opacityEnd - animation.opacityStart) * fade
    alpha = CGFloat(min(max(opacity, 0), 1))
  }
}
