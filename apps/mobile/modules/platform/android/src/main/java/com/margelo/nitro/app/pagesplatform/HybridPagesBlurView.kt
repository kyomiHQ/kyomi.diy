package com.margelo.nitro.app.pagesplatform
import com.margelo.nitro.renderer.*
class HybridPagesBlurView private constructor(private val control: PagesBlurControl, override val nativeState: ViewState):
  HybridPagesBlurViewSpec(), NativeView, ViewOperations by nativeState {
  init { nativeState.bind(this) }
  override var target: HybridViewSpec? = null
    set(value) { field=value; control.target = if(value == null) null else (value as? HybridPagesBlurTarget)?.control ?: throw IllegalArgumentException("Backdrop target must be PagesBlurTarget") }
  override var intensity = 50.0; set(value) { field=value; control.intensity=value.toFloat() }
  override var tint = "light"; set(value) { field=value; control.tint=value }
  override var reduction = 4.0; set(value) { field=value; control.reduction=value.toFloat() }
  override var legacyHeaderShadow = false; set(value) { field=value; control.legacyHeaderShadow=value }
  override var progressive = false; set(value) { field=value; control.progressive=value }
  override var direction = "top"; set(value) { field=value; control.direction=value }
  companion object: HybridPagesBlurViewSpec.Companion {
    override fun constructor(): HybridPagesBlurView {
      val view=PagesBlurControl(AndroidHost.context)
      return HybridPagesBlurView(view,ViewState(view))
    }
  }
}
