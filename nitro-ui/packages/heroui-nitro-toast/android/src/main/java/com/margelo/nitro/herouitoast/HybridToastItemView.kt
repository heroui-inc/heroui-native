package com.margelo.nitro.herouitoast

import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.Frame
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.NitroViewGroup
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

/**
 * One toast's content: the root of an independent React tree. The layout engine writes the
 * content's frame here, which lays the root out and gives the stack its natural height.
 */
class HybridToastItemView private constructor(override val nativeState: ViewState) :
  HybridToastItemViewSpec(), NativeView, ViewOperations by nativeState {

  init {
    nativeState.bind(this)
  }

  /** The card showing this toast, which hears about size and option changes. */
  internal var card: ToastCard? = null

  /** The content's laid-out height, in dp. */
  internal var contentHeight = 0.0
    private set

  override var placement: ToastPlacement = ToastPlacement.TOP
    set(value) { field = value; optionsChanged() }
  override var isSwipeable: Boolean = true
    set(value) { field = value; optionsChanged() }
  override var isAnimated: Boolean = true
    set(value) { field = value; optionsChanged() }
  override var isStackStyleActive: Boolean = true
    set(value) { field = value; optionsChanged() }
  override var stackAnimation: ToastStackAnimation =
    ToastStackAnimation(1.0, 0.0, 0.3, 0.0, 10.0, 0.3, 1.0, 0.97, 0.3)
    set(value) { field = value; optionsChanged() }
  override var coverColor: Double? = null
    set(value) { field = value; optionsChanged() }
  override var surfaceCornerRadius: Double = 0.0
    set(value) { field = value; optionsChanged() }
  override var hasShadow: Boolean = false
    set(value) { field = value; optionsChanged() }
  override var surfaceX: Double = 0.0
    set(value) { if (field != value) { field = value; optionsChanged() } }
  override var surfaceWidth: Double = 0.0
    set(value) { if (field != value) { field = value; optionsChanged() } }

  override fun setFrame(frame: Frame) {
    // The root sits at the top-left of its card; only its size comes from the layout engine.
    nativeState.setFrame(Frame(0.0, 0.0, frame.width, frame.height))
    if (frame.height == contentHeight) return
    contentHeight = frame.height
    card?.let { it.stack?.cardContentLaidOut(it) }
  }

  private fun optionsChanged() {
    card?.let { it.stack?.relayout(animated = true) }
  }

  companion object : HybridToastItemViewSpec.Companion {
    override fun constructor() = HybridToastItemView(ViewState(NitroViewGroup(AndroidHost.context)))
  }
}
