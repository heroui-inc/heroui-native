internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// The toast stack: the queue, the timers and the layout of every toast, shown in a pass-through
/// `ToastWindow` above the app. The host is a hidden, zero-size view in the page.
final class HybridToastStackView: HybridToastStackViewSpec {
  typealias AllowedChildrenType = Never

  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let view: UIView = {
    let placeholder = UIView()
    placeholder.isHidden = true
    placeholder.isUserInteractionEnabled = false
    return placeholder
  }()

  var insets = ToastInsets(top: 0, bottom: 0, left: 0, right: 0) { didSet { relayout(animated: true) } }
  var maxVisibleToasts: Double = 3 { didSet { relayout(animated: true) } }
  var maxToasts: Double?
  var onToastRemoved: (any Callback<String, Void>)?
  var onToastExited: (any Callback<String, Void>)?

  /// Toasts in the order they were shown; the last is the front toast.
  private var cards: [ToastCard] = []
  /// Removed toasts still animating out.
  private var leaving: [ToastCard] = []
  private var window: ToastWindow?
  private var isFrontDragged = false
  private lazy var keyboard = ToastKeyboard(window: { [weak self] in self?.window }) { [weak self] _, duration in
    UIView.animate(withDuration: duration) { self?.relayout(animated: false) }
  }

  // MARK: - Queue

  func show(item: any HybridToastItemViewSpec, id: String, duration: Double) throws {
    guard let item = item as? HybridToastItemView else { throw RuntimeError("Unsupported toast item.") }
    guard !cards.contains(where: { $0.id == id }) else { return }
    let card = ToastCard(id: id, item: item)
    card.stack = self
    item.card = card
    card.timer = ToastTimer(milliseconds: duration) { [weak self, weak card] in
      if let self, let card { remove(card, animated: true) }
    }
    _ = keyboard
    showWindow().rootViewController?.view.addSubview(card.container)
    cards.append(card)
    // Over `maxToasts`: the oldest go at once, before the new toast's `onShow` (heroui-native's order).
    if let maxToasts, maxToasts >= 1 {
      let overflow = cards.count - Int(maxToasts)
      if overflow > 0 { cards.prefix(overflow).forEach { remove($0, animated: false) } }
    }
    isFrontDragged = false
    relayout(animated: true)
    if card.naturalHeight > 0 { cardContentLaidOut(card) }
  }

  func hide(ids: [String]) throws {
    let set = Set(ids)
    cards.filter { set.contains($0.id) }.forEach { remove($0, animated: true) }
  }

  func hideFront() throws {
    if let front = cards.last { remove(front, animated: true) }
  }

  func hideAll() throws {
    cards.forEach { remove($0, animated: true) }
  }

  /// The JS runtime is going away (reload, unmount): drop every toast without animating.
  func dispose() {
    cards.forEach { remove($0, animated: false) }
    window?.isHidden = true
    window = nil
  }

  private func remove(_ card: ToastCard, animated: Bool) {
    guard let index = cards.firstIndex(where: { $0 === card }) else { return }
    let isVisible = cards.count - 1 - index < visibleCount
    if card === cards.last { isFrontDragged = false }
    cards.remove(at: index)
    card.isExiting = true
    card.timer?.cancel()
    leaving.append(card)
    try? onToastRemoved?.callSync(card.id)
    relayout(animated: true)
    card.exit(animated: animated && isVisible) { [weak self] in self?.cardFinishedExit(card) }
  }

  // MARK: - Card events

  /// The card's content has a height: lay the stack out, and enter it the first time.
  func cardContentLaidOut(_ card: ToastCard) {
    guard card.naturalHeight > 0 else { return }
    relayout(animated: true)
    if let index = cards.firstIndex(where: { $0 === card }) {
      card.enter(isVisible: cards.count - 1 - index < visibleCount)
    }
  }

  /// While the front toast is dragged, the toasts behind it show their content.
  func cardDragChanged(_ card: ToastCard, isDragging: Bool) {
    guard card === cards.last else { return }
    isFrontDragged = isDragging
    relayout(animated: true)
  }

  /// A swipe dismissed the card: it leaves the queue now and the card flies off itself.
  func cardSwipedAway(_ card: ToastCard) {
    guard let index = cards.firstIndex(where: { $0 === card }) else { return }
    cards.remove(at: index)
    card.isExiting = true
    card.timer?.cancel()
    leaving.append(card)
    isFrontDragged = false
    try? onToastRemoved?.callSync(card.id)
    relayout(animated: true)
  }

  func cardFinishedExit(_ card: ToastCard) {
    guard let index = leaving.firstIndex(where: { $0 === card }) else { return }
    leaving.remove(at: index)
    card.container.removeFromSuperview()
    card.item.card = nil
    try? onToastExited?.callSync(card.id)
    if cards.isEmpty, leaving.isEmpty { window?.isHidden = true }
  }

  // MARK: - Layout

  private var visibleCount: Int { max(Int(maxVisibleToasts), 1) }

  /// Puts every toast at its place: the front toast at its own height, the ones behind it at the
  /// front toast's height, offset and scaled per step back, fading out past `maxVisibleToasts`.
  func relayout(animated: Bool) {
    guard let root = window?.rootViewController?.view else { return }
    let bounds = root.bounds
    let width = max(bounds.width - CGFloat(insets.left + insets.right), 0)
    let frontHeight = cards.last?.naturalHeight ?? 0
    // The larger of the two, so a keyboard that's nearly closed doesn't take the toast past its inset.
    let bottomOffset = keyboard.height > 0 ? max(keyboard.height + 12, CGFloat(insets.bottom)) : CGFloat(insets.bottom)
    for (index, card) in cards.enumerated() {
      let depth = cards.count - 1 - index
      let isFront = depth == 0
      let height = isFront || !card.item.isStackStyleActive ? card.naturalHeight : frontHeight
      let y = card.item.placement == .bottom ? bounds.height - bottomOffset - height : CGFloat(insets.top)
      let position = ToastStackPosition(
        depth: depth,
        maxVisible: visibleCount,
        animation: card.item.stackAnimation,
        sign: card.item.placement == .bottom ? -1 : 1
      )
      // Hidden until its content has a height, so nothing flashes at zero height.
      let shown = card.naturalHeight > 0
        ? position
        : ToastStackPosition(depth: visibleCount, maxVisible: visibleCount, animation: card.item.stackAnimation, sign: 1)
      card.apply(
        frame: CGRect(x: CGFloat(insets.left), y: y, width: width, height: height),
        position: shown,
        covered: !isFront,
        fullCoverCleared: isFrontDragged,
        animated: animated
      )
    }
  }

  // MARK: - Window

  private func showWindow() -> ToastWindow {
    if let window {
      window.isHidden = false
      return window
    }
    let scene = view.window?.windowScene ?? UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .first { $0.activationState == .foregroundActive }
    let next = scene.map(ToastWindow.init(windowScene:)) ?? ToastWindow(frame: UIScreen.main.bounds)
    let controller = ToastRootController()
    // A new size (rotation, split view) moves the stack, without animating it.
    controller.onLayout = { [weak self] in self?.relayout(animated: false) }
    next.rootViewController = controller
    // Above the app's window (its presented sheets and dialogs too), below the keyboard.
    next.windowLevel = .alert + 1
    next.backgroundColor = .clear
    next.isHidden = false
    window = next
    return next
  }
}
