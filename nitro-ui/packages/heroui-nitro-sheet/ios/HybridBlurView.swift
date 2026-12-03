internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// A `UIVisualEffectView` whose blur strength is set with `BlurIntensity` (as the sheet's `dimBlur` is).
final class HybridBlurView: HybridBlurViewSpec {
  typealias AllowedChildrenType = Never

  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let view: UIVisualEffectView = {
    let effectView = UIVisualEffectView(effect: nil)
    effectView.isUserInteractionEnabled = false
    return effectView
  }()

  private var blur: BlurIntensity?

  var blurStyle: String? { didSet { applyBlur() } }
  var intensity: Double = 1 { didSet { applyBlur() } }

  func dispose() {
    blur = nil
  }

  private func applyBlur() {
    blur = nil
    view.effect = nil
    guard let style = blurStyle.flatMap(SheetBlur.style(named:)) else { return }
    blur = BlurIntensity(view: view, style: style, intensity: CGFloat(intensity))
  }
}
