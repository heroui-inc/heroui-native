package com.margelo.nitro.herouitoast

import android.content.Context
import android.graphics.Color
import android.graphics.Outline
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.view.MotionEvent
import android.view.VelocityTracker
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import kotlin.math.abs

/**
 * A toast's container: it takes the stack position (translation, scale, alpha) and the swipe, and
 * lays out the `clip` with the content plus the two covers that hide a stacked toast's content
 * (heroui-native's toast covers, reaching 2dp past the bottom edge).
 *
 * Touch: any touch pauses the timer (`onTouchStart` / `onTouchEnd`); a vertical drag past the
 * touch slop is taken from the content (its buttons get a cancel) and reported as a pan.
 */
internal class ToastCardView(context: Context) : ViewGroup(context) {
  val clip = ToastClipView(context)
  val cover = View(context)
  val coverEdge = View(context)
  private val coverShape = GradientDrawable()
  private val coverEdgeShape = GradientDrawable()
  private val density = resources.displayMetrics.density
  private val touchSlop = ViewConfiguration.get(context).scaledTouchSlop

  var isSwipeEnabled = true

  /**
   * heroui's overlay shadow: soft and light, from the surface's outline. A higher elevation spreads
   * it like the iOS shadow; lighter shadow colors (Android 9+) keep it as faint.
   */
  var hasShadow = false
    set(value) {
      if (field == value) return
      field = value
      elevation = if (value) 10 * density else 0f
    }
  var onTouchStart: () -> Unit = {}
  var onTouchEnd: () -> Unit = {}
  var onPanStart: () -> Unit = {}
  /** Translation in px since the touch went down. */
  var onPanMove: (Float) -> Unit = {}
  /** Translation in px and velocity in px/s; `cancelled` when the system took the touch. */
  var onPanEnd: (Float, Float, Boolean) -> Unit = { _, _, _ -> }

  private var downY = 0f
  private var isPanning = false
  private var velocity: VelocityTracker? = null

  init {
    clipChildren = false
    // The toast shadow comes from this rounded outline, not the clip's: an elevated child would
    // draw over its siblings, the covers.
    outlineProvider = object : ViewOutlineProvider() {
      override fun getOutline(view: View, outline: Outline) {
        val left = surfaceLeft(view.width)
        val right = left + surfaceWidth(view.width)
        val radius = clip.cornerRadius.coerceAtMost(minOf(right - left, view.height) / 2f)
        outline.setRoundRect(left, 0, right, view.height, radius)
      }
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      outlineSpotShadowColor = Color.argb(0x66, 0, 0, 0)
      outlineAmbientShadowColor = Color.argb(0x99, 0, 0, 0)
    }
    addView(clip)
    for ((view, shape) in listOf(cover to coverShape, coverEdge to coverEdgeShape)) {
      view.background = shape
      view.alpha = 0f
      view.isClickable = false
      view.importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      addView(view)
    }
  }

  /** The surface's left edge and width in px; a width of 0 is the card's full width. */
  private var surfaceX = 0
  private var surfaceW = 0

  private fun surfaceLeft(width: Int) = if (surfaceW > 0) surfaceX.coerceIn(0, width) else 0
  private fun surfaceWidth(width: Int) = if (surfaceW > 0) surfaceW.coerceAtMost(width - surfaceLeft(width)) else width

  /**
   * The toast surface: its color and radius for the covers, and its horizontal frame (px), which
   * may be narrower than the card (a centered pill). The shadow and the covers follow it.
   */
  fun setSurface(color: Int, radius: Float, left: Int, width: Int) {
    clip.cornerRadius = radius
    surfaceX = left
    surfaceW = width
    invalidateOutline()
    coverShape.setColor(color)
    coverShape.cornerRadius = radius
    coverEdgeShape.setColor(color)
    coverEdgeShape.cornerRadii = floatArrayOf(0f, 0f, 0f, 0f, radius, radius, radius, radius)
    requestLayout()
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val width = MeasureSpec.getSize(widthMeasureSpec)
    val height = MeasureSpec.getSize(heightMeasureSpec)
    setMeasuredDimension(width, height)
    val exact = { size: Int -> MeasureSpec.makeMeasureSpec(size, MeasureSpec.EXACTLY) }
    clip.measure(exact(width), exact(height))
    val extra = (2 * density).toInt()
    val surface = surfaceWidth(width)
    cover.measure(exact(surface), exact(height + extra))
    coverEdge.measure(exact(surface), exact((edgeRadius(surface, height) + extra).toInt()))
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    val width = r - l
    val height = b - t
    val extra = (2 * density).toInt()
    clip.layout(0, 0, width, height)
    val left = surfaceLeft(width)
    val right = left + surfaceWidth(width)
    cover.layout(left, 0, right, height + extra)
    val edgeHeight = (edgeRadius(right - left, height) + extra).toInt()
    coverEdge.layout(left, height + extra - edgeHeight, right, height + extra)
  }

  /** The corner radius the surface can show at this size (a pill's is half its height). */
  private fun edgeRadius(width: Int, height: Int) = clip.cornerRadius.coerceAtMost(minOf(width, height) / 2f)

  // --------------------------------------------------
  // Touch

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        downY = event.rawY
        isPanning = false
        velocity?.recycle()
        velocity = VelocityTracker.obtain()
        onTouchStart()
      }
    }
    velocity?.addMovement(event)
    val handled = super.dispatchTouchEvent(event)
    when (event.actionMasked) {
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
        if (!isPanning) onTouchEnd()
        velocity?.recycle()
        velocity = null
      }
    }
    // Keep the touch even when no child wants it, so a drag on the toast's padding still pans.
    return handled || isEnabled
  }

  override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
    if (!isSwipeEnabled) return false
    if (event.actionMasked == MotionEvent.ACTION_MOVE && abs(event.rawY - downY) > touchSlop) {
      startPan()
      return true
    }
    return false
  }

  override fun onTouchEvent(event: MotionEvent): Boolean {
    if (!isSwipeEnabled) return true
    when (event.actionMasked) {
      MotionEvent.ACTION_MOVE -> {
        if (!isPanning && abs(event.rawY - downY) > touchSlop) startPan()
        if (isPanning) onPanMove(event.rawY - downY)
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
        if (isPanning) {
          velocity?.computeCurrentVelocity(1000)
          isPanning = false
          onPanEnd(event.rawY - downY, velocity?.yVelocity ?: 0f, event.actionMasked == MotionEvent.ACTION_CANCEL)
        }
      }
    }
    return true
  }

  private fun startPan() {
    if (isPanning) return
    isPanning = true
    parent?.requestDisallowInterceptTouchEvent(true)
    onPanStart()
  }
}
