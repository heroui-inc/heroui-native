internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// The `root` portal host's layer, above everything: the content's controller is presented over the top presented
/// controller, so it sits above the navigation, presented sheets and native modals.
final class HybridOverlayView: HybridOverlayViewSpec {
  typealias AllowedChildrenType = HybridOverlayContentView

  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let view: UIView = {
    let placeholder = UIView()
    placeholder.isHidden = true
    placeholder.isUserInteractionEnabled = false
    return placeholder
  }()

  var content: (any HybridOverlayContentViewSpec)? {
    didSet {
      guard content !== oldValue, isShown else { return }
      hide(oldValue as? HybridOverlayContentView)
      show()
    }
  }

  var isVisible = false {
    didSet {
      guard isVisible != oldValue else { return }
      if isVisible { show() } else { hide(overlayContent) }
    }
  }

  /// Android only: iOS has no Back button.
  var onBackPress: (any Callback<(), Bool>)?

  private var overlayContent: HybridOverlayContentView? { content as? HybridOverlayContentView }
  private var isShown = false

  /// The JS runtime is going away (reload, unmount): remove the layer so nothing is left over the app.
  func dispose() {
    hide(overlayContent)
  }

  private func show() {
    guard let controller = overlayContent?.viewController.viewController,
          controller.presentingViewController == nil,
          let presenter = topController() else { return }
    // Over the full screen and transparent: what is below stays visible behind the content.
    controller.modalPresentationStyle = .overFullScreen
    controller.view.backgroundColor = .clear
    isShown = true
    // No animation of its own: the content animates itself in JS.
    presenter.present(controller, animated: false)
  }

  private func hide(_ content: HybridOverlayContentView?) {
    guard isShown else { return }
    isShown = false
    guard let controller = content?.viewController.viewController,
          let presenting = controller.presentingViewController else { return }
    // Dismissing from the presenter removes this layer and anything presented over it.
    presenting.dismiss(animated: false)
  }

  /// The controller on top of everything the app presents, which the overlay is presented from.
  private func topController() -> UIViewController? {
    let window = view.window ?? UIApplication.shared.connectedScenes
      .compactMap { ($0 as? UIWindowScene)?.keyWindow }
      .first
    var top = window?.rootViewController
    while let presented = top?.presentedViewController, !presented.isBeingDismissed {
      top = presented
    }
    return top
  }
}
