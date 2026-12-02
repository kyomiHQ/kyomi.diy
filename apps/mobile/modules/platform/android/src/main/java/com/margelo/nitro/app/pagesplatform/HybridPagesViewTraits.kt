package com.margelo.nitro.app.pagesplatform

import android.content.ComponentCallbacks
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.text.SpannableString
import android.text.Spanned
import android.text.style.LineHeightSpan
import android.graphics.Paint
import android.util.TypedValue
import android.view.View
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.TextView
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.HybridLabelSpec
import com.margelo.nitro.renderer.NativeView
import java.lang.ref.WeakReference
import java.util.WeakHashMap
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min

class HybridPagesViewTraits : HybridPagesViewTraitsSpec() {
  private data class DelegateState(var original: View.AccessibilityDelegate?, var installed: View.AccessibilityDelegate?)
  private val delegates = WeakHashMap<View, DelegateState>()
  private var metricsVersion = 0.0
  private val listeners = LinkedHashMap<Int, Callback<() -> Unit>>()
  private var nextID = 0
  init {
    val weak = WeakReference(this)
    val app = AndroidHost.context.applicationContext
    app.registerComponentCallbacks(object : ComponentCallbacks {
      override fun onConfigurationChanged(configuration: Configuration) {
        val owner = weak.get()
        if (owner == null) { app.unregisterComponentCallbacks(this); return }
        owner.metricsVersion += 1
        owner.listeners.values.toList().forEach { it.callAndForget() }
      }
      override fun onLowMemory() {}
    })
  }
  override fun getDisplayScale() = AndroidHost.context.resources.displayMetrics.density.toDouble()
  override fun getFontScale() = AndroidHost.context.resources.configuration.fontScale.toDouble()
  override fun getTextMetricsVersion() = metricsVersion
  override fun addTextMetricsListener(callback: Callback<() -> Unit>): ListenerSubscription {
    val id = nextID++; listeners[id] = callback
    return ListenerSubscription(Callback.native { listeners.remove(id); Unit })
  }
  override fun configureAccessibility(view: HybridViewSpec, options: AccessibilityOptions) {
    val target = (view as? NativeView)?.nativeState?.view
      ?: throw IllegalArgumentException("Accessibility requires a native view")
    PagesReaderListKeys.set(target, options.identifier)
    target.importantForAccessibility = if (options.hidden == true) View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
      else if (options.accessible == false) View.IMPORTANT_FOR_ACCESSIBILITY_NO else if (options.accessible == true) View.IMPORTANT_FOR_ACCESSIBILITY_YES else View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
    options.accessible?.let { target.isFocusable = it }
    target.contentDescription = options.label
    target.isSelected = options.selected == true
    if (Build.VERSION.SDK_INT >= 28) target.isAccessibilityHeading = options.role == "header"
    target.accessibilityLiveRegion = if (options.role == "alert") View.ACCESSIBILITY_LIVE_REGION_ASSERTIVE else View.ACCESSIBILITY_LIVE_REGION_NONE
    val previous = if (Build.VERSION.SDK_INT >= 29) target.accessibilityDelegate else null
    val state = delegates[target] ?: DelegateState(previous, null).also { delegates[target] = it }
    if (previous != null && previous !== state.installed) state.original = previous
    val delegate = object : View.AccessibilityDelegate() {
      override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
        state.original?.onInitializeAccessibilityNodeInfo(host, info) ?: super.onInitializeAccessibilityNodeInfo(host, info)
        info.isEnabled = options.disabled != true
        info.isSelected = options.selected == true
        when (options.role) {
          "button", "imagebutton" -> { info.className = "android.widget.Button"; info.isClickable = true }
          "link" -> { info.className = "android.widget.TextView"; info.isClickable = true; info.extras.putCharSequence("AccessibilityNodeInfo.roleDescription", "link") }
          "image" -> info.className = "android.widget.ImageView"
          "text", "header" -> info.className = "android.widget.TextView"
          "progressbar", "adjustable" -> info.className = "android.widget.ProgressBar"
        }
        options.identifier?.let { info.viewIdResourceName = it }
        if (Build.VERSION.SDK_INT >= 26) info.hintText = options.hint
        val states = ArrayList<String>()
        options.valueText?.let { states.add(it) }
        options.expanded?.let { states.add(if (it) "Expanded" else "Collapsed") }
        val state = states.takeIf { it.isNotEmpty() }?.joinToString(", ")
        if (Build.VERSION.SDK_INT >= 30) info.stateDescription = state
        else if (state != null) info.contentDescription = listOfNotNull(info.contentDescription, state).joinToString(", ")
        if (options.valueMin != null && options.valueMax != null && options.valueNow != null) {
          info.rangeInfo = AccessibilityNodeInfo.RangeInfo.obtain(AccessibilityNodeInfo.RangeInfo.RANGE_TYPE_FLOAT,
            options.valueMin!!.toFloat(), options.valueMax!!.toFloat(), options.valueNow!!.toFloat())
        }
      }
      override fun performAccessibilityAction(host: View, action: Int, arguments: Bundle?): Boolean {
        return state.original?.performAccessibilityAction(host, action, arguments) ?: super.performAccessibilityAction(host, action, arguments)
      }
    }
    state.installed = delegate
    target.accessibilityDelegate = delegate
  }

  override fun configureText(label: HybridLabelSpec, options: TextOptions) {
    val state = (label as? NativeView)?.nativeState ?: throw IllegalArgumentException("Text traits require a native label")
    val target = state.view as? TextView ?: throw IllegalArgumentException("Text traits require a TextView")
    val metrics = target.resources.displayMetrics
    val scaled = TypedValue.applyDimension(if (options.allowFontScaling != false) TypedValue.COMPLEX_UNIT_SP else TypedValue.COMPLEX_UNIT_DIP, label.fontSize.toFloat(), metrics)
    val cap = options.maxFontSizeMultiplier
    val px = ceil((if (cap != null && cap >= 1) min(scaled, label.fontSize.toFloat() * metrics.density * cap.toFloat()) else scaled).toDouble()).toFloat()
    target.setTextSize(TypedValue.COMPLEX_UNIT_PX, px)
    val trackingPx = TypedValue.applyDimension(if (options.allowFontScaling != false) TypedValue.COMPLEX_UNIT_SP else TypedValue.COMPLEX_UNIT_DIP, (options.tracking ?: 0.0).toFloat(), metrics)
    target.letterSpacing = trackingPx / max(px, 1f)
    target.fontFeatureSettings = if (options.tabularNumbers == true) "tnum" else null
    if (options.minimumScaleFactor != null) {
      val minimum = max(1, (px * options.minimumScaleFactor!!).toInt())
      val maximum = max(minimum + 1, px.toInt())
      target.setAutoSizeTextTypeUniformWithConfiguration(minimum, maximum, 1, TypedValue.COMPLEX_UNIT_PX)
    } else target.setAutoSizeTextTypeWithDefaults(TextView.AUTO_SIZE_TEXT_TYPE_NONE)
    label.lineHeight?.let { height ->
      val text = SpannableString(target.text)
      text.getSpans(0, text.length, LineHeightSpan::class.java).forEach { text.removeSpan(it) }
      val desired = ceil(TypedValue.applyDimension(if (options.allowFontScaling != false) TypedValue.COMPLEX_UNIT_SP else TypedValue.COMPLEX_UNIT_DIP, height.toFloat(), metrics).toDouble()).toInt()
      text.setSpan(ExactLineHeight(desired), 0, text.length, Spanned.SPAN_INCLUSIVE_INCLUSIVE)
      target.text = text
    }
    target.requestLayout()
    state.layoutNode.markDirty()
  }
  companion object : HybridPagesViewTraitsSpec.Companion { override fun constructor() = HybridPagesViewTraits() }
}

/** Same centered line-box adjustment used by the stock label's native line-height span. */
private class ExactLineHeight(private val height: Int) : LineHeightSpan {
  override fun chooseHeight(text: CharSequence?, start: Int, end: Int, spanstartv: Int, v: Int, fm: Paint.FontMetricsInt) {
    val original = fm.descent - fm.ascent
    val extra = height - original
    val above = ceil(extra / 2.0).toInt()
    fm.ascent -= above
    fm.descent += extra - above
    if (start == 0) fm.top = fm.ascent
    if (end == text?.length) fm.bottom = fm.descent
  }
}
