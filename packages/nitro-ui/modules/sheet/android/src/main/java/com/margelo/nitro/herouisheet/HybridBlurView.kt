package com.margelo.nitro.herouisheet

import android.graphics.Color
import android.graphics.RenderEffect
import android.graphics.Shader
import android.os.Build
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

/** The blur radius at full intensity, in dp, like the sheet's `dimBlur`. */
private const val MAX_BLUR_RADIUS = 30f

/**
 * Blurs what is behind it, like the sheet's `dimBlur`: on Android 12+ it blurs the app's views
 * below its full-window layer (the activity content's children under the layer that holds it).
 * The blur follows the opacity of its parents every frame, so a fading backdrop fades the blur.
 * Older Android versions tint instead, like expo-blur's default on Android.
 */
class HybridBlurView private constructor(override val nativeState: ViewState) :
  HybridBlurViewSpec(), NativeView, ViewOperations by nativeState {

  private val view get() = nativeState.view
  private val density = AndroidHost.context.resources.displayMetrics.density
  private val supportsBlur = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
  private var blurred: List<View> = emptyList()
  private var radius = 0f

  private val followOpacity = ViewTreeObserver.OnPreDrawListener {
    updateBlur()
    true
  }

  init {
    nativeState.bind(this)
    view.addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
      override fun onViewAttachedToWindow(v: View) {
        v.viewTreeObserver.addOnPreDrawListener(followOpacity)
        updateBlur()
      }

      override fun onViewDetachedFromWindow(v: View) {
        v.viewTreeObserver.removeOnPreDrawListener(followOpacity)
        clearBlur()
      }
    })
  }

  override var blurStyle: String? = null
    set(value) { field = value; applyTint(); updateBlur() }

  override var intensity: Double = 1.0
    set(value) { field = value; applyTint(); updateBlur() }

  /** Below Android 12 there is no blur, so the view tints: darker for dark styles, lighter otherwise. */
  private fun applyTint() {
    val style = blurStyle
    if (supportsBlur || style == null) {
      view.setBackgroundColor(Color.TRANSPARENT)
      return
    }
    val isDark = style.contains("dark")
    val alpha = ((if (isDark) 0.5 else 0.35) * intensity.coerceIn(0.0, 1.0) * 255).toInt()
    view.setBackgroundColor(if (isDark) Color.argb(alpha, 0, 0, 0) else Color.argb(alpha, 255, 255, 255))
  }

  private fun updateBlur() {
    if (!supportsBlur || !view.isAttachedToWindow || blurStyle == null) {
      clearBlur()
      return
    }
    // The layer holding this view is a direct child of the activity's content; blur what is below it.
    val content = view.rootView.findViewById<ViewGroup>(android.R.id.content) ?: return
    var layer: View = view
    var opacity = view.alpha
    while (layer.parent !== content) {
      val parent = layer.parent as? View ?: return
      layer = parent
      opacity *= layer.alpha
    }
    val next = intensity.toFloat().coerceIn(0f, 1f) * opacity * MAX_BLUR_RADIUS * density
    val below = (0 until content.indexOfChild(layer)).map(content::getChildAt)
    if (next == radius && below == blurred) return
    clearBlur()
    radius = next
    if (next < 0.5f) return
    val effect = RenderEffect.createBlurEffect(next, next, Shader.TileMode.CLAMP)
    below.forEach { it.setRenderEffect(effect) }
    blurred = below
  }

  private fun clearBlur() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) blurred.forEach { it.setRenderEffect(null) }
    blurred = emptyList()
    radius = 0f
  }

  override fun dispose() {
    clearBlur()
    super.dispose()
  }

  companion object : HybridBlurViewSpec.Companion {
    override fun constructor(): HybridBlurView = HybridBlurView(ViewState(View(AndroidHost.context)))
  }
}
