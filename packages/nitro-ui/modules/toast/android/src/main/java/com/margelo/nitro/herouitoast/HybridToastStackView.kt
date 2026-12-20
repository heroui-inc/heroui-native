package com.margelo.nitro.herouitoast

import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callSync
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.renderer.ActivityAttachment
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

/**
 * The toast stack: the queue, the timers and the layout of every toast, shown in a `ToastLayer`
 * over the activity's content. The host is an empty, zero-size view in the page.
 */
class HybridToastStackView private constructor(override val nativeState: ViewState) :
  HybridToastStackViewSpec(), NativeView, ViewOperations by nativeState, ActivityAttachment {

  init {
    nativeState.bind(this)
    AndroidHost.register(this)
  }

  /** A recreated activity (rotation, theme change) gets the layer and its toasts. */
  override fun onActivityAttached(activity: FragmentActivity) {
    isHostAttached = true
    layer?.let { layer ->
      if (layer.parent == null) addToContent(activity, layer)
      relayout(animated = false)
    }
    val events = pendingEvents.toList()
    pendingEvents.clear()
    events.forEach(::emit)
  }

  override fun onActivityDetached() {
    isHostAttached = false
    layer?.let { (it.parent as? ViewGroup)?.removeView(it) }
  }

  /** Whether the JS runtime can take events; it can't while the activity is recreated. */
  private var isHostAttached = true
  /** Events from while the activity was recreated (an exit ending, a timer), sent once it's back. */
  private val pendingEvents = mutableListOf<() -> Unit>()

  /** Sends an event to JS now, or once the activity is back: a dropped one would leave JS out of step. */
  private fun emit(event: () -> Unit) {
    if (!isHostAttached) {
      pendingEvents.add(event)
      return
    }
    try {
      event()
    } catch (error: RuntimeException) {
      // Detached between the check and the call: send it once the activity is back.
      pendingEvents.add(event)
    }
  }

  override var insets: ToastInsets = ToastInsets(0.0, 0.0, 0.0, 0.0)
    set(value) { field = value; relayout(animated = true) }
  override var maxVisibleToasts: Double = 3.0
    set(value) { field = value; relayout(animated = true) }
  override var maxToasts: Double? = null
  override var onToastRemoved: Callback<(id: String) -> Unit>? = null
  override var onToastExited: Callback<(id: String) -> Unit>? = null

  /** Toasts in the order they were shown; the last is the front toast. */
  private val cards = mutableListOf<ToastCard>()
  /** Removed toasts still animating out. */
  private val leaving = mutableListOf<ToastCard>()
  private var layer: ToastLayer? = null
  private var isFrontDragged = false
  private val density get() = AndroidHost.context.resources.displayMetrics.density

  // --------------------------------------------------
  // Queue

  override fun show(item: HybridToastItemViewSpec, id: String, duration: Double) {
    require(item is HybridToastItemView) { "Unsupported toast item." }
    if (cards.any { it.id == id }) return
    val layer = showLayer()
    val card = ToastCard(id, item, AndroidHost.context)
    card.stack = this
    item.card = card
    card.timer = ToastTimer(duration) { remove(card, animated = true) }
    layer.addView(card.view)
    cards.add(card)
    syncLayer()
    // Over `maxToasts`: the oldest go at once, before the new toast's `onShow` (heroui-native's order).
    maxToasts?.let { max ->
      if (max >= 1) {
        val overflow = cards.size - max.toInt()
        if (overflow > 0) cards.take(overflow).forEach { remove(it, animated = false) }
      }
    }
    isFrontDragged = false
    relayout(animated = true)
    if (card.naturalHeight > 0) cardContentLaidOut(card)
  }

  override fun hide(ids: Array<String>) {
    val set = ids.toSet()
    cards.filter { it.id in set }.forEach { remove(it, animated = true) }
  }

  override fun hideFront() {
    cards.lastOrNull()?.let { remove(it, animated = true) }
  }

  override fun hideAll() {
    cards.toList().forEach { remove(it, animated = true) }
  }

  /** The JS runtime is going away (reload, unmount): drop every toast without animating. */
  override fun dispose() {
    cards.toList().forEach { remove(it, animated = false) }
    layer?.let { (it.parent as? ViewGroup)?.removeView(it) }
    layer = null
    super.dispose()
  }

  private fun remove(card: ToastCard, animated: Boolean) {
    val index = cards.indexOf(card)
    if (index < 0) return
    val isVisible = cards.size - 1 - index < visibleCount
    if (card === cards.last()) isFrontDragged = false
    cards.removeAt(index)
    card.isExiting = true
    card.timer?.cancel()
    leaving.add(card)
    syncLayer()
    emit { onToastRemoved?.callSync(card.id) }
    relayout(animated = true)
    card.exit(animated && isVisible) { cardFinishedExit(card) }
  }

  // --------------------------------------------------
  // Card events

  /** The card's content has a height: lay the stack out, and enter it the first time. */
  internal fun cardContentLaidOut(card: ToastCard) {
    if (card.naturalHeight <= 0) return
    relayout(animated = true)
    val index = cards.indexOf(card)
    if (index >= 0) card.enter(isVisible = cards.size - 1 - index < visibleCount)
  }

  /** While the front toast is dragged, the toasts behind it show their content. */
  internal fun cardDragChanged(card: ToastCard, isDragging: Boolean) {
    if (card !== cards.lastOrNull()) return
    isFrontDragged = isDragging
    relayout(animated = true)
  }

  /** A swipe dismissed the card: it leaves the queue now and the card flies off itself. */
  internal fun cardSwipedAway(card: ToastCard) {
    val index = cards.indexOf(card)
    if (index < 0) return
    cards.removeAt(index)
    card.isExiting = true
    card.timer?.cancel()
    leaving.add(card)
    isFrontDragged = false
    syncLayer()
    emit { onToastRemoved?.callSync(card.id) }
    relayout(animated = true)
  }

  internal fun cardFinishedExit(card: ToastCard) {
    if (!leaving.remove(card)) return
    layer?.removeView(card.view)
    card.item.card = null
    syncLayer()
    emit { onToastExited?.callSync(card.id) }
    if (cards.isEmpty() && leaving.isEmpty()) layer?.visibility = View.GONE
  }

  // --------------------------------------------------
  // Layout

  private val visibleCount get() = maxVisibleToasts.toInt().coerceAtLeast(1)

  /**
   * Puts every toast at its place: the front toast at its own height, the ones behind it at the
   * front toast's height, offset and scaled per step back, fading out past `maxVisibleToasts`.
   */
  internal fun relayout(animated: Boolean) {
    val layer = layer ?: return
    if (layer.width == 0) {
      layer.post { relayout(animated = false) }
      return
    }
    val left = (insets.left * density).toInt()
    val width = (layer.width - (insets.left + insets.right) * density).toInt().coerceAtLeast(0)
    val frontHeight = cards.lastOrNull()?.naturalHeight ?: 0f
    val bottomOffset = bottomOffset(layer)
    cards.forEachIndexed { index, card ->
      val depth = cards.size - 1 - index
      val isFront = depth == 0
      val height = if (isFront || !card.item.isStackStyleActive) card.naturalHeight else frontHeight
      val isBottom = card.item.placement == ToastPlacement.BOTTOM
      val anchor = if (isBottom) layer.height - bottomOffset else (insets.top * density).toFloat()
      val sign = if (isBottom) -1f else 1f
      // Hidden until its content has a height, so nothing flashes at zero height.
      val position = if (card.naturalHeight > 0) {
        ToastStackPosition(depth, visibleCount, card.item.stackAnimation, sign)
      } else {
        ToastStackPosition(visibleCount, visibleCount, card.item.stackAnimation, sign)
      }
      card.apply(left, width, anchor, height, position, covered = !isFront, fullCoverCleared = isFrontDragged, animated = animated)
    }
    layer.requestLayout()
  }

  /** How far bottom toasts sit from the layer's bottom edge: above the keyboard while it's up. */
  private fun bottomOffset(layer: ToastLayer): Float {
    val inset = (insets.bottom * density).toFloat()
    // The larger of the two, so a keyboard that's nearly closed doesn't take the toast past its
    // inset and snap back once it's gone.
    return if (layer.keyboardHeight > 0) maxOf(layer.keyboardHeight + 12 * density, inset) else inset
  }

  /**
   * A keyboard frame: bottom toasts move with it. Only their anchors change and they're placed
   * at once, without a layout pass up the window or restarting their animations, so they keep up
   * with the keyboard.
   */
  private fun keyboardMoved() {
    val layer = layer ?: return
    val anchor = layer.height - bottomOffset(layer)
    for (card in cards + leaving) {
      if (card.item.placement != ToastPlacement.BOTTOM) continue
      card.moveAnchor(anchor)
      card.layoutIn()
    }
  }

  // --------------------------------------------------
  // Layer

  /** The layer lays out every card on screen, leaving ones included. */
  private fun syncLayer() {
    layer?.cards = cards + leaving
  }

  private fun showLayer(): ToastLayer {
    layer?.let {
      it.visibility = View.VISIBLE
      return it
    }
    // The app context, not the activity's: the layer moves to a recreated activity.
    val next = ToastLayer(
      AndroidHost.context,
      onKeyboardChanged = ::keyboardMoved,
      onSizeChanged = { relayout(animated = false) },
    )
    addToContent(AndroidHost.activity, next)
    layer = next
    return next
  }

  private fun addToContent(activity: FragmentActivity, layer: ToastLayer) {
    activity.findViewById<ViewGroup>(android.R.id.content)
      .addView(layer, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
  }

  companion object : HybridToastStackViewSpec.Companion {
    override fun constructor(): HybridToastStackView {
      val placeholder = FrameLayout(AndroidHost.context)
      placeholder.visibility = View.INVISIBLE
      return HybridToastStackView(ViewState(placeholder))
    }
  }
}
