package com.margelo.nitro.pages.reader
import android.animation.ValueAnimator
import android.view.animation.PathInterpolator
import com.margelo.nitro.core.Callback
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView
import java.lang.ref.WeakReference
class HybridReaderMotion:HybridReaderMotionSpec(){
 override fun animate(view:HybridViewSpec,opacity:Double,scale:Double,duration:Double):ListenerSubscription{
  require(opacity.isFinite()&&opacity in 0.0..1.0&&scale.isFinite()&&scale>0&&duration.isFinite()&&duration>=0)
  val target=(view as? NativeView)?.nativeState?.view ?: error("Reader animation requires a native view")
  val weak=WeakReference(target);val fromAlpha=target.alpha;val fromX=target.scaleX;val fromY=target.scaleY
  val animator=ValueAnimator.ofFloat(0f,1f)
  animator.duration=(duration*1000).toLong();animator.interpolator=PathInterpolator(.2f,0f,0f,1f)
  animator.addUpdateListener{animation->weak.get()?.let{val f=animation.animatedValue as Float;it.alpha=fromAlpha+(opacity.toFloat()-fromAlpha)*f;it.scaleX=fromX+(scale.toFloat()-fromX)*f;it.scaleY=fromY+(scale.toFloat()-fromY)*f}}
  animator.start()
  return ListenerSubscription(Callback.native{animator.cancel();animator.removeAllUpdateListeners();Unit})
 }
 companion object:HybridReaderMotionSpec.Companion{override fun constructor()=HybridReaderMotion()}
}
