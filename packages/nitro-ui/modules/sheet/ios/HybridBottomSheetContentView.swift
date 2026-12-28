internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// The sheet's content: a React host whose view is its own view controller's root view, like a
/// navigation screen. Its `BottomSheetView` parent presents the controller as the sheet.
final class HybridBottomSheetContentView: HybridBottomSheetContentViewSpec {
  typealias AllowedChildrenType = any View

  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let viewController: any HybridViewControllerSpec
  var view: UIView { viewController.viewController.view }

  /// The sheet presenting this content.
  weak var sheet: HybridBottomSheetView?

  override init() throws {
    viewController = try HybridViewController()
    try super.init()
  }

  /// The layout engine writes the solved frame of this React root back here. UIKit places the
  /// sheet's root view itself; the solved height is the content's, which sizes `auto` detents.
  func setFrame(frame: Frame) throws {
    sheet?.contentLaidOut(height: CGFloat(frame.height))
  }
}
