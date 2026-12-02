package com.margelo.nitro.app.pagesplatform
import android.content.res.ColorStateList
import android.widget.FrameLayout
import android.widget.ProgressBar
import android.view.Gravity
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewState
import com.margelo.nitro.renderer.ViewOperations

class HybridPagesSpinnerView private constructor(private val host: FrameLayout, private val spinner: ProgressBar, override val nativeState: ViewState) :
  HybridPagesSpinnerViewSpec(), NativeView, ViewOperations by nativeState {
  init { nativeState.bind(this) }
  override var color = 0x8e8e93ffL.toDouble()
    set(value) {
      require(value.isFinite() && value >= 0 && value <= 0xffffffffL.toDouble() && value == value.toLong().toDouble())
      field = value
      val rgba = value.toLong()
      spinner.indeterminateTintList = ColorStateList.valueOf(((rgba and 255) shl 24 or (rgba ushr 8)).toInt())
    }
  override var size = 20.0
    set(value) {
      require(value.isFinite() && value >= 0)
      field = value
      val px = (value * host.resources.displayMetrics.density).toInt()
      spinner.layoutParams = FrameLayout.LayoutParams(px, px, Gravity.CENTER)
    }
  companion object : HybridPagesSpinnerViewSpec.Companion {
    override fun constructor(): HybridPagesSpinnerView {
      val host = FrameLayout(AndroidHost.context)
      val spinner = ProgressBar(AndroidHost.context, null, android.R.attr.progressBarStyleSmall)
      spinner.isIndeterminate = true
      spinner.importantForAccessibility = android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO
      host.addView(spinner, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT, Gravity.CENTER))
      return HybridPagesSpinnerView(host, spinner, ViewState(host))
    }
  }
}
