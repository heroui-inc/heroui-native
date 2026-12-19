internal import UIKit

/// Follows the sheet's top edge while it moves, for the drag and position events.
/// UIKit drives the sheet with its own pan recognizer, which this observes; a display link reads
/// the on-screen position only while the sheet is dragged or animating.
final class SheetMotion: NSObject {
  /// The sheet's top edge in window points.
  var onPosition: ((CGFloat, Bool) -> Void)?
  var onDragBegin: (() -> Void)?
  var onDragChange: (() -> Void)?
  var onDragEnd: (() -> Void)?

  private weak var controller: UIViewController?
  private var pans: [UIPanGestureRecognizer] = []
  private var link: CADisplayLink?
  private var lastPosition: CGFloat = .nan
  private var stillFrames = 0

  var isDraggable = true {
    didSet { pans.forEach { $0.isEnabled = isDraggable } }
  }

  /// Reads the position of `controller` without observing drags yet, e.g. while it presents.
  func track(_ controller: UIViewController) {
    self.controller = controller
  }

  func attach(to controller: UIViewController) {
    self.controller = controller
    pans = Self.sheetPans(of: controller)
    for pan in pans {
      pan.addTarget(self, action: #selector(panned(_:)))
      pan.isEnabled = isDraggable
    }
  }

  func detach() {
    pans.forEach { $0.removeTarget(self, action: #selector(panned(_:))) }
    pans = []
    stop()
  }

  /// The position now, from the presentation layer so it matches what is on screen mid-animation.
  var position: CGFloat {
    guard let view = controller?.view, let window = view.window else { return 0 }
    let frame = view.layer.presentation()?.frame ?? view.frame
    return (view.superview ?? view).convert(frame, to: window).minY
  }

  /// Reports positions every frame until the sheet stops moving.
  func follow() {
    stillFrames = 0
    guard link == nil else { return }
    let link = CADisplayLink(target: self, selector: #selector(tick))
    link.add(to: .main, forMode: .common)
    self.link = link
  }

  private func stop() {
    link?.invalidate()
    link = nil
  }

  @objc private func tick() {
    let current = position
    if current != lastPosition {
      lastPosition = current
      stillFrames = 0
      onPosition?(current, true)
      return
    }
    // A few still frames in a row mean the sheet has settled: report the final position once.
    stillFrames += 1
    if stillFrames == 3, pans.allSatisfy({ $0.state != .changed && $0.state != .began }) {
      onPosition?(current, false)
      stop()
    }
  }

  @objc private func panned(_ pan: UIPanGestureRecognizer) {
    switch pan.state {
    case .began:
      follow()
      onDragBegin?()
    case .changed:
      onDragChange?()
    case .ended, .cancelled, .failed:
      onDragEnd?()
      follow()
    default:
      break
    }
  }

  /// UIKit attaches the sheet's pan recognizer to the presented view or one of its wrappers.
  private static func sheetPans(of controller: UIViewController) -> [UIPanGestureRecognizer] {
    var result: [UIPanGestureRecognizer] = []
    var view: UIView? = controller.view
    let container = controller.presentationController?.containerView
    while let current = view, current !== container {
      result += current.gestureRecognizers?.compactMap { $0 as? UIPanGestureRecognizer } ?? []
      view = current.superview
    }
    return result
  }
}
