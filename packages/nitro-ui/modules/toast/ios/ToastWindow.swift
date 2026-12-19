internal import UIKit

/// The toast layer: a window above the app's (so above presented sheets and dialogs, and below
/// the keyboard) that only takes touches landing on a toast. Everything else passes through to
/// the app.
final class ToastWindow: UIWindow {
  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    let hit = super.hitTest(point, with: event)
    return hit === self || hit === rootViewController?.view ? nil : hit
  }
}
