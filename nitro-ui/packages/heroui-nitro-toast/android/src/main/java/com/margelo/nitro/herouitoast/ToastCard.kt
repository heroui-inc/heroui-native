package com.margelo.nitro.herouitoast

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Color
import android.view.View
import android.view.ViewGroup
import android.view.animation.AccelerateInterpolator
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import com.margelo.nitro.renderer.ViewState
import kotlin.math.abs

/**
 * One toast on screen. Its `view` takes the stack position (translation, scale, alpha) and the
 * swipe; the clip inside shows the React content, cut to the front toast's height while stacked
 * behind it; the covers hide a stacked toast's content. The stack decides where it goes (`apply`);
 * the card moves there and lays itself out in the layer (`layoutIn`).
 */
internal class ToastCard(val id: String, val item: HybridToastItemView, context: Context) {
  val view = ToastCardView(context)
  var stack: HybridToastStackView? = null
  var timer: ToastTimer? = null

  /** Shown once its content has a height (`enter`), until removed (`isExiting`). */
  var hasEntered = false
    private set
  var isExiting = false
  private var isDragging = false

  private val density = context.resources.displayMetrics.density
  private var left = 0
  private var width = 0
  /** The top edge for a top toast, the bottom edge for a bottom one, in px. */
  private var anchor = 0f
  /** The shown height in px, animated toward the stack's target. */
  private var height = 0f
  private var heightAnimator: ValueAnimator? = null
  private var restingTranslation = 0f
  private var restingScale = 1f

