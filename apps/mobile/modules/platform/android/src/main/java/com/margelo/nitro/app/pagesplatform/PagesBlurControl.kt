package com.margelo.nitro.app.pagesplatform
import android.content.Context
import android.graphics.*
import android.os.Build
import android.widget.FrameLayout
import eightbitlab.com.blurview.BlurView
// Native algorithm/tint mapping localized from expo-blur/ExpoBlurView.kt and enums/TintStyle.kt.
class PagesBlurControl(context: Context): FrameLayout(context) {
  private val blur = BlurView(context)
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  var target: PagesBlurTarget? = null; set(value) { if(field === value) return; field=value; configure() }
  var intensity = 50f; set(value) { field=value.coerceIn(0f,100f); applySettings() }
  var tint = "light"; set(value) { field=value; applySettings() }
  var reduction = 4f; set(value) { field=value.coerceAtLeast(.01f); applySettings() }
  var legacyHeaderShadow = false; set(value) { field=value; invalidate() }
  private var shadowDensity = -1f
  private val shadowPaint = Paint().apply { color=Color.argb(31,0,0,0) }
  var progressive = false; set(value) { field=value; invalidate() }
  var direction = "top"; set(value) { field=value; invalidate() }
  init { addView(blur, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)); importantForAccessibility=IMPORTANT_FOR_ACCESSIBILITY_NO; isClickable=false }
  override fun onAttachedToWindow() { super.onAttachedToWindow(); configure() }
  private fun configure() {
    target?.let { blur.setupWith(it).setFrameClearDrawable(rootView.background) }
    applySettings()
  }
  private fun tintColor(): Int {
    val strength = intensity / 100f
    return when(tint) {
      "dark" -> Color.argb((255*strength*.69f).toInt(),25,25,25)
      "light" -> Color.argb((255*strength*.78f).toInt(),249,249,249)
      "systemThickMaterial" -> Color.argb((255*strength*.97f).toInt(),153,153,153)
      "systemChromeMaterial" -> Color.argb((255*strength*.75f).toInt(),255,255,255)
      else -> Color.argb((255*strength*.44f).toInt(),255,255,255)
    }
  }
  private fun applySettings() {
    val enabled = Build.VERSION.SDK_INT >= 31 && target != null && intensity > 0
    blur.setBlurEnabled(enabled)
    if(enabled) { blur.setBlurRadius(intensity/reduction); blur.setOverlayColor(tintColor()); setBackgroundColor(Color.TRANSPARENT) }
    else { blur.setOverlayColor(Color.TRANSPARENT); setBackgroundColor(tintColor()) }
    invalidate()
  }
  // Localized rectangular OutsetBoxShadowDrawable.drawShadowRect + FilterHelper.sigmaToRadius
  // from React Native0.86.3 (Meta Platforms, MIT). OnlyAPI28–30; stockNitro handlesAPI31+.
  private fun drawLegacyHeaderShadow(canvas: Canvas) {
    if (!legacyHeaderShadow || Build.VERSION.SDK_INT < 28 || Build.VERSION.SDK_INT >= 31) return
    val density=resources.displayMetrics.density
    if (density != shadowDensity) {
      shadowDensity=density
      val radius=if(density > .5f) (density-.5f)/.57735f else 0f
      shadowPaint.maskFilter=if(radius > 0) BlurMaskFilter(radius,BlurMaskFilter.Blur.NORMAL) else null
    }
    val saved=canvas.save()
    canvas.clipOutRect(0,0,width,height)
    canvas.drawRect(0f,density,width.toFloat(),height+density,shadowPaint)
    canvas.restoreToCount(saved)
  }
  override fun draw(canvas: Canvas) {
    drawLegacyHeaderShadow(canvas)
    if(!progressive) { super.draw(canvas); return }
    val count=canvas.saveLayer(0f,0f,width.toFloat(),height.toFloat(),null)
    super.draw(canvas)
    val y0=if(direction=="top") 0f else height.toFloat(); val y1=height-y0
    paint.shader=LinearGradient(0f,y0,0f,y1,intArrayOf(Color.BLACK,Color.BLACK,Color.argb(242,0,0,0),Color.argb(209,0,0,0),Color.argb(158,0,0,0),Color.argb(97,0,0,0),Color.argb(41,0,0,0),Color.TRANSPARENT),floatArrayOf(0f,.30f,.45f,.58f,.70f,.81f,.91f,1f),Shader.TileMode.CLAMP)
    paint.xfermode=PorterDuffXfermode(PorterDuff.Mode.DST_IN)
    canvas.drawRect(0f,0f,width.toFloat(),height.toFloat(),paint)
    paint.xfermode=null;canvas.restoreToCount(count)
    val base=if(tint=="dark") 0 else 255
    paint.shader=LinearGradient(0f,y0,0f,y1,intArrayOf(Color.argb(245,base,base,base),Color.argb(219,base,base,base),Color.argb(128,base,base,base),Color.argb(41,base,base,base),Color.argb(0,base,base,base)),floatArrayOf(0f,.34f,.60f,.80f,.98f),Shader.TileMode.CLAMP)
    canvas.drawRect(0f,0f,width.toFloat(),height.toFloat(),paint);paint.shader=null
  }
}
