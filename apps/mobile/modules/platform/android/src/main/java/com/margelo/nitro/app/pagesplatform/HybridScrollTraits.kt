// Stock native List remains its own adapter/delegate. Observe through public RecyclerView listeners.
package com.margelo.nitro.app.pagesplatform
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.inputmethod.InputMethodManager
import android.content.Context
import android.widget.ScrollView
import androidx.core.widget.NestedScrollView
import androidx.recyclerview.widget.RecyclerView
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView
import java.lang.ref.WeakReference
import java.util.WeakHashMap

private fun findScroll(view: View): View? {
  if (view is RecyclerView || view is ScrollView || view is NestedScrollView) return view
  if (view is ViewGroup) for (i in 0 until view.childCount) findScroll(view.getChildAt(i))?.let { return it }
  return null
}
private class RecyclerOffset(view: RecyclerView) : RecyclerView.OnScrollListener() {
  var y = if (view.canScrollVertically(-1)) view.computeVerticalScrollOffset() else 0
  override fun onScrolled(view: RecyclerView, dx: Int, dy: Int) {
    y = if (!view.canScrollVertically(-1)) 0 else y + dy
  }
}
class HybridScrollTraits : HybridScrollTraitsSpec() {
// Inside existing HybridScrollTraits, after matching Nitrogen spec changes.
override fun getVisibleListItems(view: HybridViewSpec, minimumItemVisiblePercent: Double): Array<VisibleListItem> {
  val list = pagesReaderRecycler((view as? NativeView)?.nativeState?.view ?: error("Reader host is not a native view"))
    ?: error("Reader host contains no native recycling list")
  return pagesReaderVisibleItems(list, minimumItemVisiblePercent).map {
    VisibleListItem(it.index.toDouble(), it.key, it.x, it.y, it.width, it.height)
  }.toTypedArray()
}
override fun scrollToListIndex(view: HybridViewSpec, index: Double, alignment: Double, animated: Boolean) {
  require(index.isFinite() && index >= 0 && index % 1.0 == 0.0)
  val list = pagesReaderRecycler((view as? NativeView)?.nativeState?.view ?: error("Reader host is not a native view"))
    ?: error("Reader host contains no native recycling list")
  pagesReaderScrollToIndex(list, index.toInt(), alignment, animated)
}

  private val offsets = WeakHashMap<RecyclerView, RecyclerOffset>()
  private fun target(view: HybridViewSpec): View = findScroll((view as? NativeView)?.nativeState?.view
    ?: error("Scroll host is not a native view")) ?: error("Scroll host contains no native scroll view")
  private fun tracker(view: RecyclerView): RecyclerOffset = offsets.getOrPut(view) {
    RecyclerOffset(view).also { view.addOnScrollListener(it) }
  }
  override fun observeScroll(view: HybridViewSpec, callback: Callback<(ScrollMetrics) -> Unit>): ListenerSubscription {
    val scroll = target(view)
    val density = scroll.resources.displayMetrics.density.toDouble()
    val recycler = scroll as? RecyclerView
    val position = recycler?.let { tracker(it) }
    var active = true
    var scheduled = false
    val weak = WeakReference(scroll)
    fun emit() {
      val current = weak.get() ?: return
      if (!active || scheduled) return
      scheduled = true
      current.post {
        scheduled = false
        if (active) {
          val height = current.height.toDouble()
          val contentHeight = when (current) {
            is RecyclerView -> current.computeVerticalScrollRange().toDouble()
            is ViewGroup -> if (current.childCount > 0) current.getChildAt(0).height.toDouble() else 0.0
            else -> height
          }
          val y = position?.y?.toDouble() ?: current.scrollY.toDouble()
          callback.callAndForget(ScrollMetrics(y / density, maxOf(0.0, contentHeight - height) / density,
            height / density, contentHeight / density,
            recycler?.scrollState == RecyclerView.SCROLL_STATE_DRAGGING,
            recycler?.scrollState == RecyclerView.SCROLL_STATE_SETTLING))
        }
      }
    }
    val treeListener = ViewTreeObserver.OnScrollChangedListener { emit() }
    val layoutListener = View.OnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> emit() }
    val recyclerListener = object : RecyclerView.OnScrollListener() {
      override fun onScrolled(view: RecyclerView, dx: Int, dy: Int) = emit()
      override fun onScrollStateChanged(view: RecyclerView, state: Int) = emit()
    }
    scroll.viewTreeObserver.addOnScrollChangedListener(treeListener)
    scroll.addOnLayoutChangeListener(layoutListener)
    recycler?.addOnScrollListener(recyclerListener)
    emit()
    return ListenerSubscription(Callback.native {
      active = false
      weak.get()?.let {
        if (it.viewTreeObserver.isAlive) it.viewTreeObserver.removeOnScrollChangedListener(treeListener)
        it.removeOnLayoutChangeListener(layoutListener)
        (it as? RecyclerView)?.removeOnScrollListener(recyclerListener)
      }
      Unit
    })
  }
  override fun scrollTo(view: HybridViewSpec, y: Double, animated: Boolean) {
    require(y.isFinite())
    val scroll = target(view)
    val pixels = (y * scroll.resources.displayMetrics.density).toInt()
    when (scroll) {
      is RecyclerView -> {
        val delta = pixels - tracker(scroll).y
        if (animated) scroll.smoothScrollBy(0, delta) else scroll.scrollBy(0, delta)
      }
      is ScrollView -> if (animated) scroll.smoothScrollTo(0, pixels) else scroll.scrollTo(0, pixels)
      is NestedScrollView -> if (animated) scroll.smoothScrollTo(0, pixels) else scroll.scrollTo(0, pixels)
    }
  }
  override fun configureScroll(view: HybridViewSpec, options: ScrollOptions) {
    val scroll = target(view)
    if (scroll is RecyclerView) pagesReaderConfigureCarousel(scroll, options.snapToInterval, options.decelerationRate?.let { it == DecelerationRate.FAST })
    // Zoom/inset-adjustment/indicatorInsets are iOS-only RN options; Android never applied them.
    val key = scroll
    dragDismissals.remove(key)?.let { (scroll as? RecyclerView)?.removeOnScrollListener(it) }
    if (options.keyboardDismissMode != null && options.keyboardDismissMode != KeyboardDismissMode.NONE) {
      val listener = object : RecyclerView.OnScrollListener() {
        override fun onScrollStateChanged(view: RecyclerView, state: Int) {
          if (state == RecyclerView.SCROLL_STATE_DRAGGING) {
            (view.context.getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager)
              .hideSoftInputFromWindow(view.windowToken, 0)
          }
        }
      }
      if (scroll is RecyclerView) { scroll.addOnScrollListener(listener); dragDismissals[key] = listener }
    }
  }
  private val dragDismissals = WeakHashMap<View, RecyclerView.OnScrollListener>()
  companion object : HybridScrollTraitsSpec.Companion { override fun constructor() = HybridScrollTraits() }
}
