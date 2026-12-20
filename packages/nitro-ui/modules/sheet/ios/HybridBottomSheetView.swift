internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// `DETENT_AUTO` and `DETENT_PEEK` from the spec.
private let detentAuto = -1.0
private let detentPeek = -2.0
/// The `peek` height when there is no header, footer or `BottomSheetPeek` yet.
private let defaultPeekHeight: CGFloat = 150

/// The sheet on `UISheetPresentationController`. The host is a hidden, zero-size view in the page;
/// it presents its `BottomSheetContentView` child's controller over whatever the app shows on top, so
/// a sheet can open over another sheet.
final class HybridBottomSheetView: HybridBottomSheetViewSpec {
  typealias AllowedChildrenType = HybridBottomSheetContentView

  let layoutNode = LayoutNode()
  weak var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  let view: UIView = {
    let placeholder = UIView()
    placeholder.isHidden = true
    placeholder.isUserInteractionEnabled = false
    return placeholder
  }()

  var content: (any HybridBottomSheetContentViewSpec)? {
    didSet {
      guard content !== oldValue else { return }
      if let previous = oldValue as? HybridBottomSheetContentView {
        // Removing the content of an open sheet closes it without a user dismissal.
        if isPresented, previous.sheet === self {
          previous.viewController.viewController.presentingViewController?.dismiss(animated: true)
          for sheet in SheetStack.above(self) { sheet.finishDismiss() }
          finishDismiss(report: false)
        }
        if previous.sheet === self { previous.sheet = nil }
      }
      sheetContent?.sheet = self
    }
  }

  private var sheetContent: HybridBottomSheetContentView? { content as? HybridBottomSheetContentView }
  private lazy var delegate = SheetDelegate(owner: self)
  private let motion = SheetMotion()
  private let blur = SheetBlur()
  private var isPresented = false
  private var currentIndex = 0
  private var contentHeight: CGFloat = 0
  /// The scroll view handed to UIKit, found again once it leaves the content.
  private weak var attachedScrollView: UIScrollView?

  // Promises waiting for the sheet: each settles exactly once.
  private var presentPromises: [any Promise<Void>] = []
  private var dismissPromises: [any Promise<Void>] = []

  override init() throws {
    try super.init()
    motion.onPosition = { [weak self] position, realtime in
      guard let self else { return }
      updateBlur(position: position)
      let info = realtime ? liveInfo(position: position) : info(index: currentIndex, position: position)
      try? self.onPositionChange?.callSync(info, realtime)
    }
    motion.onDragBegin = { [weak self] in self?.emit(self?.onDragBegin) }
    motion.onDragChange = { [weak self] in self?.emit(self?.onDragChange) }
    motion.onDragEnd = { [weak self] in self?.emit(self?.onDragEnd) }
  }

  // MARK: - Props

  var detents: [Double] = [0.5] { didSet { optionsChanged() } }
  var maxContentHeight: Double? { didSet { optionsChanged() } }
  var grabber = true { didSet { optionsChanged() } }
  var sheetCornerRadius: Double? { didSet { optionsChanged() } }
  var sheetBackgroundColor: Double? { didSet { optionsChanged() } }
  var dismissible = true { didSet { optionsChanged() } }
  var draggable = true { didSet { motion.isDraggable = draggable } }
  var dimmed = true { didSet { optionsChanged() } }
  var dimmedDetentIndex: Double = 0 { didSet { optionsChanged() } }
  /// The system dimming view has a fixed color; a custom dim is iOS work for later (PARITY.md).
  var dimColor: Double?
  var dimOpacity: Double?
  var dimBlur: String?
  var scrollable = false { didSet { attachScrollable() } }

  var onWillPresent: (any Callback<DetentInfo, Void>)?
  var onDidPresent: (any Callback<DetentInfo, Void>)?
  var onWillDismiss: (any Callback<(), Void>)?
  var onDidDismiss: (any Callback<(), Void>)?
  var onDismissAttempt: (any Callback<(), Void>)?
  var onDetentChange: (any Callback<DetentInfo, Void>)?
  var onDragBegin: (any Callback<DetentInfo, Void>)?
  var onDragChange: (any Callback<DetentInfo, Void>)?
  var onDragEnd: (any Callback<DetentInfo, Void>)?
  var onPositionChange: (any Callback<(DetentInfo, Bool), Void>)?
  /// Android only: iOS has no Back button.
  var onBackPress: (any Callback<(), Bool>)?

  // MARK: - Methods

