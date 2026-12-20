package com.margelo.nitro.herouitoast

import android.content.Context
import android.graphics.Outline
import android.view.View
import android.view.ViewGroup
import android.view.ViewOutlineProvider

/**
 * Shows a toast's React content, clipped to its rounded rectangle and to the height the stack
 * gives it (the front toast's, while stacked behind it). The content root lays itself out at its
 * own size; this only keeps it at the top-left corner. Its outline also casts the toast shadow.
 */
internal class ToastClipView(context: Context) : ViewGroup(context) {
  var cornerRadius = 0f
    set(value) {
      if (field == value) return
      field = value
      invalidateOutline()
    }

  init {
    clipToOutline = true
    outlineProvider = object : ViewOutlineProvider() {
      override fun getOutline(view: View, outline: Outline) {
        outline.setRoundRect(0, 0, view.width, view.height, cornerRadius)
      }
    }
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    for (i in 0 until childCount) {
      val child = getChildAt(i)
      child.layout(0, 0, child.width, child.height)
    }
  }
}
