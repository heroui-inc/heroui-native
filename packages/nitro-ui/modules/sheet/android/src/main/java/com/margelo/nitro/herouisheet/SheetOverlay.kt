package com.margelo.nitro.herouisheet

import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.RenderEffect
import android.graphics.Shader
import android.os.Build
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.coordinatorlayout.widget.CoordinatorLayout
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsAnimationCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.doOnLayout
import androidx.fragment.app.FragmentActivity
import androidx.fragment.app.FragmentContainerView
import com.google.android.material.bottomsheet.BottomSheetBehavior
import com.google.android.material.bottomsheet.BottomSheetDragHandleView
import com.google.android.material.color.MaterialColors
import com.google.android.material.shape.CornerFamily
import com.google.android.material.shape.MaterialShapeDrawable
import com.google.android.material.shape.ShapeAppearanceModel
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.callOnUI
import com.margelo.nitro.core.callSync
import com.margelo.nitro.renderer.ViewState

/** Material's scrim opacity for modal bottom sheets. */
private const val DEFAULT_DIM_OPACITY = 0.32f

/** The blur radius at full `dimOpacity`, in dp. */
private const val MAX_BLUR_RADIUS = 30f

/** Material's default top corner radius for bottom sheets, in dp. */
private const val DEFAULT_CORNER_RADIUS = 28f

/** The `peek` height when there is no header, footer or `BottomSheetPeek` yet, in dp. */
private const val DEFAULT_PEEK_HEIGHT = 150f

/**
 * The Android layout: no dialog window, but a `CoordinatorLayout` over the activity's
 * content with a dim layer and a sheet driven by `BottomSheetBehavior`. Staying in the activity's
 * window keeps the sheet under anything the app draws above it and lets it share the keyboard.
 */
