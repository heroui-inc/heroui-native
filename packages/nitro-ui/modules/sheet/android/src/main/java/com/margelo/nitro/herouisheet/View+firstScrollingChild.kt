package com.margelo.nitro.herouisheet

import android.view.View
import android.view.ViewGroup
import android.widget.ScrollView
import androidx.core.view.NestedScrollingChild

/**
 * This view if it scrolls, otherwise the first scrolling view inside it (depth first): a
 * ScrollView itself, or a List's RecyclerView.
 */
internal fun View.firstScrollingChild(): View? {
  if (this is ScrollView || this is NestedScrollingChild) return this
  if (this !is ViewGroup) return null
  for (i in 0 until childCount) getChildAt(i).firstScrollingChild()?.let { return it }
  return null
}
