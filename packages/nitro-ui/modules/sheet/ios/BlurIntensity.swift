internal import UIKit

/// Holds a `UIVisualEffectView`'s blur part way with a paused animator, which is how UIKit gives a
/// blur an intensity. UIKit throws if a paused animator is released, so this stops it when it is
/// released, on the main thread (a view can be released from the JS thread).
final class BlurIntensity {
  private let animator: UIViewPropertyAnimator

  /// `intensity` is 0 (no blur) to 1 (the style's full blur).
  init(view: UIVisualEffectView, style: UIBlurEffect.Style, intensity: CGFloat) {
    view.effect = nil
    animator = UIViewPropertyAnimator(duration: 1, curve: .linear) {
      view.effect = UIBlurEffect(style: style)
    }
    animator.pausesOnCompletion = true
    animator.fractionComplete = min(max(intensity, 0), 1)
  }

  deinit {
    let animator = animator
    if Thread.isMainThread {
      Self.stop(animator)
    } else {
      DispatchQueue.main.async { Self.stop(animator) }
    }
  }

  private static func stop(_ animator: UIViewPropertyAnimator) {
    guard animator.state == .active else { return }
    animator.stopAnimation(true)
  }
}
