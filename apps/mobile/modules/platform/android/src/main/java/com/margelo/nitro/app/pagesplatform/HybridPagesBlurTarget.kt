package com.margelo.nitro.app.pagesplatform
import android.content.Context
import eightbitlab.com.blurview.BlurTarget
import com.margelo.nitro.renderer.*
// Dimezis records this native content subtree. Nitro owns child frames, not FrameLayout.
class PagesBlurTarget(context: Context): BlurTarget(context) {
  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {}
  override fun onMeasure(width: Int, height: Int) { setMeasuredDimension(MeasureSpec.getSize(width), MeasureSpec.getSize(height)) }
}
class HybridPagesBlurTarget private constructor(val control: PagesBlurTarget, override val nativeState: ViewState):
  HybridPagesBlurTargetSpec(), NativeView, ViewOperations by nativeState {
  init { nativeState.bind(this) }
  companion object: HybridPagesBlurTargetSpec.Companion {
    override fun constructor(): HybridPagesBlurTarget {
      val view = PagesBlurTarget(AndroidHost.context)
      return HybridPagesBlurTarget(view, ViewState(view))
    }
  }
}
