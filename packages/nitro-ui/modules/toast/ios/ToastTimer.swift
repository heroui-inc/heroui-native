internal import Foundation

/// A toast's auto-dismiss timer, like heroui-native's: it pauses while the toast is touched and
/// resumes with the time it had left.
final class ToastTimer {
  private let onFire: () -> Void
  private var remaining: TimeInterval
  private var startedAt = Date()
  private var work: DispatchWorkItem?

  /// `milliseconds` below zero never fires.
  init(milliseconds: Double, onFire: @escaping () -> Void) {
    self.onFire = onFire
    remaining = milliseconds.isFinite && milliseconds >= 0 ? milliseconds / 1000 : -1
    resume()
  }

  func pause() {
    guard let work else { return }
    work.cancel()
    self.work = nil
    remaining = max(0, remaining - Date().timeIntervalSince(startedAt))
  }

  func resume() {
    guard work == nil, remaining >= 0 else { return }
    startedAt = Date()
    let next = DispatchWorkItem { [weak self] in
      self?.work = nil
      self?.onFire()
    }
    work = next
    DispatchQueue.main.asyncAfter(deadline: .now() + remaining, execute: next)
  }

  func cancel() {
    work?.cancel()
    work = nil
    remaining = -1
  }
}
