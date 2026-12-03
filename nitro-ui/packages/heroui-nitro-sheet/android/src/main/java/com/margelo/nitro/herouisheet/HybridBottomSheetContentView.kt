package com.margelo.nitro.herouisheet

import com.margelo.nitro.renderer.Frame
import com.margelo.nitro.renderer.HybridViewController
import com.margelo.nitro.renderer.HybridViewControllerSpec
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.NitroFragment
import com.margelo.nitro.renderer.ViewOperations

/**
 * The sheet's content: a React host whose view is its own view controller's root, like a
 * navigation screen. Its `BottomSheetView` parent shows the controller's fragment in the sheet.
 */
class HybridBottomSheetContentView private constructor(private val controller: HybridViewController) :
  HybridBottomSheetContentViewSpec(), NativeView, ViewOperations by controller.rootState {
  override val nativeState
    get() = controller.rootState

  override val viewController: HybridViewControllerSpec
    get() = controller

  init {
    nativeState.bind(this)
  }

  internal val fragment: NitroFragment
    get() = controller.fragment

  /** The sheet presenting this content. */
  internal var sheet: HybridBottomSheetView? = null

  /**
   * The layout engine writes the solved frame of this React root back here. The sheet places the
   * fragment itself; the solved height is the content's, which sizes `auto` detents.
   */
  override fun setFrame(frame: Frame) {
    nativeState.layoutFrame = frame
    sheet?.contentHeightChanged((frame.height * nativeState.density).toInt())
  }

  companion object : HybridBottomSheetContentViewSpec.Companion {
    override fun constructor() = HybridBottomSheetContentView(HybridViewController())
  }
}
