internal import UIKit

/// UIKit delegates must be NSObjects, so the sheet forwards its delegate calls through this.
final class SheetDelegate: NSObject, UISheetPresentationControllerDelegate {
  weak var owner: HybridBottomSheetView?

  init(owner: HybridBottomSheetView) {
    self.owner = owner
  }

  func sheetPresentationControllerDidChangeSelectedDetentIdentifier(_ sheet: UISheetPresentationController) {
    owner?.userChangedDetent(to: sheet.selectedDetentIdentifier)
  }

  // The user* calls only happen for a drag down or a tap outside, not for `dismiss()`.
  func presentationControllerWillDismiss(_ presentationController: UIPresentationController) {
    owner?.userWillDismiss()
  }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    owner?.userDidDismiss()
  }

  func presentationControllerDidAttemptToDismiss(_ presentationController: UIPresentationController) {
    owner?.userAttemptedDismiss()
  }
}
