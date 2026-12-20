package com.margelo.nitro.herouiteleport

import com.margelo.nitro.renderer.Frame
import com.margelo.nitro.renderer.HybridViewController
import com.margelo.nitro.renderer.HybridViewControllerSpec
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.NitroFragment
import com.margelo.nitro.renderer.ViewOperations

/**
 * The overlay's content: a React host whose view is its own view controller's root. Its
 * `OverlayView` parent shows the controller's fragment above everything else.
 */
class HybridOverlayContentView private constructor(private val controller: HybridViewController) :
  HybridOverlayContentViewSpec(), NativeView, ViewOperations by controller.rootState {
  override val nativeState
    get() = controller.rootState

  override val viewController: HybridViewControllerSpec
    get() = controller

  init {
    nativeState.bind(this)
  }

  internal val fragment: NitroFragment
    get() = controller.fragment

  /** The fragment fills the window; the solved frame isn't needed. */
  override fun setFrame(frame: Frame) {
    nativeState.layoutFrame = frame
  }

  companion object : HybridOverlayContentViewSpec.Companion {
    override fun constructor() = HybridOverlayContentView(HybridViewController())
  }
}
