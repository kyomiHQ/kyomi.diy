package com.margelo.nitro.app.pagesplatform
import android.content.Context
import android.graphics.drawable.Animatable
import android.graphics.drawable.Drawable
import android.widget.FrameLayout
import android.widget.ImageView
import com.bumptech.glide.Glide
import com.bumptech.glide.load.engine.DiskCacheStrategy
import com.bumptech.glide.load.resource.bitmap.DownsampleStrategy
import com.bumptech.glide.request.target.CustomViewTarget
import com.bumptech.glide.request.transition.Transition
/** One concrete native remoteimage surface; decoded at real viewpixels, cache/animation remain SDK-owned. */
class PagesRemoteImageControl(context:Context):FrameLayout(context){
 private val image=ImageView(context)
 private val preview=ImageView(context)
 var source:String?=null;set(value){if(field!=value){field=value;key=null}}
 var fit=RemoteImageFit.COVER;set(value){if(field!=value)key=null;field=value;val type=if(value==RemoteImageFit.CONTAIN)ImageView.ScaleType.FIT_CENTER else ImageView.ScaleType.CENTER_CROP;image.scaleType=type;preview.scaleType=type}
 var placeholder:Drawable?=null;set(value){field=value;preview.setImageDrawable(value)}
 var transitionMs=0.0
 var original=false;set(value){if(field!=value){field=value;key=null}}
 var recyclingKey:String?=null;set(value){if(field!=value){field=value;key=null;clear();image.setImageDrawable(null);preview.alpha=1f;image.alpha=0f}}
 var onLoad:(()->Unit)?=null
 var onError:(()->Unit)?=null
 private var key:String?=null
 private var target:CustomViewTarget<ImageView,Drawable>?=null
 private var generation=0
 init{PagesImageCodecs.register(context);addView(preview,LayoutParams(-1,-1));addView(image,LayoutParams(-1,-1));preview.importantForAccessibility=IMPORTANT_FOR_ACCESSIBILITY_NO;image.importantForAccessibility=IMPORTANT_FOR_ACCESSIBILITY_NO;image.scaleType=ImageView.ScaleType.CENTER_CROP;preview.scaleType=image.scaleType}
 private fun clear(){generation++;image.animate().cancel();preview.animate().cancel();(image.drawable as?Animatable)?.stop();image.setImageDrawable(null);target?.let{Glide.with(this).clear(it)};target=null}
 override fun onAttachedToWindow(){super.onAttachedToWindow();loadIfNeeded()}
 override fun onDetachedFromWindow(){key=null;clear();super.onDetachedFromWindow()}
 override fun onLayout(changed:Boolean,left:Int,top:Int,right:Int,bottom:Int){super.onLayout(changed,left,top,right,bottom);loadIfNeeded()}
 fun loadIfNeeded(){
  val url=source;if(url.isNullOrEmpty()){key=null;clear();image.alpha=0f;preview.alpha=1f;return};if(!isAttachedToWindow||width<=0||height<=0)return
  val next="$url|$original|$fit|${width}x$height";if(key==next)return;key=next;clear();val token=generation
  image.alpha=0f;preview.alpha=1f;preview.setImageDrawable(placeholder)
  val request=Glide.with(this).load(url).diskCacheStrategy(DiskCacheStrategy.DATA).skipMemoryCache(true).dontTransform().downsample(if(fit==RemoteImageFit.CONTAIN)DownsampleStrategy.FIT_CENTER else DownsampleStrategy.CENTER_OUTSIDE)
  val viewTarget=object:CustomViewTarget<ImageView,Drawable>(image){
   override fun onLoadFailed(errorDrawable:Drawable?){if(generation==token)onError?.invoke()}
   override fun onResourceCleared(placeholder:Drawable?){if(generation==token)image.setImageDrawable(null)}
   override fun onResourceReady(resource:Drawable,transition:Transition<in Drawable>?){
    if(generation!=token)return
    image.setImageDrawable(resource)
    if(resource is android.graphics.drawable.PictureDrawable)image.setLayerType(LAYER_TYPE_SOFTWARE,null)else image.setLayerType(LAYER_TYPE_NONE,null)
    if(transitionMs<=0){image.alpha=1f;preview.alpha=0f}else{image.animate().alpha(1f).setDuration(transitionMs.toLong()).start();preview.animate().alpha(0f).setDuration(transitionMs.toLong()).start()}
    (resource as?Animatable)?.start();onLoad?.invoke()
   }
  }
  target=viewTarget
  if(original)request.override(com.bumptech.glide.request.target.Target.SIZE_ORIGINAL).into(viewTarget)else request.override(width,height).into(viewTarget)
 }
}
