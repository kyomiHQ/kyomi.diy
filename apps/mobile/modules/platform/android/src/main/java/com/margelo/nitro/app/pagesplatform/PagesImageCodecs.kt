package com.margelo.nitro.app.pagesplatform
import android.content.Context
import android.graphics.drawable.Drawable
import android.graphics.drawable.PictureDrawable
import com.bumptech.glide.Glide
import com.bumptech.glide.load.Options
import com.bumptech.glide.load.ResourceDecoder
import com.bumptech.glide.load.engine.Resource
import com.bumptech.glide.load.resource.SimpleResource
import com.bumptech.glide.load.resource.transcode.ResourceTranscoder
import com.bumptech.glide.integration.avif.AvifGlideModule
import com.bumptech.glide.integration.okhttp3.OkHttpLibraryGlideModule
import com.github.penfeizhou.animation.glide.GlideAnimationModule
import com.caverock.androidsvg.SVG
import com.caverock.androidsvg.SVGParseException
import java.io.IOException
import java.io.InputStream
/** Same installed ExpoImage native codecs. Explicit publicmodule registration avoids an extraKSP appmodule. */
object PagesImageCodecs {
 @Volatile private var registered=false
 fun register(context:Context){
  if(registered)return
  synchronized(this){
   if(registered)return
   val glide=Glide.get(context);val registry=glide.registry
   OkHttpLibraryGlideModule().registerComponents(context,glide,registry)
   AvifGlideModule().registerComponents(context,glide,registry)
   GlideAnimationModule().registerComponents(context,glide,registry)
   registry.append(InputStream::class.java,SVG::class.java,ReaderSVGDecoder()).register(SVG::class.java,Drawable::class.java,ReaderSVGTranscoder())
   registered=true
  }
 }
}
// Localized from ExpoImage57.0.5 SVGDecoder.kt (itself sourced from the official GlideSVGsample).
private class ReaderSVGDecoder:ResourceDecoder<InputStream,SVG>{
 override fun handles(source:InputStream,options:Options)=true
 override fun decode(source:InputStream,width:Int,height:Int,options:Options):Resource<SVG>{
  try {
  val svg=SVG.getFromInputStream(source)
  if(svg.documentViewBox==null&&svg.documentWidth>0&&svg.documentHeight>0)svg.setDocumentViewBox(0f,0f,svg.documentWidth,svg.documentHeight)
  val box=svg.documentViewBox
  if(box!=null&&box.width()>0&&box.height()>0){
   val sx=if(width>0)width/box.width() else Float.POSITIVE_INFINITY;val sy=if(height>0)height/box.height() else Float.POSITIVE_INFINITY
   val scale=if(sx.isFinite()||sy.isFinite())minOf(sx,sy)else 1f
   if(scale.isFinite()&&scale>0){svg.documentWidth=box.width()*scale;svg.documentHeight=box.height()*scale}
  }else if(width>0&&height>0){svg.documentWidth=width.toFloat();svg.documentHeight=height.toFloat()}
  return SimpleResource(svg)
  } catch(error:SVGParseException){throw IOException("Cannot load SVG from stream",error)}
 }
}
private class ReaderSVGTranscoder:ResourceTranscoder<SVG,Drawable>{override fun transcode(resource:Resource<SVG>,options:Options):Resource<Drawable> = SimpleResource(PictureDrawable(resource.get().renderToPicture()))}
