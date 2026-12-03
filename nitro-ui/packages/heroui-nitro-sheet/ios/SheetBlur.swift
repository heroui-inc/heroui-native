internal import UIKit

/// `dimBlur` on iOS: a blur behind the sheet's own dimming view, in the window just
/// below the presentation's container. The system dim stays, so taps outside still dismiss.
/// `dimOpacity` sets the blur's intensity; its alpha follows how far the sheet is open.
final class SheetBlur {
  private var effectView: UIVisualEffectView?
  private var animator: UIViewPropertyAnimator?

  /// Puts the blur under `container` (the presentation's container view). Does nothing without a style.
  func install(below container: UIView, style: String?, intensity: CGFloat) {
    remove()
    guard let style = style.flatMap(Self.style(named:)), let superview = container.superview else { return }
    let effectView = UIVisualEffectView(effect: nil)
    effectView.frame = superview.bounds
    effectView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    effectView.isUserInteractionEnabled = false
    effectView.alpha = 0
    superview.insertSubview(effectView, belowSubview: container)
    // A paused animator holds the blur part way, which is how UIKit gives a blur an intensity.
    let animator = UIViewPropertyAnimator(duration: 1, curve: .linear) {
      effectView.effect = UIBlurEffect(style: style)
    }
    animator.pausesOnCompletion = true
    animator.fractionComplete = min(max(intensity, 0), 1)
    self.effectView = effectView
    self.animator = animator
  }

  /// 0 hides the blur, 1 shows it at full intensity.
  var progress: CGFloat {
    get { effectView?.alpha ?? 0 }
    set { effectView?.alpha = min(max(newValue, 0), 1) }
  }

  var isInstalled: Bool { effectView != nil }

  func remove() {
    animator?.stopAnimation(true)
    animator = nil
    effectView?.removeFromSuperview()
    effectView = nil
  }

  /// The `BackgroundBlur` names.
  static func style(named name: String) -> UIBlurEffect.Style? {
    switch name {
    case "light": return .light
    case "dark": return .dark
    case "default", "regular": return .regular
    case "extra-light": return .extraLight
    case "prominent": return .prominent
    case "system-ultra-thin-material": return .systemUltraThinMaterial
    case "system-thin-material": return .systemThinMaterial
    case "system-material": return .systemMaterial
    case "system-thick-material": return .systemThickMaterial
    case "system-chrome-material": return .systemChromeMaterial
    case "system-ultra-thin-material-light": return .systemUltraThinMaterialLight
    case "system-thin-material-light": return .systemThinMaterialLight
    case "system-material-light": return .systemMaterialLight
    case "system-thick-material-light": return .systemThickMaterialLight
    case "system-chrome-material-light": return .systemChromeMaterialLight
    case "system-ultra-thin-material-dark": return .systemUltraThinMaterialDark
    case "system-thin-material-dark": return .systemThinMaterialDark
    case "system-material-dark": return .systemMaterialDark
    case "system-thick-material-dark": return .systemThickMaterialDark
    case "system-chrome-material-dark": return .systemChromeMaterialDark
    default: return nil
    }
  }
}
