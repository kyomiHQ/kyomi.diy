package com.margelo.nitro.app.pagesplatform
import com.margelo.nitro.renderer.*
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
class HybridPagesRemoteImageView private constructor(private val control:PagesRemoteImageControl,override val nativeState:ViewState):HybridPagesRemoteImageViewSpec(),NativeView,ViewOperations by nativeState{
 init{nativeState.bind(this);control.onLoad={onLoad?.callAndForget()};control.onError={onError?.callAndForget()}}
 override var source:String?=null;set(value){field=value;control.source=value}
 override var fit=RemoteImageFit.COVER;set(value){field=value;control.fit=value}
 // Glide computes cover/contain downsampling directly from sourceheaders; no metadata hint needed.
 override var sourceAspectRatio:Double?=null
 override var placeholder:HybridImageSpec?=null;set(value){field=value;control.placeholder=value?.makeDrawable()}
 override var transitionMs=0.0;set(value){field=value;control.transitionMs=value}
 override var original=false;set(value){field=value;control.original=value}
 override var recyclingKey:String?=null;set(value){field=value;control.recyclingKey=value}
 override var ignoresInvertColors=false
 override var onLoad:Callback<()->Unit>?=null
 override var onError:Callback<()->Unit>?=null
 override fun afterUpdate(){nativeState.afterUpdate();control.loadIfNeeded()}
 companion object:HybridPagesRemoteImageViewSpec.Companion{override fun constructor():HybridPagesRemoteImageView{val view=PagesRemoteImageControl(AndroidHost.context);return HybridPagesRemoteImageView(view,ViewState(view))}}
}
