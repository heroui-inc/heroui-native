internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// The footer slot's container. UIKit resizes the sheet's content with the detent, so the footer
/// already sits at the sheet's visible bottom edge: on iOS it is a plain container.
final class HybridBottomSheetFooterView: HybridBottomSheetFooterViewSpec {
  typealias AllowedChildrenType = any View

  let view = UIView()
  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
}
