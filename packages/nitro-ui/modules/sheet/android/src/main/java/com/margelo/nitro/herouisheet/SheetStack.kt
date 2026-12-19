package com.margelo.nitro.herouisheet

import java.lang.ref.WeakReference

/**
 * The presented sheets, lowest first. Dismissing a sheet also closes every sheet presented over
 * it; the stack tells each of them it is gone.
 */
internal object SheetStack {
  private val entries = mutableListOf<WeakReference<HybridBottomSheetView>>()

  fun push(sheet: HybridBottomSheetView) {
    remove(sheet)
    entries.add(WeakReference(sheet))
  }

  fun remove(sheet: HybridBottomSheetView) {
    entries.removeAll { it.get() == null || it.get() === sheet }
  }

  /** The sheets presented over `sheet`, lowest first. */
  fun above(sheet: HybridBottomSheetView): List<HybridBottomSheetView> {
    val index = entries.indexOfFirst { it.get() === sheet }
    if (index == -1) return emptyList()
    return entries.drop(index + 1).mapNotNull { it.get() }
  }

  /** The presented sheet showing `content` (its content's root view). */
  fun showing(content: android.view.View): HybridBottomSheetView? =
    entries.firstNotNullOfOrNull { entry -> entry.get()?.takeIf { it.contentView === content } }

  /** The sheet on top, which takes Back. */
  val top: HybridBottomSheetView?
    get() = entries.lastOrNull { it.get() != null }?.get()
}
