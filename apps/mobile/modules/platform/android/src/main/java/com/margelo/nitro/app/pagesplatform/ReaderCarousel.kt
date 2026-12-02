// Actual RecyclerView SnapHelper; start-edge snap and public OverScroller friction.
// Native Android reader is disabled by original platform selection; runtime kinetics remain to compare.
package com.margelo.nitro.app.pagesplatform
import android.view.View
import android.view.ViewGroup
import android.widget.OverScroller
import androidx.recyclerview.widget.RecyclerView
import androidx.recyclerview.widget.SnapHelper
import java.lang.ref.WeakReference
import java.util.WeakHashMap
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.roundToInt

private class PagesReaderStartSnap(list:RecyclerView,var interval:Double,var fast:Boolean):SnapHelper(){
 private val view=WeakReference(list)
 private val predictor=OverScroller(list.context)
 private fun direction(manager:RecyclerView.LayoutManager):Int=if(manager.canScrollHorizontally()&&view.get()?.layoutDirection==View.LAYOUT_DIRECTION_RTL)-1 else 1
 private fun start(manager:RecyclerView.LayoutManager,target:View):Int{
  val list=view.get()?:return 0
  return if(manager.canScrollHorizontally()){
   if(direction(manager)<0)manager.getDecoratedRight(target)-list.width+list.paddingRight else manager.getDecoratedLeft(target)-list.paddingLeft
  }else manager.getDecoratedTop(target)-list.paddingTop
 }
 override fun calculateDistanceToFinalSnap(manager:RecyclerView.LayoutManager,target:View):IntArray{
  val distance=start(manager,target)
  return if(manager.canScrollHorizontally())intArrayOf(distance,0)else intArrayOf(0,distance)
 }
 override fun findSnapView(manager:RecyclerView.LayoutManager):View?=(0 until manager.childCount).mapNotNull{manager.getChildAt(it)}.minByOrNull{abs(start(manager,it))}
 override fun findTargetSnapPosition(manager:RecyclerView.LayoutManager,velocityX:Int,velocityY:Int):Int{
  val list=view.get()?:return RecyclerView.NO_POSITION
  val first=findSnapView(manager)?:return RecyclerView.NO_POSITION
  val count=manager.itemCount;if(count<=0)return RecyclerView.NO_POSITION
  val horizontal=manager.canScrollHorizontally();val sign=direction(manager)
  predictor.setFriction(if(fast)0.1f else 0.015f) // RN Android fast0.9/normal0.985 maps to1-rate.
  predictor.fling(0,0,velocityX,velocityY,Int.MIN_VALUE,Int.MAX_VALUE,Int.MIN_VALUE,Int.MAX_VALUE)
  val predicted=(if(horizontal)predictor.finalX else predictor.finalY)*sign
  val velocity=(if(horizontal)velocityX else velocityY)*sign
  val stride=interval*list.resources.displayMetrics.density
  val fraction=(predicted-start(manager,first)*sign)/stride
  val jump=if(velocity>0)ceil(fraction).toInt()else if(velocity<0)floor(fraction).toInt()else fraction.roundToInt()
  return (manager.getPosition(first)+jump).coerceIn(0,count-1)
 }
}
// Both references are weak: a service-global map must not retain a detached list through SnapHelper.
private val readerSnaps=WeakHashMap<RecyclerView,WeakReference<PagesReaderStartSnap>>()
internal fun pagesReaderConfigureCarousel(list:RecyclerView,interval:Double?,fast:Boolean?){
 val existing=readerSnaps[list]?.get()
 if(interval==null){if(fast!=null)existing?.fast=fast;return}
 require(interval.isFinite()&&interval>=0)
 if(interval==0.0){existing?.attachToRecyclerView(null);readerSnaps.remove(list);return}
 if(existing!=null&&list.onFlingListener===existing){existing.interval=interval;if(fast!=null)existing.fast=fast;return}
 check(list.onFlingListener==null){"Reader carousel cannot replace another native fling handler"}
 val helper=PagesReaderStartSnap(list,interval,fast?:false);helper.attachToRecyclerView(list);readerSnaps[list]=WeakReference(helper)
}
