internal import UIKit

/// Follows how much the keyboard covers the bottom of the toast window, so bottom toasts stay
/// above it. The keyboard's frame is converted into the window, so it stays right across
/// rotations; hiding always resets it to zero.
final class ToastKeyboard {
  private(set) var height: CGFloat = 0
  private var observers: [NSObjectProtocol] = []
  private let window: () -> UIWindow?

  /// `onChange` gets the new height and the keyboard's animation duration.
  init(window: @escaping () -> UIWindow?, onChange: @escaping (CGFloat, TimeInterval) -> Void) {
    self.window = window
    let center = NotificationCenter.default
    observers.append(center.addObserver(
      forName: UIResponder.keyboardWillChangeFrameNotification, object: nil, queue: .main
    ) { [weak self] notification in
      guard let self, let frame = notification.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect else { return }
      update(to: covered(by: frame), notification: notification, onChange: onChange)
    })
    observers.append(center.addObserver(
      forName: UIResponder.keyboardWillHideNotification, object: nil, queue: .main
    ) { [weak self] notification in
      self?.update(to: 0, notification: notification, onChange: onChange)
    })
  }

  deinit {
    observers.forEach(NotificationCenter.default.removeObserver)
  }

  /// How far `frame` (screen coordinates) reaches up from the window's bottom edge.
  private func covered(by frame: CGRect) -> CGFloat {
    guard let window = window() else {
      return max(0, UIScreen.main.bounds.height - frame.minY)
    }
    let local = window.convert(frame, from: window.screen.coordinateSpace)
    return max(0, window.bounds.maxY - local.minY)
  }

  private func update(to next: CGFloat, notification: Notification, onChange: (CGFloat, TimeInterval) -> Void) {
    guard next != height else { return }
    height = next
    let duration = notification.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? TimeInterval ?? 0.25
    onChange(height, duration)
  }
}
