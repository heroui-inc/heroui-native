internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// One toast's content: the root of an independent React tree. The layout engine writes the
/// content's size here; the stack shows it in a `ToastCard`.
final class HybridToastItemView: HybridToastItemViewSpec {
  typealias AllowedChildrenType = any View

  let view = UIView()
  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []

  /// The card showing this toast, which hears about size and option changes.
  weak var card: ToastCard?
  /// The content's laid-out size.
  private(set) var contentSize: CGSize = .zero

  var placement: ToastPlacement = .top { didSet { optionsChanged() } }
  var isSwipeable = true
  var isAnimated = true { didSet { optionsChanged() } }
  var isStackStyleActive = true { didSet { optionsChanged() } }
  var stackAnimation = ToastStackAnimation(
    opacityStart: 1, opacityEnd: 0, opacityDuration: 0.3,
    translateYStart: 0, translateYEnd: 10, translateYDuration: 0.3,
    scaleStart: 1, scaleEnd: 0.97, scaleDuration: 0.3
  ) { didSet { optionsChanged() } }
  var coverColor: Double? { didSet { optionsChanged() } }
  var surfaceCornerRadius: Double = 0 { didSet { optionsChanged() } }
  var hasShadow = false { didSet { optionsChanged() } }
  var surfaceX: Double = 0 { didSet { if surfaceX != oldValue { optionsChanged() } } }
  var surfaceWidth: Double = 0 { didSet { if surfaceWidth != oldValue { optionsChanged() } } }

  /// The layout engine solved the content: its height is the toast's natural height.
  func setFrame(frame: Frame) throws {
    let size = CGSize(width: frame.width, height: frame.height)
    guard size != contentSize else { return }
    contentSize = size
    if let card { card.stack?.cardContentLaidOut(card) }
  }

  private func optionsChanged() {
    if let card { card.stack?.relayout(animated: true) }
  }
}
