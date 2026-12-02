package com.margelo.nitro.app.pagesplatform
import android.view.View
import android.view.ViewGroup
import android.view.Gravity
import android.view.MotionEvent
import android.content.Context
import androidx.appcompat.widget.Toolbar
import androidx.core.view.WindowCompat
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.HybridViewControllerSpec
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import java.lang.ref.WeakReference

/** Native bar owns the wrapper; a genuine React portal owns its inner native layout tree. */
private class ToolbarPortalHost(context: Context, val content: View) : ViewGroup(context) {
  init { (content.parent as? ViewGroup)?.removeView(content); addView(content); content.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> requestLayout() } }
  override fun onMeasure(widthSpec: Int, heightSpec: Int) {
    setMeasuredDimension(resolveSize(content.width, widthSpec), resolveSize(content.height, heightSpec))
  }
  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) { content.layout(0, 0, right - left, bottom - top) }
}
/** Zero allocation in Toolbar's item layout; real bounds cover its native viewport behind its items. */
private class ToolbarBackdrop(context: Context, bar: Toolbar, val content: View, val onSize: Callback<(PortalSize) -> Unit>) : ViewGroup(context) {
  val bar = WeakReference(bar)
  private var previousWidth = -1
  private var previousHeight = -1
  init { (content.parent as? ViewGroup)?.removeView(content); addView(content) }
  override fun onMeasure(widthSpec: Int, heightSpec: Int) { setMeasuredDimension(0, 0) }
  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
    val current = bar.get() ?: return
    val width = current.width
    val height = current.height
    // Toolbar measures this decoration as zero so it reserves no item space. Set its
    // actual frame during layout; ViewGroup.layout itself is a final Android API.
    this.left = 0; this.top = 0; this.right = width; this.bottom = height
    content.layout(0, 0, width, height)
    if (width != previousWidth || height != previousHeight) {
      previousWidth = width; previousHeight = height
      val density = resources.displayMetrics.density.toDouble()
      onSize.callAndForget(PortalSize(width / density, height / density))
    }
  }
  override fun dispatchTouchEvent(event: MotionEvent): Boolean = false
}
class HybridNavigationTraits : HybridNavigationTraitsSpec() {
  private fun native(view: HybridViewSpec): View = (view as? NativeView)?.nativeState?.view ?: error("Expected a native view")
  private fun toolbar(view: View): Toolbar? {
    var parent = view.parent
    while (parent is ViewGroup) {
      for (index in 0 until parent.childCount) (parent.getChildAt(index) as? Toolbar)?.let { return it }
      parent = parent.parent
    }
    return null
  }
  override fun configureCanvas(controller: HybridViewControllerSpec, background: Double, scheme: String) {
    val rgba = background.toLong()
    native(controller.view).setBackgroundColor(((rgba and 255) shl 24 or (rgba ushr 8)).toInt())
    val window = PlatformModule.requireActivity().window
    WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightStatusBars = scheme != "dark"
  }
  override fun configureHeader(controller: HybridViewControllerSpec, options: HeaderChrome) {
    val root = native(controller.view)
    root.post { if (options.shadowHidden == true) toolbar(root)?.elevation = 0f }
    // The original RN native-stack did not implement iOS large titles/back-title display modes on Android.
  }
  override fun attachToolbar(controller: HybridViewControllerSpec, view: HybridViewSpec, placement: String, hideSharedBackground: Boolean): ListenerSubscription {
    val root = native(controller.view)
    val host = ToolbarPortalHost(root.context, native(view))
    var active = true
    root.post {
      if (active) {
        val bar = toolbar(root) ?: error("Native navigation toolbar is not mounted")
        bar.addView(host, Toolbar.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, if (placement == "right") Gravity.END else Gravity.START))
      }
    }
    return ListenerSubscription(Callback.native { active = false; (host.parent as? ViewGroup)?.removeView(host); Unit })
  }
  override fun attachHeaderBackground(controller: HybridViewControllerSpec, view: HybridViewSpec, topInset: Double, bleed: Double, onSizeChanged: Callback<(PortalSize) -> Unit>): ListenerSubscription {
    val root = native(controller.view)
    var host: ToolbarBackdrop? = null
    var active = true
    root.post {
      if (active) {
        val bar = toolbar(root) ?: error("Native navigation toolbar is not mounted")
        host = ToolbarBackdrop(root.context, bar, native(view), onSizeChanged).also {
          bar.addView(it, 0, Toolbar.LayoutParams(0, 0))
        }
      }
    }
    return ListenerSubscription(Callback.native { active = false; host?.let { (it.parent as? ViewGroup)?.removeView(it) }; Unit })
  }
  companion object : HybridNavigationTraitsSpec.Companion { override fun constructor() = HybridNavigationTraits() }
}
