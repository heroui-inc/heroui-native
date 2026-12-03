internal import UIKit

extension UIView {
  /// This view if it is a scroll view, otherwise the first scroll view inside it (depth first):
  /// a ScrollView itself, or a List's collection view.
  func firstScrollView() -> UIScrollView? {
    if let scrollView = self as? UIScrollView { return scrollView }
    for subview in subviews {
      if let found = subview.firstScrollView() { return found }
    }
    return nil
  }
}
