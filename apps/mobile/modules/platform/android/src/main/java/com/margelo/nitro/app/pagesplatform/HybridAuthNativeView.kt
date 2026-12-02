package com.margelo.nitro.app.pagesplatform
import android.widget.TextView
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.platform.ViewCompositionStrategy
import com.margelo.nitro.renderer.*
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import java.lang.ref.WeakReference

class HybridAuthNativeView private constructor(
 private val compose:ComposeView,
 private val model:AuthComposeModel,
 override val nativeState:ViewState,
):HybridAuthNativeViewSpec(),NativeView,ViewOperations by nativeState {
 init {
  nativeState.bind(this)
  val owner=WeakReference(this)
  model.action={owner.get()?.onAction?.callAndForget(it)}
  model.emailChange={owner.get()?.onEmailChange?.callAndForget(it)}
  model.otpChange={owner.get()?.onOTPChange?.callAndForget(it)}
  compose.setViewCompositionStrategy(ViewCompositionStrategy.DisposeOnViewTreeLifecycleDestroyed)
  compose.setContent{AuthComposeContent(model)}
 }
 override var regularFontProbe:HybridLabelSpec?=null
  set(value){field=value;model.regular=((value as? NativeView)?.nativeState?.view as? TextView)?.typeface}
 override var mediumFontProbe:HybridLabelSpec?=null
  set(value){field=value;model.medium=((value as? NativeView)?.nativeState?.view as? TextView)?.typeface}
 override var semiboldFontProbe:HybridLabelSpec?=null
  set(value){field=value;model.semibold=((value as? NativeView)?.nativeState?.view as? TextView)?.typeface}
 override var state:AuthViewState?
  get()=model.state
  set(value){model.state=value}
 override var logo:HybridImageSpec?=null
  set(value){field=value;model.logo=value?.bitmap}
 override var google:HybridImageSpec?=null
  set(value){field=value;model.google=value?.bitmap}
 override var apple:HybridImageSpec?=null
  set(value){field=value;model.apple=value?.bitmap}
 // Lock image is iOS-only: Android's original header remains Material mail on both steps.
 override var lock:HybridImageSpec?=null
 override var onAction:Callback<(String)->Unit>?=null
 override var onEmailChange:Callback<(String)->Unit>?=null
 override var onOTPChange:Callback<(String)->Unit>?=null
 override fun focusEmail(){model.requestFocus(false)}
 override fun focusOTP(){model.requestFocus(true)}
 override fun setEmail(value:String){model.setEmail(value)}
 override fun setOTP(value:String){model.setOTP(value)}
 companion object:HybridAuthNativeViewSpec.Companion {
  override fun constructor():HybridAuthNativeView {
   val model=AuthComposeModel()
   val compose=ComposeView(PlatformModule.context)
   return HybridAuthNativeView(compose,model,ViewState(compose))
  }
 }
}