  func present(index: Double, animated: Bool) throws -> any Promise<Void> {
    guard let content = sheetContent else { throw RuntimeError("The sheet has no content to present.") }
    let index = try checkedIndex(index)
    if isPresented { return try resize(index: Double(index)) }
    guard let presenter = topController() else {
      throw RuntimeError("There is no view controller to present the sheet from.")
    }

    let promise = Promise_void.pending()
    presentPromises.append(promise)
    let controller = content.viewController.viewController
    controller.modalPresentationStyle = .pageSheet
    controller.presentationController?.delegate = delegate
    // Lay the content out at the window's size before it slides in, so it doesn't start at zero.
    if let window = presenter.view.window { controller.view.frame = window.bounds }
    applyOptions(to: controller)
    controller.sheetPresentationController?.selectedDetentIdentifier = identifier(index)
    currentIndex = index
    isPresented = true
    SheetStack.push(self)
    emit(onWillPresent)
    attachScrollable()
    presenter.present(controller, animated: animated) { [weak self] in
      guard let self else { return }
      motion.attach(to: controller)
      motion.follow()
      settle(&presentPromises)
      emit(onDidPresent)
    }
    installBlur(on: controller)
    // Follow the sheet while it slides in, for the position events.
    motion.track(controller)
    motion.follow()
    return promise
  }

  func resize(index: Double) throws -> any Promise<Void> {
    let index = try checkedIndex(index)
    guard isPresented, let sheet = sheetContent?.viewController.viewController.sheetPresentationController else {
      return Promise_void.resolved()
    }
    let promise = Promise_void.pending()
    CATransaction.begin()
    CATransaction.setCompletionBlock { promise.resolve() }
    sheet.animateChanges { sheet.selectedDetentIdentifier = identifier(index) }
    CATransaction.commit()
    motion.follow()
    if index != currentIndex {
      currentIndex = index
      emit(onDetentChange)
    }
    return promise
  }

  func dismiss(animated: Bool) throws -> any Promise<Void> {
    guard isPresented, let controller = sheetContent?.viewController.viewController else {
      return Promise_void.resolved()
    }
    let promise = Promise_void.pending()
    dismissPromises.append(promise)
    let above = SheetStack.above(self)
    above.reversed().forEach { $0.emit($0.onWillDismiss) }
    try? onWillDismiss?.callSync()
    fadeBlur(to: 0, alongside: controller)
    motion.follow()
    // Dismissing from the presenter closes this sheet and every sheet over it in one animation.
    controller.presentingViewController?.dismiss(animated: animated) { [weak self] in
      above.reversed().forEach { $0.finishDismiss() }
      self?.finishDismiss()
    }
    return promise
  }

  func dismissStack(animated: Bool) throws -> any Promise<Void> {
    let above = SheetStack.above(self)
    guard isPresented, !above.isEmpty, let controller = sheetContent?.viewController.viewController else {
      return Promise_void.resolved()
    }
    let promise = Promise_void.pending()
    above.reversed().forEach { $0.emit($0.onWillDismiss) }
    // A controller dismissing while it presents others closes those instead of itself.
    controller.dismiss(animated: animated) {
      above.reversed().forEach { $0.finishDismiss() }
      promise.resolve()
    }
    return promise
  }

  /// The JS runtime is going away (reload, unmount): close an open sheet so no empty sheet is
  /// left over the next app, and settle what is waiting on it.
  func dispose() {
    guard isPresented, let controller = sheetContent?.viewController.viewController else { return }
    controller.presentingViewController?.dismiss(animated: false)
    for sheet in SheetStack.above(self) { sheet.finishDismiss(report: false) }
    finishDismiss(report: false)
  }

  // MARK: - Delegate

  func userChangedDetent(to identifier: UISheetPresentationController.Detent.Identifier?) {
    guard let raw = identifier?.rawValue, let index = Int(raw), index != currentIndex else { return }
    currentIndex = index
    motion.follow()
    emit(onDetentChange)
  }

  func userWillDismiss() {
    try? onWillDismiss?.callSync()
    if let controller = sheetContent?.viewController.viewController { fadeBlur(to: 0, alongside: controller) }
    motion.follow()
  }

  func userDidDismiss() {
    finishDismiss()
  }

  func userAttemptedDismiss() {
    try? onDismissAttempt?.callSync()
  }

  // MARK: - Content layout

  /// The layout engine laid the content out (it writes the solved frame back to the content view).
  func contentLaidOut(height: CGFloat) {
    attachScrollable()
    contentHeightChanged(height)
  }

