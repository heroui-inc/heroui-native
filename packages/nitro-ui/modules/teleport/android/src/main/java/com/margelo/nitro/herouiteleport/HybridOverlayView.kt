package com.margelo.nitro.herouiteleport

import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.fragment.app.FragmentContainerView
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callSync
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

/**
 * The `root` portal host's layer, above everything: the content's fragment is added above the activity's content,
 * over any sheet layers added before it. It sits in the page as an empty, zero-size view.
 */
class HybridOverlayView private constructor(override val nativeState: ViewState) :
  HybridOverlayViewSpec(), NativeView, ViewOperations by nativeState {

  init {
    // Tags the placeholder with its state, which the parent view group reads to lay it out.
    nativeState.bind(this)
  }

  override var content: HybridOverlayContentViewSpec? = null
    set(value) {
      if (value === field) return
      val wasShown = container != null
      if (wasShown) hide()
      field = value
      if (wasShown) show()
    }

  override var isVisible: Boolean = false
    set(value) {
      if (value == field) return
      field = value
      if (value) show() else hide()
    }

  override var onBackPress: Callback<() -> Boolean>? = null

  private var container: FragmentContainerView? = null

  private val back = object : OnBackPressedCallback(true) {
    override fun handleOnBackPressed() {
      if (onBackPress?.callSync() == true) return
      // Not handled: pass Back on to whatever is below the overlay.
      isEnabled = false
      AndroidHost.activity.onBackPressedDispatcher.onBackPressed()
      isEnabled = true
    }
  }

  private fun show() {
    val overlayContent = content as? HybridOverlayContentView ?: return
    if (container != null) return
    val activity = AndroidHost.activity
    val root = FragmentContainerView(activity)
    root.id = View.generateViewId()
    // Touches the content doesn't handle stop here instead of falling through to the page below
    // (a drag on the backdrop would scroll it). iOS gets this from presenting a controller.
    root.setOnTouchListener { _, _ -> true }
    activity.findViewById<ViewGroup>(android.R.id.content)
      .addView(root, FrameLayout.LayoutParams(MATCH, MATCH))
    activity.supportFragmentManager.beginTransaction().add(root.id, overlayContent.fragment).commitNow()
    activity.onBackPressedDispatcher.addCallback(back)
    container = root
  }

  private fun hide() {
    val root = container ?: return
    container = null
    back.remove()
    val activity = AndroidHost.activity
    (content as? HybridOverlayContentView)?.let {
      activity.supportFragmentManager.beginTransaction().remove(it.fragment).commitNowAllowingStateLoss()
    }
    (root.parent as? ViewGroup)?.removeView(root)
  }

  /** The JS runtime is going away (reload, unmount): remove the layer so nothing is left over the app. */
  override fun dispose() {
    hide()
    super.dispose()
  }

  companion object : HybridOverlayViewSpec.Companion {
    private const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT

    override fun constructor(): HybridOverlayView {
      val placeholder = FrameLayout(AndroidHost.context)
      placeholder.visibility = View.INVISIBLE
      return HybridOverlayView(ViewState(placeholder))
    }
  }
}
