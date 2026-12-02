package com.margelo.nitro.app.pagesplatform
import android.content.Context
import android.widget.FrameLayout
import com.margelo.nitro.renderer.*
// Original Android viewer is fitted-only; this native container deliberately has no pinch behavior.
private class ReaderImageFrame(context:Context):FrameLayout(context){override fun onLayout(changed:Boolean,left:Int,top:Int,right:Int,bottom:Int){}}
class HybridReaderZoomView private constructor(override val nativeState:ViewState):HybridReaderZoomViewSpec(),NativeView,ViewOperations by nativeState{
 init{nativeState.bind(this)}
 companion object:HybridReaderZoomViewSpec.Companion{override fun constructor()=HybridReaderZoomView(ViewState(ReaderImageFrame(AndroidHost.context)))}
}
