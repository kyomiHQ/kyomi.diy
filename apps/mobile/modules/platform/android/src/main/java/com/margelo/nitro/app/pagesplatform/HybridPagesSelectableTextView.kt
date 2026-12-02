package com.margelo.nitro.app.pagesplatform
import android.text.SpannableString
import android.text.Spanned
import android.view.View
import android.widget.TextView
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewState
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.LayoutNode
import com.margelo.nitro.renderer.HybridLabelSpec
import kotlin.math.min

class HybridPagesSelectableTextView private constructor(private val text: TextView, override val nativeState: ViewState) :
  HybridPagesSelectableTextViewSpec(), NativeView, ViewOperations by nativeState {
  init { nativeState.bind(this) }
  override var source: HybridLabelSpec? = null
  override fun afterUpdate() { source?.afterUpdate(); refresh(); nativeState.afterUpdate() }
  override fun refresh() {
    val label = (source as? NativeView)?.nativeState?.view as? TextView ?: return
    val start = text.selectionStart; val end = text.selectionEnd
    val content = SpannableString(label.text)
    text.text = content
    text.typeface = label.typeface
    text.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX, label.textSize)
    text.setTextColor(label.textColors)
    text.gravity = label.gravity
    text.textAlignment = label.textAlignment
    text.maxLines = label.maxLines
    text.ellipsize = label.ellipsize
    text.letterSpacing = label.letterSpacing
    text.fontFeatureSettings = label.fontFeatureSettings
    text.includeFontPadding = label.includeFontPadding
    text.setTextIsSelectable(true)
    if (start >= 0 && end >= start && text.text is android.text.Spannable) {
      android.text.Selection.setSelection(text.text as android.text.Spannable, min(start, content.length), min(end, content.length))
    }
    nativeState.layoutNode.markDirty()
  }
  companion object : HybridPagesSelectableTextViewSpec.Companion {
    override fun constructor(): HybridPagesSelectableTextView {
      val text = TextView(AndroidHost.context)
      text.includeFontPadding = false
      text.setPadding(0, 0, 0, 0)
      text.setTextIsSelectable(true)
      val measure = LayoutNode.Measure { width, widthMode, height, heightMode ->
    val density = text.resources.displayMetrics.density
    val widthSpec = measureSpec(width, widthMode, density)
    val heightSpec = measureSpec(height, heightMode, density)
    // The layout engine measures the content box. Padding is applied later for drawing.
    val left = text.paddingLeft
    val top = text.paddingTop
    val right = text.paddingRight
    val bottom = text.paddingBottom
    text.setPadding(0, 0, 0, 0)
    text.measure(widthSpec, heightSpec)
    val measuredWidth = text.measuredWidth / density
    val measuredHeight = text.measuredHeight / density
    text.setPadding(left, top, right, bottom)
    val rawWidth = measuredWidth.toRawBits()
    val widthBits = rawWidth.toLong()
    val rawHeight = measuredHeight.toRawBits()
    val heightBits = rawHeight.toLong() and 0xffffffffL
    (widthBits shl 32) or heightBits
  }
      return HybridPagesSelectableTextView(text, ViewState(text, measure))
    }
  }
}

private fun measureSpec(value: Float, mode: Int, density: Float): Int {
  val pixels: Int
  if (mode == 0) pixels = 0
  else {
    val rounded = kotlin.math.ceil(value * density)
    val integer = rounded.toInt()
    pixels = integer.coerceAtLeast(0)
  }
  val androidMode =
    when (mode) {
      0 -> View.MeasureSpec.UNSPECIFIED
      1 -> View.MeasureSpec.EXACTLY
      else -> View.MeasureSpec.AT_MOST
    }
  return View.MeasureSpec.makeMeasureSpec(pixels, androidMode)
}
