package com.margelo.nitro.herouitoast

import android.content.Context
import android.view.ViewGroup
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsAnimationCompat
import androidx.core.view.WindowInsetsCompat

/**
 * The toast layer: a full-window view over the activity's content, drawn above everything added
 * to it later (presented sheets, dialogs) through its Z. It doesn't take touches itself, so only
 * touches landing on a toast stop here; the rest reach the app.
 *
 * Cards are placed by the stack (`ToastCard.layoutIn`). The keyboard's height is followed through
 * the IME insets, so bottom toasts stay above it.
 */
internal class ToastLayer(
  context: Context,
  private val onKeyboardChanged: () -> Unit,
  private val onSizeChanged: () -> Unit,
) : ViewGroup(context) {
  /** The keyboard's height over the bottom of the window, in px. */
  var keyboardHeight = 0
    private set
  var cards: List<ToastCard> = emptyList()
  /** The keyboard is animating: its height follows the animation's frames. */
  private var isImeAnimating = false

  init {
    clipChildren = false
    translationZ = 1000f * resources.displayMetrics.density
    ViewCompat.setOnApplyWindowInsetsListener(this) { _, insets ->
      // While the keyboard animates, the final insets arrive up front; the frames follow them.
      if (!isImeAnimating) updateKeyboard(insets)
      insets
    }
    ViewCompat.setWindowInsetsAnimationCallback(
      this,
      object : WindowInsetsAnimationCompat.Callback(DISPATCH_MODE_CONTINUE_ON_SUBTREE) {
        override fun onPrepare(animation: WindowInsetsAnimationCompat) {
          if (animation.isImeAnimation) isImeAnimating = true
        }

        override fun onProgress(
          insets: WindowInsetsCompat,
          running: MutableList<WindowInsetsAnimationCompat>,
        ): WindowInsetsCompat {
          if (running.any { it.isImeAnimation }) updateKeyboard(insets)
          return insets
        }

        override fun onEnd(animation: WindowInsetsAnimationCompat) {
          if (!animation.isImeAnimation) return
          isImeAnimating = false
          ViewCompat.getRootWindowInsets(this@ToastLayer)?.let(::updateKeyboard)
          // The keyboard moved bottom toasts without a layout pass: their images check they're on screen.
          if (isAttachedToWindow) viewTreeObserver.dispatchOnGlobalLayout()
        }
      },
    )
  }

  private fun updateKeyboard(insets: WindowInsetsCompat) {
    val height = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
    if (height == keyboardHeight) return
    keyboardHeight = height
    onKeyboardChanged()
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    // A new size (rotation, multi-window) moves the stack once this layout pass is done.
    if (oldw != 0 || oldh != 0) post(onSizeChanged)
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val width = MeasureSpec.getSize(widthMeasureSpec)
    val height = MeasureSpec.getSize(heightMeasureSpec)
    setMeasuredDimension(width, height)
    for (card in cards) card.measureIn()
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    for (card in cards) card.layoutIn()
  }
}