  init {
    val content = item.nativeState.view
    (content.parent as? ViewGroup)?.removeView(content)
    view.clip.addView(content, ViewGroup.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT))
    view.alpha = 0f
    view.onTouchStart = { timer?.pause() }
    view.onTouchEnd = { if (!isExiting && !isDragging) timer?.resume() }
    view.onPanStart = ::panStarted
    view.onPanMove = { translation -> view.translationY = rubberBand(translation) }
    view.onPanEnd = ::panEnded
  }

  /** The content's natural height in px. */
  val naturalHeight: Float get() = (item.contentHeight * density).toFloat()

  private val isBottom get() = item.placement == ToastPlacement.BOTTOM
  private val placementSign get() = if (isBottom) -1f else 1f

  // --------------------------------------------------
  // Layout

  fun measureIn() {
    val exact = { size: Int -> View.MeasureSpec.makeMeasureSpec(size.coerceAtLeast(0), View.MeasureSpec.EXACTLY) }
    view.measure(exact(width), exact(height.toInt()))
  }

  fun layoutIn() {
    val top = if (isBottom) anchor - height else anchor
    view.layout(left, top.toInt(), left + width, (top + height).toInt())
  }

  /** Moves the card's anchor alone (the keyboard moving), leaving its animations running. */
  fun moveAnchor(anchor: Float) {
    this.anchor = anchor
  }

  /**
   * Moves the card to its place: `targetHeight` is the shown height (px); `covered` hides the
   * content behind the front toast; `fullCoverCleared` shows it while the front toast is dragged.
   */
  fun apply(
    left: Int,
    width: Int,
    anchor: Float,
    targetHeight: Float,
    position: ToastStackPosition,
    covered: Boolean,
    fullCoverCleared: Boolean,
    animated: Boolean,
  ) {
    val radius = (item.surfaceCornerRadius * density).toFloat()
    view.setSurface(
      item.coverColor?.let(ViewState::colorToArgb) ?: Color.TRANSPARENT,
      radius,
      (item.surfaceX * density).toInt(),
      (item.surfaceWidth * density).toInt(),
    )
    view.hasShadow = item.hasShadow
    view.isSwipeEnabled = item.isSwipeable && item.isAnimated && !isExiting

    this.left = left
    this.width = width
    this.anchor = anchor
    val isStacked = item.isStackStyleActive
    val translation = if (isStacked) position.translateY * density else 0f
    val scale = if (isStacked) position.scale else 1f
    val alpha = if (isStacked) position.alpha else 1f
    restingTranslation = translation
    restingScale = scale
    view.isEnabled = alpha > 0f
    val coverAlpha = if (isStacked && covered && !fullCoverCleared) 1f else 0f
    val edgeAlpha = if (isStacked && covered) 1f else 0f

    val shouldAnimate = animated && item.isAnimated && hasEntered
    animateHeight(targetHeight, shouldAnimate)
    if (!shouldAnimate) {
      if (!isDragging) {
        view.translationY = translation
        view.scaleX = scale
        view.scaleY = scale
      }
      view.alpha = alpha
      view.cover.alpha = coverAlpha
      view.coverEdge.alpha = edgeAlpha
      view.post(::motionSettled)
      return
    }
    // heroui-native: the stack position eases over 300 ms, the covers fade in 150 ms.
    val move = view.animate().alpha(alpha).setDuration((item.stackAnimation.translateYDuration * 1000).toLong())
      .setInterpolator(DecelerateInterpolator())
      .withEndAction(::motionSettled)
    if (!isDragging) move.translationY(translation).scaleX(scale).scaleY(scale)
    move.start()
    view.cover.animate().alpha(coverAlpha).setDuration(150).start()
    view.coverEdge.animate().alpha(edgeAlpha).setDuration(150).start()
  }

  private fun animateHeight(target: Float, animated: Boolean) {
    heightAnimator?.cancel()
    if (!animated || height == 0f || height == target) {
      height = target
      view.parent?.requestLayout()
      return
    }
    heightAnimator = ValueAnimator.ofFloat(height, target).apply {
      duration = 300
      interpolator = DecelerateInterpolator(1.5f)
      addUpdateListener {
        height = it.animatedValue as Float
        view.parent?.requestLayout()
      }
      start()
    }
  }

  // --------------------------------------------------
  // Enter and exit

  /**
   * The first time the content has a height: slides in from the screen edge (heroui-native's
   * spring `FadeInUp` / `FadeInDown`), unless it is behind the visible stack.
   */
  fun enter(isVisible: Boolean) {
    if (hasEntered) return
    hasEntered = true
    if (!isVisible || !item.isAnimated) return
    val target = view.translationY
    view.translationY = target - 100 * density * placementSign
    view.animate().translationY(target).setDuration(450).setInterpolator(DecelerateInterpolator(2f))
      .withEndAction(::motionSettled)
      .start()
  }

  /**
   * The card stopped moving. Content views that load only while on screen (images) check that on
   * a layout pass or a scroll, and the card's motion (translation, scale, alpha) is neither: tell
   * them to check again, or an image that was off screen as the card entered stays unloaded.
   */
  fun motionSettled() {
    if (view.isAttachedToWindow) view.viewTreeObserver.dispatchOnGlobalLayout()
  }

  /** Leaves toward the screen edge, fading to half (heroui-native's exit keyframe, 150 ms). */
  fun exit(animated: Boolean, completion: () -> Unit) {
    if (!animated || !item.isAnimated || !hasEntered || view.alpha <= 0f) {
      completion()
      return
    }
    view.isEnabled = false
    view.animate()
      .alpha(0.5f)
      .translationY(-100 * density * placementSign)
      .scaleX(0.97f)
      .scaleY(0.97f)
      .setDuration(150)
      .setInterpolator(AccelerateInterpolator())
      .withEndAction(completion)
      .start()
  }

  // --------------------------------------------------
  // Swipe

  private fun panStarted() {
    isDragging = true
    timer?.pause()
    view.animate().cancel()
    view.animate().scaleX(0.995f).scaleY(0.995f).setDuration(150).start()
    stack?.cardDragChanged(this, isDragging = true)
  }

  private fun panEnded(translation: Float, velocity: Float, cancelled: Boolean) {
    val isDismissDirection = if (isBottom) translation > 0 else translation < 0
    val shouldDismiss = abs(translation) > 50 * density || abs(velocity) > 500 * density
    if (!cancelled && shouldDismiss && isDismissDirection) {
      swipeAway(velocity)
      return
    }
    isDragging = false
    view.animate()
      .translationY(restingTranslation)
      .scaleX(restingScale)
      .scaleY(restingScale)
      .setDuration(300)
      .setInterpolator(OvershootInterpolator(1f))
      .withEndAction(::motionSettled)
      .start()
    stack?.cardDragChanged(this, isDragging = false)
    timer?.resume()
  }

  /** Follows the finger toward the screen edge; away from it, it only gives up to 40dp. */
  private fun rubberBand(translation: Float): Float {
    val towardEdge = if (isBottom) translation > 0 else translation < 0
    if (towardEdge) return translation
    val screen = view.rootView.height.coerceAtLeast(1)
    return (abs(translation) / screen).coerceAtMost(1f) * 40 * density * (if (translation < 0) -1 else 1)
  }

  /** Flies off with the swipe's speed toward the screen edge, then leaves the stack. */
  private fun swipeAway(velocity: Float) {
    view.isEnabled = false
    stack?.cardSwipedAway(this)
    val distance = view.rootView.height * 0.5f * -placementSign
    // Faster swipes leave sooner, like heroui-native's velocity-based delay (up to 200 ms).
    val speed = (abs(velocity) / density).coerceAtMost(2000f)
    view.animate()
      .translationY(view.translationY + distance)
      .alpha(0f)
      .setDuration((250 - speed / 2000 * 130).toLong())
      .setInterpolator(DecelerateInterpolator())
      .withEndAction {
        isDragging = false
        stack?.cardFinishedExit(this)
      }
      .start()
  }
}
