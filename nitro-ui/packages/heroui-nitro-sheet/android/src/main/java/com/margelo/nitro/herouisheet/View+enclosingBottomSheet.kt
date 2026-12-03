package com.margelo.nitro.herouisheet

import android.view.View

/** The presented sheet whose content this view is inside, or null outside every sheet. */
internal fun View.enclosingBottomSheet(): HybridBottomSheetView? {
  var ancestor = parent
  while (ancestor is View) {
    SheetStack.showing(ancestor)?.let { return it }
    ancestor = ancestor.parent
  }
  return null
}
