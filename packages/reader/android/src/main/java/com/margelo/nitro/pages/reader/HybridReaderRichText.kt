package com.margelo.nitro.pages.reader
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Picture
import android.graphics.RectF
import android.graphics.drawable.PictureDrawable
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.view.accessibility.AccessibilityNodeInfo
import android.os.Bundle
import com.caverock.androidsvg.SVG
import com.margelo.nitro.renderer.Frame
import android.graphics.Typeface
import android.text.Selection
import android.text.Spannable
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.TextPaint
import android.text.method.LinkMovementMethod
import android.text.style.BackgroundColorSpan
import android.text.style.ClickableSpan
import android.text.style.ForegroundColorSpan
import android.text.style.LineHeightSpan
import android.text.style.MetricAffectingSpan
import android.text.style.ReplacementSpan
import android.text.style.StrikethroughSpan
import android.text.style.UnderlineSpan
import android.util.TypedValue
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.widget.TextView
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridLabelSpec
import com.margelo.nitro.renderer.LayoutNode
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min

private class ReaderFontSpan(private val face:Typeface,private val size:Float):MetricAffectingSpan(){
 override fun updateDrawState(paint:TextPaint){paint.typeface=face;paint.textSize=size}
 override fun updateMeasureState(paint:TextPaint){paint.typeface=face;paint.textSize=size}
}
private class ReaderLineHeight(private val desired:Int):LineHeightSpan{
 override fun chooseHeight(text:CharSequence,start:Int,end:Int,spanstartv:Int,v:Int,fm:Paint.FontMetricsInt){
  val minimum=if(text is Spanned)text.getSpans(start,end,ReaderAttachmentSpan::class.java).maxOfOrNull{ceil(it.height).toInt()}?:0 else 0
  val target=max(desired,minimum);val current=fm.descent-fm.ascent;fm.descent+=target-current;fm.bottom=fm.descent;fm.top=fm.ascent
 }
}
private class ReaderAttachmentSpan(val encoded:String,val id:String,val width:Float,val height:Float,val descent:Float,val naturalWidth:Float,val naturalHeight:Float,val picture:Picture,val scroll:Boolean,val label:String):ReplacementSpan(){
 override fun getSize(paint:Paint,text:CharSequence,start:Int,end:Int,fm:Paint.FontMetricsInt?):Int{
  fm?.let{it.ascent=min(it.ascent,-ceil(height-descent).toInt());it.descent=max(it.descent,ceil(descent).toInt());it.top=min(it.top,it.ascent);it.bottom=max(it.bottom,it.descent)}
  return ceil(width).toInt()
 }
 override fun draw(canvas:Canvas,text:CharSequence,start:Int,end:Int,x:Float,top:Int,y:Int,bottom:Int,paint:Paint){
  if(!scroll)canvas.drawPicture(picture,RectF(x,y-height+descent,x+width,y+descent))
 }
}
private class ReaderActionSpan(val id:String,val emit:(String,Boolean)->Unit):ClickableSpan(){
 override fun updateDrawState(paint:TextPaint){} // Keep the original stored per-run paint, not Android link tint.
 override fun onClick(widget:View){val text=when(widget){is ReaderTextWidget->widget;is ReaderRichLayout->widget.text;else->null};if(text?.longPerformed!=true)emit(id,false);text?.longPerformed=false}
}
private class ReaderTextWidget(context:Context):TextView(context){
 var afterLayout:(()->Unit)?=null
 var selectable=false
 var longPerformed=false
 var lastAction:ReaderActionSpan?=null
 private var downX=0f;private var downY=0f
 override fun onLayout(changed:Boolean,left:Int,top:Int,right:Int,bottom:Int){super.onLayout(changed,left,top,right,bottom);afterLayout?.invoke()}
 fun actionAt(x:Float,y:Float):ReaderActionSpan?{
  val value=text as? Spanned?:return null;val lines=layout?:return null
  val px=x-totalPaddingLeft+scrollX;val py=y-totalPaddingTop+scrollY
  if(py<0||py>=lines.height)return null
  val line=lines.getLineForVertical(py.toInt());if(px<lines.getLineLeft(line)||px>lines.getLineRight(line))return null
  val offset=lines.getOffsetForHorizontal(line,px);if(offset>=value.length)return null
  return value.getSpans(offset,offset+1,ReaderActionSpan::class.java).firstOrNull()
 }
 override fun onTouchEvent(event:MotionEvent):Boolean{
  if(event.actionMasked==MotionEvent.ACTION_DOWN){lastAction=actionAt(event.x,event.y);longPerformed=false;downX=event.x;downY=event.y;if(!selectable&&lastAction==null)return false}
  if(!selectable&&event.actionMasked==MotionEvent.ACTION_UP){
   val slop=ViewConfiguration.get(context).scaledTouchSlop
   val action=actionAt(event.x,event.y)
   if(!longPerformed&&action!=null&&action.id==lastAction?.id&&kotlin.math.abs(event.x-downX)<=slop&&kotlin.math.abs(event.y-downY)<=slop)action.emit(action.id,false)
   super.onTouchEvent(event);return true
  }
  return super.onTouchEvent(event)||lastAction!=null
 }
}
private class ReaderRichLayout(context:Context,val text:ReaderTextWidget):FrameLayout(context){
 var afterLayout:(()->Unit)?=null
 init{addView(text);text.importantForAccessibility=View.IMPORTANT_FOR_ACCESSIBILITY_NO}
 override fun onMeasure(widthSpec:Int,heightSpec:Int){
  val w=max(0,View.MeasureSpec.getSize(widthSpec)-paddingLeft-paddingRight);val h=max(0,View.MeasureSpec.getSize(heightSpec)-paddingTop-paddingBottom)
  text.measure(View.MeasureSpec.makeMeasureSpec(w,View.MeasureSpec.getMode(widthSpec)),View.MeasureSpec.makeMeasureSpec(h,View.MeasureSpec.getMode(heightSpec)))
  setMeasuredDimension(resolveSize(text.measuredWidth+paddingLeft+paddingRight,widthSpec),resolveSize(text.measuredHeight+paddingTop+paddingBottom,heightSpec))
 }
 override fun onLayout(changed:Boolean,left:Int,top:Int,right:Int,bottom:Int){text.layout(paddingLeft,paddingTop,width-paddingRight,height-paddingBottom);afterLayout?.invoke()}
 override fun onInitializeAccessibilityNodeInfo(info:AccessibilityNodeInfo){super.onInitializeAccessibilityNodeInfo(info);text.onInitializeAccessibilityNodeInfo(info)}
 override fun performAccessibilityAction(action:Int,arguments:Bundle?):Boolean=text.performAccessibilityAction(action,arguments)||super.performAccessibilityAction(action,arguments)
}
class HybridReaderRichText private constructor(private val root:ReaderRichLayout,private val text:ReaderTextWidget,override val nativeState:ViewState):HybridReaderRichTextSpec(),NativeView,ViewOperations by nativeState{
 override var sources:Array<HybridLabelSpec> = emptyArray()
 override var runsJson="[]"
 override var selectable=true
 override var fontScale=1.0
 override var maximumFontScale=2.0
 override var numberOfLines=0.0
 override var onAction:Callback<(String,Boolean)->Unit>?=null
 private var scheduled=false
 private var images=LinkedHashMap<String,ReaderAttachmentSpan>()
 private val overlays=LinkedHashMap<String,HorizontalScrollView>()
 init{
  nativeState.bind(this);text.afterLayout={scheduleAttachments()};root.afterLayout={scheduleAttachments()}
  text.setOnLongClickListener{val span=text.lastAction;if(span==null)false else{text.longPerformed=true;span.emit(span.id,true);true}}
 }
 override fun afterUpdate(){refresh();nativeState.afterUpdate()}
 override fun setFrame(frame:Frame){
  val insets=FloatArray(4);nativeState.layoutNode.readInsets(insets);val density=root.resources.displayMetrics.density
  root.setPadding((insets[3]*density).toInt(),(insets[0]*density).toInt(),(insets[1]*density).toInt(),(insets[2]*density).toInt())
  nativeState.setFrame(frame)
 }
 override fun measureWidth():Double{
  text.measure(View.MeasureSpec.makeMeasureSpec(0,View.MeasureSpec.UNSPECIFIED),View.MeasureSpec.makeMeasureSpec(0,View.MeasureSpec.UNSPECIFIED))
  return ceil((text.measuredWidth/text.resources.displayMetrics.density).toDouble())
 }
 override fun measureHeight(width:Double):Double{
  require(width.isFinite()&&width>0);val density=text.resources.displayMetrics.density
  text.measure(View.MeasureSpec.makeMeasureSpec(ceil(width*density).toInt(),View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(0,View.MeasureSpec.UNSPECIFIED))
  return ceil((text.measuredHeight/density).toDouble())
 }
 override fun refresh(){
  require(fontScale.isFinite()&&fontScale>0&&maximumFontScale.isFinite()&&maximumFontScale>0&&numberOfLines.isFinite()&&numberOfLines>=0&&numberOfLines%1.0==0.0)
  val factor=min(fontScale,maximumFontScale).toFloat();val density=text.resources.displayMetrics.density
  sources.forEach{it.afterUpdate()};val builder=SpannableStringBuilder();val runs=JSONArray(runsJson)
  val nextImages=LinkedHashMap<String,ReaderAttachmentSpan>()
  for(i in 0 until runs.length()){
   val run=runs.getJSONObject(i);val source=sources.getOrNull(run.getInt("source"))?:error("Reader run references a missing font resolver")
   val donor=(source as? NativeView)?.nativeState?.view as? TextView?:error("Reader font resolver is not a native label")
   val value=run.getString("text");val start=builder.length;builder.append(value);val end=builder.length
   if(end==start)continue
   var face=donor.typeface
   val nativeFont=run.optString("nativeFont")
   if(nativeFont.isNotEmpty()&&nativeFont!="System")face=Typeface.create(nativeFont,face.style)
   if(run.optBoolean("italic"))face=Typeface.create(face,face.style or Typeface.ITALIC)
   builder.setSpan(ReaderFontSpan(face,(source.fontSize*factor*density).toFloat()),start,end,Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
   builder.setSpan(ForegroundColorSpan(donor.currentTextColor),start,end,Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
   source.lineHeight?.let{builder.setSpan(ReaderLineHeight(ceil(it*factor*density).toInt()),start,end,Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)}
   if(run.has("background"))builder.setSpan(BackgroundColorSpan(ViewState.colorToArgb(run.getDouble("background"))),start,end,Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
   if(run.optBoolean("underline"))builder.setSpan(UnderlineSpan(),start,end,Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
   if(run.optBoolean("strike"))builder.setSpan(StrikethroughSpan(),start,end,Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
   if(run.has("action")){val id=run.getString("action");builder.setSpan(ReaderActionSpan(id){key,long->onAction?.callAndForget(key,long)},start,end,Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)}
   run.optJSONObject("attachment")?.let{box->
    val width=box.getDouble("width");val height=box.getDouble("height");val descent=box.getDouble("descent")
    require(value=="\uFFFC"&&width.isFinite()&&height.isFinite()&&descent.isFinite()&&width>0&&height>0)
    val id=box.getString("id");val encoded=box.toString();val previous=images[id]
    val span=if(previous?.encoded==encoded)previous else{
     overlays.remove(id)?.let{root.removeView(it)}
     val naturalWidth=box.getDouble("naturalWidth");val naturalHeight=box.getDouble("naturalHeight")
     require(naturalWidth.isFinite()&&naturalWidth>0&&naturalHeight.isFinite()&&naturalHeight>0)
     val drawing=SVG.getFromString(box.getString("svg"));drawing.documentWidth=(naturalWidth*density).toFloat();drawing.documentHeight=(naturalHeight*density).toFloat()
     val picture=drawing.renderToPicture(max(1,ceil(naturalWidth*density).toInt()),max(1,ceil(naturalHeight*density).toInt()))
     ReaderAttachmentSpan(encoded,id,(width*density).toFloat(),(height*density).toFloat(),(descent*density).toFloat(),(naturalWidth*density).toFloat(),(naturalHeight*density).toFloat(),picture,box.getBoolean("scroll"),box.getString("label"))
    }
    if(android.os.Build.VERSION.SDK_INT>=30)span.contentDescription=span.label
    nextImages[id]=span
    if(span.scroll&&!overlays.containsKey(id)){
     val scrolling=HorizontalScrollView(text.context);scrolling.isHorizontalScrollBarEnabled=false
     val drawing=ImageView(text.context);drawing.setImageDrawable(PictureDrawable(span.picture));drawing.scaleType=ImageView.ScaleType.FIT_XY;drawing.setLayerType(View.LAYER_TYPE_SOFTWARE,null)
     drawing.contentDescription=span.label;scrolling.addView(drawing,FrameLayout.LayoutParams(ceil(span.naturalWidth).toInt(),ceil(span.naturalHeight).toInt()))
     root.addView(scrolling);overlays[id]=scrolling

    }
    overlays[id]?.let{scrolling->
     scrolling.setOnTouchListener(null)
     val action=run.optString("action")
     if(action.isNotEmpty()){
      val detector=android.view.GestureDetector(text.context,object:android.view.GestureDetector.SimpleOnGestureListener(){
       override fun onDown(event:MotionEvent)=true
       override fun onSingleTapUp(event:MotionEvent):Boolean{onAction?.callAndForget(action,false);return true}
       override fun onLongPress(event:MotionEvent){onAction?.callAndForget(action,true)}
      })
      scrolling.setOnTouchListener{_,event->detector.onTouchEvent(event);false}
     }
    }
    builder.setSpan(span,start,end,Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
   }
  }
  for(id in images.keys)if(!nextImages.containsKey(id))overlays.remove(id)?.let{root.removeView(it)}
  images=nextImages
  // RN Android has no textDecorationColor setter: preserve the actual foreground underline.
  val align=if(runs.length()>0)runs.getJSONObject(0).optString("align")else ""
  text.gravity=android.view.Gravity.TOP or when(align){"left"->android.view.Gravity.LEFT;"right"->android.view.Gravity.RIGHT;"center"->android.view.Gravity.CENTER_HORIZONTAL;else->android.view.Gravity.START}
  if(android.os.Build.VERSION.SDK_INT>=26)text.justificationMode=if(align=="justify")android.graphics.text.LineBreaker.JUSTIFICATION_MODE_INTER_WORD else android.graphics.text.LineBreaker.JUSTIFICATION_MODE_NONE
  val selectedStart=text.selectionStart;val selectedEnd=text.selectionEnd
  text.text=builder;text.selectable=selectable;text.setTextIsSelectable(selectable)
  text.movementMethod=if(selectable)LinkMovementMethod.getInstance()else null
  text.maxLines=if(numberOfLines==0.0)Int.MAX_VALUE else numberOfLines.toInt()
  text.ellipsize=if(numberOfLines>0)android.text.TextUtils.TruncateAt.END else null
  if(selectedStart>=0&&selectedEnd>=selectedStart)Selection.setSelection(builder,min(selectedStart,builder.length),min(selectedEnd,builder.length))
  nativeState.layoutNode.markDirty();scheduleAttachments()
 }
 private fun scheduleAttachments(){
  if(scheduled)return;scheduled=true
  text.post{
   scheduled=false;val value=text.text as? Spanned?:return@post;val layout=text.layout?:return@post;val density=text.resources.displayMetrics.density
   for(span in value.getSpans(0,value.length,ReaderAttachmentSpan::class.java)){
    val scrolling=overlays[span.id]?:continue
    val index=value.getSpanStart(span);val line=layout.getLineForOffset(index)
    val x=layout.getPrimaryHorizontal(index)-(if(layout.isRtlCharAt(index))span.width else 0f)+root.paddingLeft
    val y=layout.getLineBaseline(line)-span.height+span.descent+root.paddingTop
    val left=x.toInt();val top=y.toInt();val right=left+ceil(span.width).toInt();val bottom=top+ceil(span.height).toInt()
    scrolling.measure(View.MeasureSpec.makeMeasureSpec(right-left,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(bottom-top,View.MeasureSpec.EXACTLY))
    scrolling.layout(left,top,right,bottom)
   }
  }
 }
 companion object:HybridReaderRichTextSpec.Companion{
  override fun constructor():HybridReaderRichText{
   val view=ReaderTextWidget(AndroidHost.context);view.includeFontPadding=false;view.setPadding(0,0,0,0);view.setBackgroundColor(android.graphics.Color.TRANSPARENT)
   val measure=LayoutNode.Measure{width,widthMode,height,heightMode->
    val density=view.resources.displayMetrics.density
    fun spec(value:Float,mode:Int):Int=View.MeasureSpec.makeMeasureSpec(if(mode==0)0 else max(0,ceil(value*density).toInt()),when(mode){0->View.MeasureSpec.UNSPECIFIED;1->View.MeasureSpec.EXACTLY;else->View.MeasureSpec.AT_MOST})
    val left=view.paddingLeft;val top=view.paddingTop;val right=view.paddingRight;val bottom=view.paddingBottom
    view.setPadding(0,0,0,0);view.measure(spec(width,widthMode),spec(height,heightMode));val w=(view.measuredWidth/density).toRawBits().toLong();val h=(view.measuredHeight/density).toRawBits().toLong() and 0xffffffffL;view.setPadding(left,top,right,bottom);(w shl 32)or h
   }
   val root=ReaderRichLayout(view.context,view)
   return HybridReaderRichText(root,view,ViewState(root,measure))
  }
 }
}
