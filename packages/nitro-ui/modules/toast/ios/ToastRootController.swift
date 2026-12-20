internal import UIKit

/// The toast window's root controller: a clear view the cards are added to. It reports layout
/// changes (rotation, split view), so the stack can put its toasts back in place.
final class ToastRootController: UIViewController {
  var onLayout: () -> Void = {}

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .clear
  }

  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    onLayout()
  }
}
