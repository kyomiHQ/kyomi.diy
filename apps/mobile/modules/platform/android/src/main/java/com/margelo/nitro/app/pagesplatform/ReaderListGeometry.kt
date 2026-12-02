// Public RecyclerView layout/adapter APIs. No cast to Nitro's private CellAdapter.
package com.margelo.nitro.app.pagesplatform
import android.graphics.Rect
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.LinearSmoothScroller
import androidx.recyclerview.widget.RecyclerView
import java.util.WeakHashMap

// One line in existing configureAccessibility: PagesReaderListKeys.set(target, options.identifier).
// The reader tags its actual recycled row root with "pages.reader.list:" + stock listItemId(type,key).
internal object PagesReaderListKeys {
  private val values = WeakHashMap<View, String>()
  fun set(view: View, identifier: String?) { if (identifier == null) values.remove(view) else values[view] = identifier }
  fun find(view: View): String? {
    values[view]?.takeIf { it.startsWith("pages.reader.list:") }?.let { return it.removePrefix("pages.reader.list:") }
    if (view is ViewGroup) for (i in 0 until view.childCount) find(view.getChildAt(i))?.let { return it }
    return null
  }
}
internal data class PagesVisibleListGeometry(val index: Int, val key: String?, val x: Double, val y: Double, val width: Double, val height: Double)
internal fun pagesReaderRecycler(view: View): RecyclerView? {
  if (view is RecyclerView) return view
  if (view is ViewGroup) for (i in 0 until view.childCount) pagesReaderRecycler(view.getChildAt(i))?.let { return it }
  return null
}
internal fun pagesReaderVisibleItems(list: RecyclerView, minimumItemVisiblePercent: Double): List<PagesVisibleListGeometry> {
  require(minimumItemVisiblePercent.isFinite() && minimumItemVisiblePercent in 0.0..100.0)
  val manager = list.layoutManager ?: return emptyList()
  val horizontal = manager.canScrollHorizontally()
  val viewport = Rect(0, 0, list.width, list.height)
  val density = list.resources.displayMetrics.density.toDouble()
  val result = ArrayList<PagesVisibleListGeometry>()
  for (i in 0 until list.childCount) {
    val child = list.getChildAt(i)
    val index = list.getChildAdapterPosition(child)
    if (index == RecyclerView.NO_POSITION) continue
    val frame = Rect(); manager.getDecoratedBoundsWithMargins(child, frame)
    val visible = Rect(frame)
    if (!visible.intersect(viewport)) continue
    val extent = if (horizontal) frame.width() else frame.height()
    val visibleExtent = if (horizontal) visible.width() else visible.height()
    if (extent <= 0 || visibleExtent <= 0 || visibleExtent.toDouble() / extent * 100 < minimumItemVisiblePercent) continue
    result.add(PagesVisibleListGeometry(index, PagesReaderListKeys.find(child), frame.left / density, frame.top / density, frame.width() / density, frame.height() / density))
  }
  return result.sortedBy { it.index }
}
private val readerIndexRequests=WeakHashMap<RecyclerView,Any>()
internal fun pagesReaderScrollToIndex(list: RecyclerView, index: Int, alignment: Double, animated: Boolean) {
  val token=Any();readerIndexRequests[list]=token
  pagesReaderScrollToIndexUntil(list,index,alignment,animated,android.os.SystemClock.uptimeMillis()+1500,token)
}
private fun pagesReaderScrollToIndexUntil(list: RecyclerView, index: Int, alignment: Double, animated: Boolean, deadline: Long, token: Any) {
  if(readerIndexRequests[list]!==token)return
  if(android.os.SystemClock.uptimeMillis()>deadline){readerIndexRequests.remove(list);return}
  require(index >= 0 && alignment.isFinite() && alignment in 0.0..1.0)
  val manager = list.layoutManager as? LinearLayoutManager ?: error("Reader requires the stock linear native List")
  val count = list.adapter?.itemCount ?: 0
  if (index >= count) { list.postDelayed({ pagesReaderScrollToIndexUntil(list, index, alignment, animated, deadline,token) }, 50); return }
  if (animated && manager.findViewByPosition(index) != null) {
    val scroller = object : LinearSmoothScroller(list.context) {
      override fun calculateDtToFit(viewStart: Int, viewEnd: Int, boxStart: Int, boxEnd: Int, snapPreference: Int): Int =
        boxStart + (((boxEnd - boxStart) - (viewEnd - viewStart)) * alignment).toInt() - viewStart
      override fun getVerticalSnapPreference() = SNAP_TO_START
      override fun getHorizontalSnapPreference() = SNAP_TO_START
    }
    scroller.targetPosition = index; manager.startSmoothScroll(scroller)
  } else {
    val child = manager.findViewByPosition(index)
    val available = if (manager.canScrollHorizontally()) list.width - list.paddingLeft - list.paddingRight else list.height - list.paddingTop - list.paddingBottom
    val extent = child?.let { if (manager.canScrollHorizontally()) manager.getDecoratedMeasuredWidth(it) else manager.getDecoratedMeasuredHeight(it) } ?: 0
    manager.scrollToPositionWithOffset(index, ((available - extent) * alignment).toInt())
    // Existing native reader retries an unmeasured row after50ms with animation disabled.
    if (child == null) list.postDelayed({ pagesReaderScrollToIndexUntil(list, index, alignment, false, deadline,token) }, 50)
  }
}
