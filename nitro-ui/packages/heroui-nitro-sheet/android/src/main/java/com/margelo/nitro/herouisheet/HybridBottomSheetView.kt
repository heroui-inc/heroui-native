package com.margelo.nitro.herouisheet

import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.ScrollView
import androidx.core.view.NestedScrollingChild
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.callOnUI
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

/** `DETENT_AUTO` and `DETENT_PEEK` from the spec. */
internal const val DETENT_AUTO = -1.0
internal const val DETENT_PEEK = -2.0

/**
 * The sheet on Material's `BottomSheetBehavior`. The host is an empty, zero-size view in the
 * page; presenting adds a `SheetOverlay` over the activity's content that shows its
 * `BottomSheetContentView` child's fragment.
 */
class HybridBottomSheetView private constructor(override val nativeState: ViewState) :
  HybridBottomSheetViewSpec(), NativeView, ViewOperations by nativeState {

  override var content: HybridBottomSheetContentViewSpec? = null
    set(value) {
      if (value === field) return
      val previous = field as? HybridBottomSheetContentView
      if (previous != null) {
        // Removing the content of an open sheet closes it (and the sheets over it) without a user dismissal.
        if (previous.sheet === this) {
          SheetStack.above(this).asReversed().forEach { it.overlay?.close(animated = false, report = true) }
          overlay?.close(animated = false, report = false)
          previous.sheet = null
        }
      }
      field = value
      (value as? HybridBottomSheetContentView)?.sheet = this
    }

  private val sheetContent: HybridBottomSheetContentView?
    get() = content as? HybridBottomSheetContentView

  internal var overlay: SheetOverlay? = null
    private set

  /** The height of the sheet's children, in pixels, for the `auto` detent. */
  internal var contentHeight = 0
    private set

  init {
    // Tags the placeholder with its state, which the parent view group reads to lay it out.
    nativeState.bind(this)
  }

  override var detents: DoubleArray = doubleArrayOf(0.5)
    set(value) { field = value; overlay?.updateOptions() }
  override var maxContentHeight: Double? = null
    set(value) { field = value; overlay?.updateOptions() }
  override var grabber: Boolean = true
    set(value) { field = value; overlay?.updateOptions() }
  override var sheetCornerRadius: Double? = null
    set(value) { field = value; overlay?.updateOptions() }
  override var sheetBackgroundColor: Double? = null
    set(value) { field = value; overlay?.updateOptions() }
  override var dismissible: Boolean = true
    set(value) { field = value; overlay?.updateOptions() }
  override var draggable: Boolean = true
    set(value) { field = value; overlay?.updateOptions() }
  override var dimmed: Boolean = true
    set(value) { field = value; overlay?.updateOptions() }
  override var dimmedDetentIndex: Double = 0.0
    set(value) { field = value; overlay?.updateOptions() }
  override var dimColor: Double? = null
    set(value) { field = value; overlay?.updateOptions() }
  override var dimOpacity: Double? = null
    set(value) { field = value; overlay?.updateOptions() }
  override var dimBlur: String? = null
    set(value) { field = value; overlay?.updateOptions() }

  /**
   * `scrollableRef`. Material's behavior lets the first nested-scrolling child in the
   * sheet scroll once the sheet is expanded and drags the sheet before that.
   */
  override var scrollable: HybridViewSpec? = null
    set(value) {
      field = value
      val root = (value as? NativeView)?.nativeState?.view ?: return
      scrollingChild(root)?.isNestedScrollingEnabled = true
    }

  override var onWillPresent: Callback<(info: DetentInfo) -> Unit>? = null
  override var onDidPresent: Callback<(info: DetentInfo) -> Unit>? = null
  override var onWillDismiss: Callback<() -> Unit>? = null
  override var onDidDismiss: Callback<() -> Unit>? = null
  override var onDismissAttempt: Callback<() -> Unit>? = null
  override var onDetentChange: Callback<(info: DetentInfo) -> Unit>? = null
  override var onDragBegin: Callback<(info: DetentInfo) -> Unit>? = null
  override var onDragChange: Callback<(info: DetentInfo) -> Unit>? = null
  override var onDragEnd: Callback<(info: DetentInfo) -> Unit>? = null
  override var onPositionChange: Callback<(info: DetentInfo, realtime: Boolean) -> Unit>? = null
  override var onBackPress: Callback<() -> Boolean>? = null

  override fun present(index: Double, animated: Boolean): Promise<Unit> {
    val sheetContent = sheetContent ?: throw IllegalStateException("The sheet has no content to present.")
    val target = checkedIndex(index)
    val open = overlay
    if (open != null) return open.moveTo(target)
    val sheet = SheetOverlay(AndroidHost.activity, this, sheetContent)
    overlay = sheet
    SheetStack.push(this)
    return sheet.open(target, animated)
  }

  override fun resize(index: Double): Promise<Unit> {
    val target = checkedIndex(index)
    return overlay?.moveTo(target) ?: resolvedPromise()
  }

  override fun dismiss(animated: Boolean): Promise<Unit> {
    val open = overlay ?: return resolvedPromise()
    // The sheets over this one close with it.
    SheetStack.above(this).asReversed().forEach { it.overlay?.close(animated, report = true) }
    return open.close(animated, report = true)
  }

  override fun dismissStack(animated: Boolean): Promise<Unit> {
    val above = SheetStack.above(this)
    if (above.isEmpty()) return resolvedPromise()
    val closing = above.asReversed().mapNotNull { it.overlay?.close(animated, report = true) }
    return closing.lastOrNull() ?: resolvedPromise()
  }

  /**
   * The JS runtime is going away (reload, unmount): close an open sheet without reporting it, so no
   * empty sheet is left over the next app.
   */
  override fun dispose() {
    overlay?.close(animated = false, report = false)
    super.dispose()
  }

  internal fun contentHeightChanged(height: Int) {
    if (height == contentHeight) return
    contentHeight = height
    if (detents.any { it == DETENT_AUTO }) overlay?.updateOptions()
  }

  internal fun overlayClosed(closed: SheetOverlay) {
    if (overlay === closed) overlay = null
    SheetStack.remove(this)
  }

  /** The footer slot, kept at the sheet's visible bottom edge by the overlay. */
  override var footer: HybridViewSpec? = null
    set(value) {
      footerView?.removeOnLayoutChangeListener(footerLayoutListener)
      field = value
      footerView?.addOnLayoutChangeListener(footerLayoutListener)
      overlay?.updateFooter()
    }

  private val footerLayoutListener = View.OnLayoutChangeListener { view, _, _, _, _, _, _, _, _ ->
    view.post { overlay?.updateFooter() }
  }

  internal val footerView: View?
    get() = (footer as? NativeView)?.nativeState?.view

  /** The view itself for a ScrollView, or the first scrolling view inside it for a List. */
  private fun scrollingChild(view: View): View? {
    if (view is ScrollView || view is NestedScrollingChild) return view
    if (view !is ViewGroup) return null
    for (i in 0 until view.childCount) scrollingChild(view.getChildAt(i))?.let { return it }
    return null
  }

  private fun checkedIndex(index: Double): Int {
    val count = detents.size.coerceAtLeast(1)
    require(index >= 0 && index.toInt() < count) { "Detent index $index is out of range for $count detents." }
    return index.toInt()
  }

  companion object : HybridBottomSheetViewSpec.Companion {
    override fun constructor(): HybridBottomSheetView {
      val placeholder = FrameLayout(AndroidHost.context)
      placeholder.visibility = View.INVISIBLE
      return HybridBottomSheetView(ViewState(placeholder))
    }
  }
}
