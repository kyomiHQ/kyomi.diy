@file:OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class,androidx.compose.material3.ExperimentalMaterial3ExpressiveApi::class)
package com.margelo.nitro.app.pagesplatform

import android.graphics.Bitmap
import android.graphics.Typeface
import android.os.Build
import androidx.compose.animation.*
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.margelo.nitro.renderer.ViewState

internal class AuthComposeModel {
 var state by mutableStateOf<AuthViewState?>(null)
 var email by mutableStateOf(TextFieldValue(""))
 var otp by mutableStateOf(TextFieldValue(""))
 var logo by mutableStateOf<Bitmap?>(null)
 var google by mutableStateOf<Bitmap?>(null)
 var apple by mutableStateOf<Bitmap?>(null)
 var regular by mutableStateOf<Typeface?>(null)
 var medium by mutableStateOf<Typeface?>(null)
 var semibold by mutableStateOf<Typeface?>(null)
 var focusVersion by mutableIntStateOf(0)
 var focusOTP=false
 var action:((String)->Unit)?=null
 var emailChange:((String)->Unit)?=null
 var otpChange:((String)->Unit)?=null
 fun requestFocus(otp:Boolean){focusOTP=otp;focusVersion++}
 fun setEmail(text:String){if(email.text!=text)email=TextFieldValue(text,clamp(email.selection,text.length))}
 fun setOTP(text:String){if(otp.text!=text)otp=TextFieldValue(text,clamp(otp.selection,text.length))}
 private fun clamp(selection:TextRange,length:Int)=TextRange(selection.start.coerceAtMost(length),selection.end.coerceAtMost(length))
}
private fun color(value:Double)=Color(ViewState.colorToArgb(value))
@Composable internal fun AuthComposeContent(model:AuthComposeModel) {
 val s=model.state ?: return
 val context=LocalContext.current
 val scheme=if(s.dark){if(Build.VERSION.SDK_INT>=31)dynamicDarkColorScheme(context)else darkColorScheme()}
  else{if(Build.VERSION.SDK_INT>=31)dynamicLightColorScheme(context)else lightColorScheme()}
 // Same default theme and LTR layout as the inspected @expo/ui Host, including inherited content color.
 CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr,LocalContentColor provides scheme.onSurface){
  MaterialExpressiveTheme(colorScheme=scheme){
   if(s.kind=="init")AuthInitial(model,s)
   var mounted by remember{mutableStateOf(s.presented)}
   val sheet=rememberModalBottomSheetState(skipPartiallyExpanded=false)
   LaunchedEffect(s.presented){if(s.presented)mounted=true else{sheet.hide();mounted=false}}
   if(mounted){
    ModalBottomSheet(onDismissRequest={model.action?.invoke("will-dismiss");model.action?.invoke("dismiss")},sheetState=sheet){
     // Universal BottomSheet default contentPadding has 16dp on each horizontal edge.
     Column(Modifier.padding(horizontal=16.dp)){AuthEmailContent(model,s)}
    }
   }
   if(s.errorPresented){
    AlertDialog(onDismissRequest={model.action?.invoke("alert-dismissed")},titleContentColor=color(s.foreground),textContentColor=color(s.foreground),
     title={Text("Email sign-in error",style=buttonStyle(model,s),color=color(s.foreground))},
     text={Text(s.errorMessage ?: "Please try again.",style=bodyMediumStyle(model,s),color=color(s.foreground))},
     confirmButton={Button(onClick={model.action?.invoke("alert-dismissed")},colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=color(s.matcha))){Text("OK",style=buttonStyle(model,s),color=color(s.matcha))}})
   }
  }
 }
}
private fun buttonStyle(m:AuthComposeModel,s:AuthViewState)=TextStyle(fontFamily=m.semibold?.let(::FontFamily),fontSize=s.buttonSize.toFloat().sp,fontWeight=FontWeight.SemiBold,lineHeight=20.sp)
private fun bodyMediumStyle(m:AuthComposeModel,s:AuthViewState)=TextStyle(fontFamily=m.regular?.let(::FontFamily),fontSize=s.bodyMediumSize.toFloat().sp,lineHeight=20.sp)
private fun bodyStyle(m:AuthComposeModel,s:AuthViewState)=TextStyle(fontFamily=m.regular?.let(::FontFamily),fontSize=s.bodySize.toFloat().sp,lineHeight=24.sp)
private fun titleStyle(m:AuthComposeModel,s:AuthViewState)=TextStyle(fontFamily=m.semibold?.let(::FontFamily),fontSize=s.titleSize.toFloat().sp,fontWeight=FontWeight.SemiBold,lineHeight=32.sp)
@Composable private fun AuthImage(image:Bitmap?,size:Int,modifier:Modifier=Modifier,tint:Color?=null){
 if(image!=null)Image(image.asImageBitmap(),null,modifier.size(size.dp),colorFilter=tint?.let(ColorFilter::tint))else Spacer(modifier.size(size.dp))
}
@Composable private fun AuthInitial(m:AuthComposeModel,s:AuthViewState){
 Column(Modifier.fillMaxSize().background(color(s.background)).padding(24.dp),horizontalAlignment=Alignment.CenterHorizontally){
  Spacer(Modifier.weight(1f));AuthImage(m.logo,64,tint=color(s.matcha))
  Text("Your reading inbox.\nAll your feeds, one place.",color=color(s.foreground),style=TextStyle(fontFamily=m.semibold?.let(::FontFamily),fontSize=s.heroSize.toFloat().sp,fontWeight=FontWeight.SemiBold,lineHeight=34.sp,textAlign=TextAlign.Center))
  Spacer(Modifier.weight(1f))
  Column(Modifier.fillMaxWidth(),verticalArrangement=Arrangement.spacedBy(12.dp)){
   AuthProvider(m,s,"Continue with email","email",null,0)
   AuthProvider(m,s,"Continue with Google","google",m.google,20,enabled=s.googleReady)
   AuthProvider(m,s,"Continue with Apple","apple",m.apple,24)
  }
 }
}
@Composable private fun AuthProvider(m:AuthComposeModel,s:AuthViewState,label:String,action:String,image:Bitmap?,size:Int,enabled:Boolean=true){
 Button(onClick={m.action?.invoke(action)},enabled=enabled,shape=RoundedCornerShape(50),colors=ButtonDefaults.buttonColors(containerColor=color(s.card),contentColor=color(s.foreground)),contentPadding=PaddingValues(top=14.dp,bottom=14.dp),modifier=Modifier.fillMaxWidth()){
  Box(Modifier.fillMaxWidth()){
   if(image!=null)AuthImage(image,size,Modifier.align(Alignment.CenterStart).padding(start=20.dp),if(action=="apple")color(s.foreground)else null)
   Text(label,style=buttonStyle(m,s),modifier=Modifier.align(Alignment.Center))
  }
 }
}
@Composable private fun AuthEmailContent(m:AuthComposeModel,s:AuthViewState){
 val emailFocus=remember{FocusRequester()};val otpFocus=remember{FocusRequester()}
 val keyboard=LocalSoftwareKeyboardController.current
 LaunchedEffect(m.focusVersion){if(m.focusVersion>0){withFrameNanos{};if(m.focusOTP && !s.emailStep)otpFocus.requestFocus()else if(!m.focusOTP && s.emailStep)emailFocus.requestFocus()}}
 val enter=if(s.reduceMotion)fadeIn()else fadeIn()+scaleIn(initialScale=0.96f)+expandVertically()
 val exit=if(s.reduceMotion)fadeOut()else fadeOut()+scaleOut(targetScale=0.96f)+shrinkVertically()
 Column(Modifier.fillMaxWidth().imePadding()){
  Box(Modifier.fillMaxWidth().padding(16.dp),contentAlignment=Alignment.TopEnd){IconButton(onClick={m.action?.invoke("dismiss")}){Icon(AuthMaterialIcons.close,"Close",Modifier.size(28.dp),tint=color(s.foreground))}}
  Column(Modifier.fillMaxWidth().padding(start=24.dp,end=24.dp,bottom=24.dp).imePadding().clickable(interactionSource=remember{MutableInteractionSource()},indication=null){keyboard?.hide()},horizontalAlignment=Alignment.Start){
   Box(Modifier.size(64.dp).background(color(s.input)).clip(CircleShape),contentAlignment=Alignment.Center){Icon(AuthMaterialIcons.mail,null,Modifier.size(24.dp),tint=color(s.foreground))}
   Box(Modifier.fillMaxWidth()){
    androidx.compose.animation.AnimatedVisibility(s.emailStep,enter=enter,exit=exit){
     Column(Modifier.fillMaxWidth(),horizontalAlignment=Alignment.Start){
      Text("Continue with Email",color=color(s.foreground),style=titleStyle(m,s),modifier=Modifier.padding(top=20.dp))
      Text("Sign in or sign up to get started",color=color(s.foreground),style=bodyMediumStyle(m,s),modifier=Modifier.padding(top=6.dp))
      // Preserve original defaults: no custom editor textStyle, no singleLine prop, native M3 shape/colors.
      MaterialExpressiveTheme(motionScheme=MotionScheme.standard()){
       OutlinedTextField(value=m.email,onValueChange={incoming->val old=m.email;m.email=incoming;if(incoming.text!=old.text)m.emailChange?.invoke(incoming.text)},isError=s.emailInvalid,
        modifier=Modifier.fillMaxWidth().padding(top=24.dp).height(52.dp).focusRequester(emailFocus),textStyle=TextStyle.Default,
        keyboardOptions=KeyboardOptions(capitalization=KeyboardCapitalization.None,autoCorrectEnabled=false,keyboardType=KeyboardType.Email,imeAction=ImeAction.Done),keyboardActions=KeyboardActions(onDone={m.action?.invoke("submit")}),
        placeholder={Text("you@example.com",style=bodyMediumStyle(m,s))})
      }
     }
    }
    androidx.compose.animation.AnimatedVisibility(!s.emailStep,enter=enter,exit=exit){
     Column(Modifier.fillMaxWidth(),horizontalAlignment=Alignment.Start){
      Text("Enter your code",color=color(s.foreground),style=titleStyle(m,s),modifier=Modifier.padding(top=20.dp))
      Text("We sent a code to ${m.email.text}.",color=color(s.foreground),style=bodyStyle(m,s),modifier=Modifier.padding(top=6.dp))
      Box(Modifier.fillMaxWidth().padding(top=24.dp)){
       Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(10.dp)){
        repeat(6){slot->
         Box(Modifier.weight(1f).height(52.dp).background(color(s.input)).clip(RoundedCornerShape(14.dp)).border(2.dp,if(s.otpInvalid)color(s.validationError)else if(s.otpValue.length==slot)color(s.matcha)else Color.Transparent).clickable{otpFocus.requestFocus()},contentAlignment=Alignment.Center){
          Text(s.otpValue.getOrNull(slot)?.toString() ?: "",color=color(s.foreground),style=TextStyle(fontFamily=m.semibold?.let(::FontFamily),fontSize=s.otpSize.toFloat().sp,fontWeight=FontWeight.SemiBold,lineHeight=28.sp))
         }
        }
       }
       BasicTextField(value=m.otp,onValueChange={incoming->
        // Localized Expo TextFieldShared maxLength handling preserves incoming composition and selection.
        val next=if(incoming.text.length>6)incoming.copy(text=incoming.text.substring(0,6),selection=TextRange(incoming.selection.start.coerceAtMost(6),incoming.selection.end.coerceAtMost(6)))else incoming
        val old=m.otp;m.otp=next;if(next.text!=old.text)m.otpChange?.invoke(next.text)
       },modifier=Modifier.size(0.dp).focusRequester(otpFocus).semantics{contentType=ContentType.SmsOtpCode},
        textStyle=TextStyle.Default.copy(color=MaterialTheme.colorScheme.onSurface),cursorBrush=SolidColor(MaterialTheme.colorScheme.primary),
        keyboardOptions=KeyboardOptions(capitalization=KeyboardCapitalization.None,autoCorrectEnabled=false,keyboardType=KeyboardType.Number,imeAction=ImeAction.Done),keyboardActions=KeyboardActions(onDone={m.action?.invoke("submit")}))
      }
      Button(onClick={m.action?.invoke("different-email")},colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=color(s.foreground)),contentPadding=PaddingValues(top=12.dp,bottom=12.dp),modifier=Modifier.fillMaxWidth().padding(top=12.dp)){
       Box(Modifier.fillMaxWidth()){Text("Use a different email",style=TextStyle(fontFamily=m.medium?.let(::FontFamily),fontSize=s.bodyMediumSize.toFloat().sp,fontWeight=FontWeight.Medium,lineHeight=20.sp),modifier=Modifier.align(Alignment.Center))}
      }
     }
    }
   }
   Button(onClick={m.action?.invoke("submit")},shape=RoundedCornerShape(50),colors=ButtonDefaults.buttonColors(containerColor=color(s.matcha),contentColor=color(s.background)),contentPadding=PaddingValues(top=14.dp,bottom=14.dp),modifier=Modifier.fillMaxWidth().padding(top=24.dp,end=8.dp)){
    Box(Modifier.fillMaxWidth().height(22.dp),contentAlignment=Alignment.Center){if(s.submitting)CircularProgressIndicator(color=color(s.background),strokeWidth=2.dp,modifier=Modifier.size(20.dp))else Text(if(s.emailStep || s.otpValue.length==6)"Continue"else"Resend email",style=buttonStyle(m,s),modifier=Modifier.align(Alignment.Center))}
   }
  }
 }
}