internal class SheetOverlay(
  private val activity: FragmentActivity,
  private val owner: HybridBottomSheetView,
  private val content: HybridBottomSheetContentView,
) {
  private val density = activity.resources.displayMetrics.density
  private val root = CoordinatorLayout(activity)
  private val dim = View(activity)
  private val sheet = FrameLayout(activity)
  private val handle = BottomSheetDragHandleView(activity)
  private val container = FragmentContainerView(activity)
  private val background = MaterialShapeDrawable()
  private val behavior = BottomSheetBehavior<FrameLayout>()

  private var isOpen = false
  private var isClosing = false
  private var reportClose = true
  private var isDragging = false
  private var currentIndex = 0
  /** Detent heights in pixels, lowest first, for the current size. */
  private var heights = IntArray(0)

  // Promises waiting for the sheet: each settles exactly once.
  private var openPromise: Promise<Unit>? = null
  private val movePromises = mutableMapOf<Int, MutableList<Promise<Unit>>>()
  private val closePromises = mutableListOf<Promise<Unit>>()

  private val back = object : OnBackPressedCallback(true) {
    override fun handleOnBackPressed() {
      // Only the top sheet takes Back; the others wait under it.
      if (SheetStack.top !== owner) return
      if (owner.onBackPress?.callSync() == true) return
      if (owner.dismissible) owner.dismiss(true) else owner.onDismissAttempt?.callOnUI()
    }
  }

  init {
    dim.setBackgroundColor(Color.BLACK)
    dim.alpha = 0f
    dim.setOnClickListener {
      if (owner.dismissible) owner.dismiss(true) else owner.onDismissAttempt?.callOnUI()
    }
    root.addView(dim, CoordinatorLayout.LayoutParams(MATCH, MATCH))

    sheet.background = background
    // The sheet takes touches that land on it, so they don't reach the dim layer below.
    sheet.isClickable = true
    container.id = View.generateViewId()
    sheet.addView(container, FrameLayout.LayoutParams(MATCH, MATCH))
    // The grabber is drawn over the content instead of taking a row above it.
    sheet.addView(handle, FrameLayout.LayoutParams(WRAP, WRAP, Gravity.CENTER_HORIZONTAL or Gravity.TOP))
    // The sheet starts below the status bar, so the content inside doesn't need its top inset.
    ViewCompat.setOnApplyWindowInsetsListener(sheet) { _, insets ->
      val types = WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
      val bars = insets.getInsets(types)
      WindowInsetsCompat.Builder(insets).setInsets(types, Insets.of(bars.left, 0, bars.right, bars.bottom)).build()
    }
    val sheetLayout = CoordinatorLayout.LayoutParams(MATCH, MATCH)
    sheetLayout.behavior = behavior
    root.addView(sheet, sheetLayout)
    // The footer's place changes with the sheet's layout (detent heights, content size). Material
    // lays the sheet out at the top and offsets it afterwards, so read it once that is done.
    sheet.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> sheet.post { updateFooter() } }

    // The sheet rises with the keyboard. The activity keeps its bounds
    // (`adjustNothing` with edge-to-edge), so the sheet follows the animated IME insets itself.
    ViewCompat.setWindowInsetsAnimationCallback(
      root,
      object : WindowInsetsAnimationCompat.Callback(DISPATCH_MODE_CONTINUE_ON_SUBTREE) {
        override fun onPrepare(animation: WindowInsetsAnimationCompat) {
          if (animation.typeMask and WindowInsetsCompat.Type.ime() != 0) imeAnimations++
        }

        override fun onEnd(animation: WindowInsetsAnimationCompat) {
          if (animation.typeMask and WindowInsetsCompat.Type.ime() == 0) return
          imeAnimations = (imeAnimations - 1).coerceAtLeast(0)
          ViewCompat.getRootWindowInsets(root)?.let(::followKeyboard)
        }

        override fun onProgress(
          insets: WindowInsetsCompat,
          runningAnimations: MutableList<WindowInsetsAnimationCompat>,
        ): WindowInsetsCompat {
          followKeyboard(insets)
          return insets
        }
      },
    )
    // The final insets arrive before the animation starts: following them would snap the sheet to
    // its end position and then animate it again from the start, a visible jump.
    ViewCompat.setOnApplyWindowInsetsListener(root) { _, insets ->
      if (imeAnimations == 0) followKeyboard(insets)
      insets
    }

    behavior.isHideable = true
    behavior.state = BottomSheetBehavior.STATE_HIDDEN
    behavior.addBottomSheetCallback(object : BottomSheetBehavior.BottomSheetCallback() {
      override fun onStateChanged(bottomSheet: View, newState: Int) = stateChanged(newState)

      override fun onSlide(bottomSheet: View, slideOffset: Float) {
        updateDim()
        updateFooter()
        if (!isContentShown) revealContent()
        if (isDragging) owner.onDragChange?.callOnUI(info(currentIndex))
        owner.onPositionChange?.callOnUI(liveInfo(), true)
      }
    })
  }

  fun open(index: Int, animated: Boolean): Promise<Unit> {
    val promise = Promise<Unit>()
    openPromise = promise
    currentIndex = index
    activity.findViewById<ViewGroup>(android.R.id.content).addView(root, ViewGroup.LayoutParams(MATCH, MATCH))
    activity.supportFragmentManager.beginTransaction().add(container.id, content.fragment).commitNow()
    activity.onBackPressedDispatcher.addCallback(back)
    root.doOnLayout {
      updateOptions()
      owner.onWillPresent?.callOnUI(info(index))
      if (!animated) behavior.isHideable = owner.dismissible
      behavior.state = stateFor(index)
    }
    return promise
  }

  /** Moves the sheet to a detent. Resolves once it settles there. */
  fun moveTo(index: Int): Promise<Unit> {
    if (!isOpen) return openPromise ?: resolvedPromise()
    if (index == currentIndex && behavior.state == stateFor(index)) return resolvedPromise()
    val promise = Promise<Unit>()
    movePromises.getOrPut(index) { mutableListOf() }.add(promise)
    behavior.state = stateFor(index)
    return promise
  }

  /** Closes the sheet. Resolves once it is gone. */
  fun close(animated: Boolean, report: Boolean): Promise<Unit> {
    val promise = Promise<Unit>()
    closePromises.add(promise)
    if (isClosing) return promise
    reportClose = report
    isClosing = true
    if (report) owner.onWillDismiss?.callOnUI()
    behavior.isHideable = true
    if (animated && isOpen) behavior.state = BottomSheetBehavior.STATE_HIDDEN else teardown()
    return promise
  }

  /** Applies the detents, grabber, corners, background, dimming and dismissal to the sheet. */
  fun updateOptions() {
    val height = root.height
    if (height == 0) return
    val detents = if (owner.detents.isEmpty()) doubleArrayOf(1.0) else owner.detents
    val previousHeights = heights
    heights = detents.map { resolve(it, height) }.toIntArray()
    // Material places the sheet during layout, so new heights (an `auto` content size) need one.
    if (!heights.contentEquals(previousHeights)) sheet.requestLayout()
    behavior.maxHeight = heights.last()
    when (heights.size) {
      1 -> {
        behavior.isFitToContents = true
        behavior.skipCollapsed = true
      }
      2 -> {
        behavior.isFitToContents = true
        behavior.skipCollapsed = false
        behavior.peekHeight = heights.first()
      }
      else -> {
        behavior.isFitToContents = false
        behavior.skipCollapsed = false
        behavior.peekHeight = heights.first()
        behavior.halfExpandedRatio = (heights[1].toFloat() / height).coerceIn(0.01f, 0.99f)
        behavior.expandedOffset = height - heights[2]
      }
    }
    // A sheet that can't be dismissed can't be dragged off screen either.
    if (!isClosing) behavior.isHideable = owner.dismissible
    behavior.isDraggable = owner.draggable
    handle.visibility = if (owner.grabber) View.VISIBLE else View.GONE
    val radius = (owner.sheetCornerRadius?.toFloat() ?: DEFAULT_CORNER_RADIUS) * density
    background.shapeAppearanceModel = ShapeAppearanceModel.builder()
      .setTopLeftCorner(CornerFamily.ROUNDED, radius)
      .setTopRightCorner(CornerFamily.ROUNDED, radius)
      .build()
    val color = owner.sheetBackgroundColor?.let(ViewState::colorToArgb)
      ?: MaterialColors.getColor(activity, android.R.attr.colorBackground, "BottomSheetView")
    background.fillColor = ColorStateList.valueOf(color)
    dim.setBackgroundColor(owner.dimColor?.let(ViewState::colorToArgb) ?: Color.BLACK)
    updateDim()
    updateFooter()
  }

  /**
   * A detent's height in pixels: the content's height (`auto`)
   * or a fraction of the screen, plus the bottom inset the content sits above, capped by
   * `maxContentHeight` and below the status bar.
   */
  private fun resolve(detent: Double, screenHeight: Int): Int {
    val height = when (detent) {
      // A footer takes the bottom inset itself (it is padded by it).
      DETENT_AUTO -> owner.contentHeight + if (owner.footerView != null) 0 else bottomInset()
      DETENT_PEEK -> (DEFAULT_PEEK_HEIGHT * density).toInt() + bottomInset()
      else -> (screenHeight * detent).toInt() + bottomInset()
    }
    val limit = owner.maxContentHeight?.let { (it * density).toInt() } ?: Int.MAX_VALUE
    return minOf(height, limit, screenHeight - topInset()).coerceAtLeast(1)
  }

  private fun topInset(): Int {
    val insets = ViewCompat.getRootWindowInsets(root) ?: return 0
    return insets.getInsets(WindowInsetsCompat.Type.statusBars()).top
  }

  private fun bottomInset(): Int {
    val insets = ViewCompat.getRootWindowInsets(root) ?: return 0
    return insets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom
  }

  /**
   * Dims the content behind from `dimmedDetentIndex` up; below it the dim is clear and lets
   * touches through, like iOS's largest undimmed detent.
   */
  private fun updateDim() {
    val opacity = owner.dimOpacity?.toFloat() ?: DEFAULT_DIM_OPACITY
    val firstDimmed = owner.dimmedDetentIndex.toInt().coerceIn(0, (heights.size - 1).coerceAtLeast(0))
    val visible = root.height - sheet.top
    val dimStart = if (firstDimmed == 0) 0 else heights.getOrElse(firstDimmed - 1) { 0 }
    val dimFull = heights.getOrElse(firstDimmed) { 1 }
    val progress = if (dimFull <= dimStart) {
      if (visible >= dimFull) 1f else 0f
    } else {
      ((visible - dimStart).toFloat() / (dimFull - dimStart)).coerceIn(0f, 1f)
    }
    val active = owner.dimmed && progress > 0f
    dim.alpha = if (owner.dimmed) opacity * progress else 0f
    updateBlur(if (owner.dimmed && owner.dimBlur != null) progress * opacity else 0f)
    dim.isClickable = active
    // Without the dim, touches outside the sheet reach the app below.
    dim.visibility = if (active) View.VISIBLE else View.GONE
  }

  /**
   * The footer stays at the sheet's visible bottom edge (its padding
   * keeps its content above the navigation bar). The sheet is as tall as its largest detent and
   * slides down for the lower ones, so the footer moves up by the part below the screen.
   */
  fun updateFooter() {
    val footer = owner.footerView ?: return
    if (footer.parent == null || root.height == 0) return
    val rect = android.graphics.Rect(0, 0, footer.width, footer.height)
    // Throws when the footer isn't inside this sheet (yet).
    runCatching { sheet.offsetDescendantRectToMyCoords(footer, rect) }.getOrElse { return }
    val footerBottom = sheet.top + rect.bottom
    val limit = root.height
    footer.translationY = (limit - footerBottom).coerceAtMost(0).toFloat()
  }

  /** IME animations running now; the static insets listener waits while there are any. */
  private var imeAnimations = 0

  /** Moves the sheet up by the part of the keyboard above the navigation bar, keeping it below the status bar. */
  private fun followKeyboard(insets: WindowInsetsCompat) {
    val keyboard = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
    val navigation = insets.getInsets(WindowInsetsCompat.Type.navigationBars()).bottom
    val room = (sheet.top - topInset()).coerceAtLeast(0)
    // Material's behavior resets the sheet's own translation during IME animations, so the whole
    // overlay moves; the strip it uncovers at the bottom is behind the keyboard.
    root.translationY = -(keyboard - navigation).coerceIn(0, room).toFloat()
  }

  private var blurRadius = 0f

  /**
   * `dimBlur` on Android 12+: blurs the app's views behind this sheet (the content's
   * children below its overlay). Older versions only tint.
   */
  private fun updateBlur(intensity: Float) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return
    val radius = intensity * MAX_BLUR_RADIUS * density
    if (radius == blurRadius) return
    blurRadius = radius
    val parent = root.parent as? ViewGroup ?: return
    val effect = if (radius > 0.5f) RenderEffect.createBlurEffect(radius, radius, Shader.TileMode.CLAMP) else null
    for (i in 0 until parent.indexOfChild(root)) parent.getChildAt(i).setRenderEffect(effect)
  }

  private fun stateFor(index: Int): Int {
    val count = owner.detents.size.coerceAtLeast(1)
    return when {
      index >= count - 1 -> BottomSheetBehavior.STATE_EXPANDED
      index == 0 -> BottomSheetBehavior.STATE_COLLAPSED
      else -> BottomSheetBehavior.STATE_HALF_EXPANDED
    }
  }

  private fun indexFor(state: Int): Int? {
    val count = owner.detents.size.coerceAtLeast(1)
    return when (state) {
      BottomSheetBehavior.STATE_EXPANDED -> count - 1
      BottomSheetBehavior.STATE_COLLAPSED -> 0
      BottomSheetBehavior.STATE_HALF_EXPANDED -> 1
      else -> null
    }
  }

  /** The event payload: a fraction detent reports itself, `auto`/`peek` their height over the screen. */
  private fun info(index: Int): DetentInfo {
    val value = owner.detents.getOrElse(index) { 0.0 }
    val detent = if (value > 0) value else heights.getOrElse(index) { 0 }.toDouble() / root.height.coerceAtLeast(1)
    return DetentInfo(index.toDouble(), sheet.top / density.toDouble(), detent)
  }

  /** The payload while the sheet moves: a fractional index (-1 off screen) and the visible height over the screen. */
  private fun liveInfo(): DetentInfo {
    val screen = root.height.coerceAtLeast(1)
    val visible = (screen - sheet.top).coerceAtLeast(0).toFloat()
    val index = fractionalIndex(visible, heights)
    return DetentInfo(index.toDouble(), sheet.top / density.toDouble(), (visible / screen).toDouble())
  }

  /**
   * Views that load only while on screen (NitroUI's `Image`) recheck on scroll and global-layout
   * events. Material moves the sheet with `offsetTopAndBottom`, which fires neither, so content that
   * started below the screen would stay unloaded: tell them once the sheet is on screen and again
   * when it settles.
   */
  private var isContentShown = false

  private fun revealContent() {
    isContentShown = true
    sheet.viewTreeObserver.dispatchOnGlobalLayout()
  }

  private fun stateChanged(state: Int) {
    if (state != BottomSheetBehavior.STATE_DRAGGING && state != BottomSheetBehavior.STATE_SETTLING &&
      state != BottomSheetBehavior.STATE_HIDDEN) {
      revealContent()
    }
    if (state == BottomSheetBehavior.STATE_DRAGGING) {
      isDragging = true
      owner.onDragBegin?.callOnUI(info(currentIndex))
      return
    }
    // The first state after a drag (settling, or a detent when released in place) ends it.
    if (isDragging) {
      isDragging = false
      owner.onDragEnd?.callOnUI(info(indexFor(state) ?: currentIndex))
    }
    if (state == BottomSheetBehavior.STATE_HIDDEN) {
      owner.onPositionChange?.callOnUI(DetentInfo(-1.0, root.height / density.toDouble(), 0.0), false)
      if (isOpen || isClosing) {
        // A drag off screen is the user closing the sheet.
        if (!isClosing) {
          reportClose = true
          owner.onWillDismiss?.callOnUI()
        }
        isClosing = true
        teardown()
      }
      return
    }
    val index = indexFor(state) ?: return
    owner.onPositionChange?.callOnUI(info(index), false)
    if (!isOpen) {
      isOpen = true
      currentIndex = index
      openPromise?.resolve(Unit)
      openPromise = null
      owner.onDidPresent?.callOnUI(info(index))
      return
    }
    if (index != currentIndex) {
      currentIndex = index
      owner.onDetentChange?.callOnUI(info(index))
    }
    movePromises.remove(index)?.forEach { it.resolve(Unit) }
  }

  private fun teardown() {
    if (root.parent == null) return
    isContentShown = false
    updateBlur(0f)
    back.remove()
    activity.supportFragmentManager.beginTransaction().remove(content.fragment).commitNowAllowingStateLoss()
    (root.parent as? ViewGroup)?.removeView(root)
    isOpen = false
    owner.overlayClosed(this)
    // Every promise waiting on this sheet settles now that it is gone.
    openPromise?.resolve(Unit)
    openPromise = null
    movePromises.values.flatten().forEach { it.resolve(Unit) }
    movePromises.clear()
    closePromises.forEach { it.resolve(Unit) }
    closePromises.clear()
    if (reportClose) owner.onDidDismiss?.callOnUI()
  }

  private companion object {
    const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
    const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT
  }
}

/** Where `visible` sits between detent `heights` (lowest first): -1 at zero, 0 at the first detent, `size - 1` at the last. */
internal fun fractionalIndex(visible: Float, heights: IntArray): Float {
  val first = heights.firstOrNull()?.takeIf { it > 0 } ?: return -1f
  if (visible <= first) return visible / first - 1f
  for (i in 0 until heights.size - 1) {
    if (visible < heights[i + 1]) {
      val span = (heights[i + 1] - heights[i]).coerceAtLeast(1)
      return i + (visible - heights[i]) / span
    }
  }
  return (heights.size - 1).toFloat()
}
