package com.margelo.nitro.app.pagesplatform
import android.view.View
import android.view.ViewGroup
import android.view.Window
import android.view.WindowManager
import android.view.animation.*
import androidx.activity.ComponentDialog
import androidx.activity.OnBackPressedCallback
import androidx.fragment.app.FragmentActivity
import com.margelo.nitro.renderer.*
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
/** Real full-screen native Dialog hosting the same Nitrocontroller root; recreates across Activityattachment. */
private class ReaderModalSession(val controller:HybridViewControllerSpec,val mode:String,val notify:Callback<()->Unit>):ActivityAttachment {
 private val content=(controller.view as NativeView).nativeState.view
 private var dialog:ComponentDialog?=null
 private var active=true
 private var suppress=false
 private var closing=false
 init{AndroidHost.register(this)}
 private fun animation(enter:Boolean):Animation {
  val result=if(mode=="image")AlphaAnimation(if(enter)0f else 1f,if(enter)1f else 0f).apply{interpolator=AccelerateInterpolator()}
   else TranslateAnimation(Animation.RELATIVE_TO_PARENT,0f,Animation.RELATIVE_TO_PARENT,0f,Animation.RELATIVE_TO_PARENT,if(enter)1f else 0f,Animation.RELATIVE_TO_PARENT,if(enter)0f else 1f)
  // Dialog WindowAnimationStyle uses WINDOW_ANIMATION_SCALE, including disabled systemanimations.
  val systemScale=android.provider.Settings.Global.getFloat(content.context.contentResolver,android.provider.Settings.Global.WINDOW_ANIMATION_SCALE,1f).coerceAtLeast(0f)
  result.duration=(content.resources.getInteger(android.R.integer.config_shortAnimTime)*systemScale).toLong()
  return result
 }
 fun show(activity:FragmentActivity){
  if(!active||dialog!=null)return
  (content.parent as?ViewGroup)?.removeView(content)
  val modal=ComponentDialog(activity,android.R.style.Theme_Black_NoTitleBar)
  modal.requestWindowFeature(Window.FEATURE_NO_TITLE)
  modal.setContentView(content,ViewGroup.LayoutParams(-1,-1))
  modal.setOnDismissListener{if(!suppress&&active&&!activity.isChangingConfigurations){active=false;notify.callAndForget()}}
  modal.onBackPressedDispatcher.addCallback(object:OnBackPressedCallback(true){override fun handleOnBackPressed(){if(active)notify.callAndForget()}})
  modal.setCanceledOnTouchOutside(false)
  modal.show()
  modal.window?.apply{
   setLayout(-1,-1);setBackgroundDrawableResource(android.R.color.transparent)
   attributes=attributes.apply{windowAnimations=0}
   clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN)
   addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS)
   statusBarColor=if(mode=="image")android.graphics.Color.TRANSPARENT else activity.window.statusBarColor
   navigationBarColor=activity.window.navigationBarColor
   decorView.systemUiVisibility=activity.window.decorView.systemUiVisibility and (View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION).inv()
   if(mode=="image")decorView.systemUiVisibility=decorView.systemUiVisibility or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
   setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
  }
  dialog=modal;content.startAnimation(animation(true))
 }
 fun close(){
  if(closing)return
  if(!active)return
  active=false;closing=true
  val exit=animation(false)
  exit.setAnimationListener(object:Animation.AnimationListener{
   override fun onAnimationStart(animation:Animation?){}
   override fun onAnimationRepeat(animation:Animation?){}
   override fun onAnimationEnd(animation:Animation?){suppress=true;dialog?.dismiss();dialog=null;(content.parent as?ViewGroup)?.removeView(content)}
  })
  content.startAnimation(exit)
 }
 override fun onActivityAttached(activity:FragmentActivity){show(activity)}
 override fun onActivityDetached(){suppress=true;content.clearAnimation();(content.parent as?ViewGroup)?.removeView(content);dialog?.dismiss();dialog=null;suppress=false}
}
class HybridReaderPresentation:HybridReaderPresentationSpec(){
 override fun present(presenter:HybridViewControllerSpec,controller:HybridViewControllerSpec,mode:String,onDismiss:Callback<()->Unit>):ListenerSubscription{
  require(mode=="image"||mode=="footnote")
  val session=ReaderModalSession(controller,mode,onDismiss);session.show(AndroidHost.activity)
  return ListenerSubscription(Callback.native{session.close();Unit})
 }
 companion object:HybridReaderPresentationSpec.Companion{override fun constructor()=HybridReaderPresentation()}
}
