internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// The overlay's content: a React host whose view is its own view controller's root view. Its
/// `OverlayView` parent presents the controller over everything else.
final class HybridOverlayContentView: HybridOverlayContentViewSpec {
  typealias AllowedChildrenType = any View

  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let viewController: any HybridViewControllerSpec
  var view: UIView { viewController.viewController.view }

  override init() throws {
    viewController = try HybridViewController()
    try super.init()
  }

  /// UIKit sizes the presented controller's root view to the window; the solved frame isn't needed.
  func setFrame(frame: Frame) throws {}
}