  private func contentHeightChanged(_ height: CGFloat) {
    guard height != contentHeight else { return }
    contentHeight = height
    guard isPresented, detents.contains(detentAuto),
          let sheet = sheetContent?.viewController.viewController.sheetPresentationController else { return }
    sheet.animateChanges {
      if #available(iOS 17, *) {
        sheet.invalidateDetents()
      } else if let controller = sheetContent?.viewController.viewController {
        applyOptions(to: controller)
      }
    }
  }

  // MARK: - Sheet

  fileprivate func finishDismiss(report: Bool = true) {
    guard isPresented else { return }
    isPresented = false
    // The sheet is off screen: index -1, the animated index when hidden.
    try? onPositionChange?.callSync(
      DetentInfo(index: -1, position: Double(screenHeight), detent: 0), false)
    motion.detach()
    blur.remove()
    SheetStack.remove(self)
    settle(&presentPromises)
    settle(&dismissPromises)
    if report { try? onDidDismiss?.callSync() }
  }

  private func optionsChanged() {
    guard isPresented, let controller = sheetContent?.viewController.viewController,
          let sheet = controller.sheetPresentationController else { return }
    sheet.animateChanges { applyOptions(to: controller) }
  }

  private func applyOptions(to controller: UIViewController) {
    controller.isModalInPresentation = !dismissible
    controller.view.backgroundColor = sheetBackgroundColor.map(UIColor.init(rgba:)) ?? .systemBackground
    guard let sheet = controller.sheetPresentationController else { return }
    let values = resolvedDetents
    sheet.detents = values.indices.map { index in
      .custom(identifier: identifier(index)) { [weak self] context in
        self?.height(of: index, maximum: context.maximumDetentValue) ?? context.maximumDetentValue
      }
    }
    sheet.prefersGrabberVisible = grabber
    sheet.preferredCornerRadius = sheetCornerRadius.map { CGFloat($0) }
    // At and below this detent the content behind stays bright and takes touches.
    let firstDimmed = Int(dimmedDetentIndex)
    if !dimmed {
      sheet.largestUndimmedDetentIdentifier = identifier(values.count - 1)
    } else if firstDimmed > 0 {
      sheet.largestUndimmedDetentIdentifier = identifier(min(firstDimmed, values.count) - 1)
    } else {
      sheet.largestUndimmedDetentIdentifier = nil
    }
    sheet.delegate = delegate
  }

  // MARK: - Scrollable and blur

  /// Hands the content's first scroll view to UIKit, which then scrolls it only once the sheet is
  /// at its largest detent and expands the sheet when it is dragged at its top. Runs on present and
  /// after each content layout; it only searches again once the attached one left the content.
  private func attachScrollable() {
    guard let controller = sheetContent?.viewController.viewController else { return }
    let root: UIView = controller.view
    if scrollable {
      // The attached one is still in the content.
      if let attached = attachedScrollView, attached.isDescendant(of: root) { return }
      attachedScrollView = root.firstScrollView()
    } else {
      guard attachedScrollView != nil else { return }
      attachedScrollView = nil
    }
    controller.setContentScrollView(attachedScrollView, for: [.top, .bottom])
  }

  private func installBlur(on controller: UIViewController) {
    guard dimmed, let dimBlur else { return }
    let intensity = CGFloat(dimOpacity ?? 1)
    let target = blurProgress(visible: height(of: currentIndex, maximum: maximumHeight))
    let install = { (container: UIView) in
      UIView.performWithoutAnimation { self.blur.install(below: container, style: dimBlur, intensity: intensity) }
    }
    // The container joins the window once the transition starts, so the blur goes in from there.
    guard let coordinator = controller.transitionCoordinator else {
      if let container = controller.presentationController?.containerView { install(container) }
      blur.progress = target
      return
    }
    coordinator.animate(alongsideTransition: { context in
      install(context.containerView)
      self.blur.progress = target
    })
  }

  private func fadeBlur(to progress: CGFloat, alongside controller: UIViewController) {
    guard blur.isInstalled else { return }
    if let coordinator = controller.transitionCoordinator {
      coordinator.animate(alongsideTransition: { _ in self.blur.progress = progress }) { context in
        // A cancelled interactive dismissal leaves the sheet open.
        if context.isCancelled { self.blur.progress = self.blurProgress(visible: self.visibleHeight) }
      }
    } else {
      UIView.animate(withDuration: 0.3) { self.blur.progress = progress }
    }
  }

  private func updateBlur(position: CGFloat) {
    guard blur.isInstalled, sheetContent?.viewController.viewController.transitionCoordinator == nil else { return }
    blur.progress = blurProgress(visible: screenHeight - position)
  }

  private var visibleHeight: CGFloat { screenHeight - motion.position }

  /// Like the system dim: clear up to the last undimmed detent, full from `dimmedDetentIndex` up.
  private func blurProgress(visible: CGFloat) -> CGFloat {
    let count = resolvedDetents.count
    let firstDimmed = min(max(Int(dimmedDetentIndex), 0), count - 1)
    let full = height(of: firstDimmed, maximum: maximumHeight)
    let start = firstDimmed == 0 ? 0 : height(of: firstDimmed - 1, maximum: maximumHeight)
    guard full > start else { return visible >= full ? 1 : 0 }
    return min(max((visible - start) / (full - start), 0), 1)
  }

  private var resolvedDetents: [Double] { detents.isEmpty ? [1.0] : detents }

  /// The height of a detent in points, for a sheet that can be `maximum` tall.
  private func height(of index: Int, maximum: CGFloat) -> CGFloat {
    let values = resolvedDetents
    guard values.indices.contains(index) else { return maximum }
    switch values[index] {
    case detentAuto:
      let limit = maxContentHeight.map { CGFloat($0) } ?? maximum
      return min(max(contentHeight, 1), limit, maximum)
    case detentPeek:
      return min(defaultPeekHeight, maximum)
    case let fraction:
      // A fraction of the screen, capped at what UIKit allows.
      return min(screenHeight * CGFloat(fraction), maximum)
    }
  }

  private var screenHeight: CGFloat {
    (view.window ?? sheetContent?.view.window)?.bounds.height ?? UIScreen.main.bounds.height
  }

  /// The event payload: a fraction detent reports itself, `auto`/`peek` their height over the screen.
  private func info(index: Int, position: CGFloat? = nil) -> DetentInfo {
    let values = resolvedDetents
    let value = values.indices.contains(index) ? values[index] : 0
    let detent = value > 0 ? CGFloat(value) : height(of: index, maximum: maximumHeight) / screenHeight
    return DetentInfo(index: Double(index), position: Double(position ?? motion.position), detent: Double(detent))
  }

  /// The payload while the sheet moves: a fractional index between the detents it is between
  /// (-1 when off screen) and the visible height over the screen, for the animated values.
  private func liveInfo(position: CGFloat) -> DetentInfo {
    let visible = max(screenHeight - position, 0)
    let heights = resolvedDetents.indices.map { height(of: $0, maximum: maximumHeight) }
    return DetentInfo(
      index: Double(fractionalIndex(visible: visible, heights: heights)),
      position: Double(position),
      detent: Double(visible / screenHeight))
  }

  /// UIKit's `maximumDetentValue`: the container height below the top safe area.
  private var maximumHeight: CGFloat {
    guard let window = view.window ?? sheetContent?.view.window else { return UIScreen.main.bounds.height }
    return window.bounds.height - window.safeAreaInsets.top
  }

  private func emit(_ callback: (any Callback<DetentInfo, Void>)?) {
    try? callback?.callSync(info(index: currentIndex))
  }

  private func emit(_ callback: (any Callback<(), Void>)?) {
    try? callback?.callSync()
  }

  private func settle(_ promises: inout [any Promise<Void>]) {
    let pending = promises
    promises = []
    pending.forEach { $0.resolve() }
  }

  private func checkedIndex(_ index: Double) throws -> Int {
    let count = resolvedDetents.count
    guard index >= 0, Int(index) < count else {
      throw RuntimeError("Detent index \(index) is out of range for \(count) detents.")
    }
    return Int(index)
  }

  private func identifier(_ index: Int) -> UISheetPresentationController.Detent.Identifier {
    .init(String(index))
  }

  /// The controller on top of everything the app presents, which the sheet is presented from.
  private func topController() -> UIViewController? {
    let window = view.window ?? UIApplication.shared.connectedScenes
      .compactMap { ($0 as? UIWindowScene)?.keyWindow }
      .first
    var top = window?.rootViewController
    while let presented = top?.presentedViewController, !presented.isBeingDismissed {
      top = presented
    }
    return top
  }
}

/// Where `visible` sits between detent `heights` (lowest first): -1 at zero, 0 at the first
/// detent, `count - 1` at the last.
func fractionalIndex(visible: CGFloat, heights: [CGFloat]) -> CGFloat {
  guard let first = heights.first, first > 0 else { return -1 }
  if visible <= first { return visible / first - 1 }
  for index in 0..<(heights.count - 1) where visible < heights[index + 1] {
    let span = max(heights[index + 1] - heights[index], 1)
    return CGFloat(index) + (visible - heights[index]) / span
  }
  return CGFloat(heights.count - 1)
}
