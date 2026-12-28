package com.margelo.nitro.herouisheet

import android.view.View

/** Whether this view is `ancestor` or one of its descendants. */
internal fun View.isInside(ancestor: View): Boolean {
  var current: Any? = this
  while (current is View) {
    if (current === ancestor) return true
    current = current.parent
  }
  return false
}
