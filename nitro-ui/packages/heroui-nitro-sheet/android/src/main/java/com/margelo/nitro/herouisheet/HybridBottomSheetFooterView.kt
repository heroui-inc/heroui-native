package com.margelo.nitro.herouisheet

import android.view.View
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.NitroViewGroup
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

/**
 * The footer slot's container. When it joins the window it finds the sheet it is shown in and
 * registers itself; that sheet keeps it at its visible bottom edge while it rests below its
 * largest detent, and leaves the bottom inset out of `auto` (the footer is padded by it).
 */
class HybridBottomSheetFooterView private constructor(override val nativeState: ViewState) :
  HybridBottomSheetFooterViewSpec(), NativeView, ViewOperations by nativeState, View.OnAttachStateChangeListener {

  private var sheet: HybridBottomSheetView? = null

  init {
    nativeState.bind(this)
    nativeState.view.addOnAttachStateChangeListener(this)
  }

  override fun onViewAttachedToWindow(view: View) {
    sheet = view.enclosingBottomSheet()
    sheet?.footerAttached(view)
  }

  override fun onViewDetachedFromWindow(view: View) {
    sheet?.footerDetached(view)
    sheet = null
  }

  /** Unmounted: leave the sheet and drop the listener, which holds this object through its view. */
  override fun dispose() {
    onViewDetachedFromWindow(nativeState.view)
    nativeState.view.removeOnAttachStateChangeListener(this)
    super.dispose()
  }

  companion object : HybridBottomSheetFooterViewSpec.Companion {
    override fun constructor() = HybridBottomSheetFooterView(ViewState(NitroViewGroup(AndroidHost.context)))
  }
}
