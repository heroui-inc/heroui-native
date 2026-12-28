internal import UIKit

/// One toast on screen. The `container` takes the stack position (offset, scale, opacity) and the
/// swipe; the `clip` inside it shows the React content, cut to the front toast's height while
/// stacked behind it; the `cover` and `coverEdge` hide a stacked toast's content (heroui-native's
/// toast covers). The stack decides where it goes; the card moves there.
final class ToastCard: NSObject, UIGestureRecognizerDelegate {
  let id: String
  let item: HybridToastItemView
  let container = UIView()
  private let clip = UIView()
  private let cover = UIView()
  private let coverEdge = UIView()
  weak var stack: HybridToastStackView?
  var timer: ToastTimer?

  /// Shown once its content has a height (`enter`), until removed (`isExiting`).
  private(set) var hasEntered = false
  var isExiting = false
  private(set) var isDragging = false
  /// The stack transform it rests at, which a cancelled swipe returns to.
  private var restingTransform = CGAffineTransform.identity

  init(id: String, item: HybridToastItemView) {
    self.id = id
    self.item = item
    super.init()
    clip.clipsToBounds = true
    clip.addSubview(item.view)
    container.addSubview(clip)
    for view in [cover, coverEdge] {
      view.isUserInteractionEnabled = false
      view.alpha = 0
      container.addSubview(view)
    }
    coverEdge.layer.maskedCorners = [.layerMinXMaxYCorner, .layerMaxXMaxYCorner]
    container.alpha = 0

    let pan = UIPanGestureRecognizer(target: self, action: #selector(handlePan(_:)))
    pan.delegate = self
    container.addGestureRecognizer(pan)
    // Touching a toast pauses its timer, like heroui-native's pan `onBegin`.
    let touch = UILongPressGestureRecognizer(target: self, action: #selector(handleTouch(_:)))
    touch.minimumPressDuration = 0
    touch.cancelsTouchesInView = false
    touch.delegate = self
    container.addGestureRecognizer(touch)
  }

  /// The content's natural height, from the layout engine.
  var naturalHeight: CGFloat { item.contentSize.height }

  private var placementSign: CGFloat { item.placement == .bottom ? -1 : 1 }
  private var isAnimated: Bool { item.isAnimated }

  // MARK: - Layout

  /// Moves the card to its place in the stack. `frame` is the container's frame (its height is the
  /// shown height); `covered` hides the content behind the front toast; `fullCoverCleared` lets
  /// it show while the front toast is dragged.
  func apply(frame: CGRect, position: ToastStackPosition, covered: Bool, fullCoverCleared: Bool, animated: Bool) {
    let radius = CGFloat(item.surfaceCornerRadius)
    let coverColor = item.coverColor.map(UIColor.init(rgba:)) ?? .clear
    cover.backgroundColor = coverColor
    coverEdge.backgroundColor = coverColor
    clip.layer.cornerCurve = .continuous
    cover.layer.cornerCurve = .continuous
    coverEdge.layer.cornerCurve = .continuous
    applyShadow(radius: radius)
    item.view.frame = CGRect(origin: .zero, size: item.contentSize)

    let isStacked = item.isStackStyleActive
    let transform = isStacked
      ? CGAffineTransform(translationX: 0, y: position.translateY).scaledBy(x: position.scale, y: position.scale)
      : .identity
    let alpha = isStacked ? position.alpha : 1
    restingTransform = transform
    container.isUserInteractionEnabled = alpha > 0
    let coverAlpha: CGFloat = isStacked && covered && !fullCoverCleared ? 1 : 0
    let edgeAlpha: CGFloat = isStacked && covered ? 1 : 0

    let layout = {
      // Transforms apply to the frame's center, so set the frame without one.
      let current = self.container.transform
      self.container.transform = .identity
      self.container.frame = frame
      self.container.transform = current
      self.layoutInside(radius: radius)
    }
    let move = {
      if !self.isDragging { self.container.transform = transform }
      self.container.alpha = alpha
    }
    let covers = {
      self.cover.alpha = coverAlpha
      self.coverEdge.alpha = edgeAlpha
    }
    guard animated, isAnimated, hasEntered else {
      layout()
      move()
      covers()
      return
    }
    // heroui-native: the height springs, the stack position eases over 300 ms, the covers fade in 150 ms.
    UIView.animate(withDuration: 0.45, delay: 0, usingSpringWithDamping: 1, initialSpringVelocity: 0, options: [.beginFromCurrentState, .allowUserInteraction], animations: layout)
    UIView.animate(withDuration: item.stackAnimation.translateYDuration, delay: 0, options: [.beginFromCurrentState, .allowUserInteraction, .curveEaseInOut], animations: move)
    UIView.animate(withDuration: 0.15, delay: 0, options: [.beginFromCurrentState, .allowUserInteraction], animations: covers)
  }

  private func layoutInside(radius: CGFloat) {
    let bounds = container.bounds
    clip.frame = bounds
    // The surface may be narrower than the card (a centered pill): the covers and the shadow follow it.
    let surface = surfaceFrame(in: bounds)
    // A radius past half the size (`rounded-full`) leaves a clipping layer with an empty mask, so
    // each view gets the radius it can show.
    clip.layer.cornerRadius = min(radius, min(bounds.width, bounds.height) / 2)
    let surfaceRadius = min(radius, min(surface.width, surface.height) / 2)
    cover.layer.cornerRadius = surfaceRadius
    coverEdge.layer.cornerRadius = surfaceRadius
    // The covers reach 2 points past the bottom edge, over the anti-aliased edge of a scaled toast.
    cover.frame = CGRect(x: surface.minX, y: 0, width: surface.width, height: bounds.height + 2)
    let edgeHeight = surfaceRadius + 2
    coverEdge.frame = CGRect(x: surface.minX, y: bounds.height + 2 - edgeHeight, width: surface.width, height: edgeHeight)
    if item.hasShadow {
      container.layer.shadowPath = UIBezierPath(roundedRect: surface, cornerRadius: surfaceRadius).cgPath
    }
  }

  /// The toast surface's frame in the card: the root's horizontal frame, the card's height.
  private func surfaceFrame(in bounds: CGRect) -> CGRect {
    guard item.surfaceWidth > 0 else { return bounds }
    return CGRect(x: CGFloat(item.surfaceX), y: 0, width: CGFloat(item.surfaceWidth), height: bounds.height)
  }

  /// heroui's overlay shadow, in one layer.
  private func applyShadow(radius: CGFloat) {
    let layer = container.layer
    guard item.hasShadow else {
      layer.shadowOpacity = 0
      return
    }
    layer.shadowColor = UIColor.black.cgColor
    layer.shadowOpacity = 0.06
    layer.shadowRadius = 14
    layer.shadowOffset = CGSize(width: 0, height: 8)
  }

  // MARK: - Enter and exit

  /// The first time the content has a height: slides in from the screen edge (heroui-native's
  /// spring `FadeInUp` / `FadeInDown`), unless it is behind the visible stack.
  func enter(isVisible: Bool) {
    guard !hasEntered else { return }
    hasEntered = true
    guard isVisible, isAnimated else { return }
    let target = container.transform
    container.transform = target.concatenating(CGAffineTransform(translationX: 0, y: -100 * placementSign))
    UIView.animate(withDuration: 0.6, delay: 0, usingSpringWithDamping: 0.82, initialSpringVelocity: 0, options: [.allowUserInteraction, .beginFromCurrentState]) {
      self.container.transform = target
    }
  }

  /// Leaves toward the screen edge, fading to half (heroui-native's exit keyframe, 150 ms).
  func exit(animated: Bool, completion: @escaping () -> Void) {
    guard animated, isAnimated, hasEntered, container.alpha > 0 else {
      completion()
      return
    }
    container.isUserInteractionEnabled = false
    UIView.animate(withDuration: 0.15, delay: 0, options: [.curveEaseIn, .beginFromCurrentState], animations: {
      self.container.alpha = 0.5
      self.container.transform = CGAffineTransform(translationX: 0, y: -100 * self.placementSign).scaledBy(x: 0.97, y: 0.97)
    }, completion: { _ in completion() })
  }

  // MARK: - Gestures

  func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
    guard gestureRecognizer is UIPanGestureRecognizer else { return !isExiting }
    return item.isSwipeable && isAnimated && !isExiting
  }

  func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool {
    true
  }

  @objc private func handleTouch(_ gesture: UILongPressGestureRecognizer) {
    switch gesture.state {
    case .began: timer?.pause()
    case .ended, .cancelled, .failed: if !isExiting, !isDragging { timer?.resume() }
    default: break
    }
  }

  @objc private func handlePan(_ gesture: UIPanGestureRecognizer) {
    let translation = gesture.translation(in: container.superview).y
    switch gesture.state {
    case .began:
      isDragging = true
      timer?.pause()
      stack?.cardDragChanged(self, isDragging: true)
    case .changed:
      container.transform = CGAffineTransform(translationX: 0, y: rubberBand(translation)).scaledBy(x: 0.995, y: 0.995)
    case .ended, .cancelled, .failed:
      let velocity = gesture.velocity(in: container.superview).y
      let isDismissDirection = placementSign > 0 ? translation < 0 : translation > 0
      let shouldDismiss = abs(translation) > 50 || abs(velocity) > 500
      if gesture.state == .ended, shouldDismiss, isDismissDirection {
        swipeAway(velocity: velocity)
      } else {
        isDragging = false
        UIView.animate(withDuration: 0.4, delay: 0, usingSpringWithDamping: 0.8, initialSpringVelocity: 0, options: [.allowUserInteraction, .beginFromCurrentState]) {
          self.container.transform = self.restingTransform
        }
        stack?.cardDragChanged(self, isDragging: false)
        timer?.resume()
      }
    default:
      break
    }
  }

  /// Follows the finger toward the screen edge; away from it, it only gives up to 40 points.
  private func rubberBand(_ translation: CGFloat) -> CGFloat {
    let towardEdge = placementSign > 0 ? translation < 0 : translation > 0
    if towardEdge { return translation }
    let screen = container.window?.bounds.height ?? UIScreen.main.bounds.height
    return min(abs(translation) / screen, 1) * 40 * (translation < 0 ? -1 : 1)
  }

  /// Flies off with the swipe's speed, then leaves the stack.
  private func swipeAway(velocity: CGFloat) {
    container.isUserInteractionEnabled = false
    // Toward the toast's screen edge: up for a top toast, down for a bottom one.
    let screen = container.window?.bounds.height ?? UIScreen.main.bounds.height
    let distance = screen * 0.5 * -placementSign
    let current = container.transform
    stack?.cardSwipedAway(self)
    // Faster swipes leave sooner, like heroui-native's velocity-based delay (up to 200 ms).
    let duration = max(0.12, 0.25 - min(abs(velocity), 2000) / 2000 * 0.13)
    UIView.animate(withDuration: duration, delay: 0, options: [.curveEaseOut, .beginFromCurrentState], animations: {
      self.container.transform = current.concatenating(CGAffineTransform(translationX: 0, y: distance))
      self.container.alpha = 0
    }, completion: { _ in
      self.isDragging = false
      self.stack?.cardFinishedExit(self)
    })
  }
}
