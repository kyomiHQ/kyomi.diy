// https://nitro-ui.com/docs/native-modules
// https://developer.android.com/reference/android/widget/TextView#setOnEditorActionListener(android.widget.TextView.OnEditorActionListener)
// https://developer.android.com/identity/autofill/autofill-optimize
package com.margelo.nitro.app.pagesplatform
import android.text.InputType
import android.util.TypedValue
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.TextView
import com.margelo.nitro.renderer.HybridLabelSpec
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.HybridTextInputSpec
import com.margelo.nitro.renderer.NativeView

class HybridInputTraits : HybridInputTraitsSpec() {
  override fun bind(input: HybridTextInputSpec, options: InputOptions, fontProbe: HybridLabelSpec, onSubmit: Callback<() -> Unit>?): ListenerSubscription {
    val editor = (input as? NativeView)?.nativeState?.view as? EditText
      ?: throw IllegalArgumentException("Auth input must be a native editor")
    require(!input.multiline) { "Auth input must be single-line" }
    require(options.kind == "email" || options.kind == "otp" || options.kind == "search") { "Unknown auth input kind" }
    val inputType = if (options.kind == "email")
      InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
      else if (options.kind == "otp") InputType.TYPE_CLASS_NUMBER
      else InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
    val originalLineExtra = editor.lineSpacingExtra
    val originalLineMultiplier = editor.lineSpacingMultiplier
    val originalHighlight = editor.highlightColor
    val originalHintColors = editor.hintTextColors
    val originalCursor = if (android.os.Build.VERSION.SDK_INT >= 29) editor.textCursorDrawable else null
    val label = (fontProbe as? NativeView)?.nativeState?.view as? TextView
      ?: throw IllegalArgumentException("Font resolver must be a native label")
    require(options.fontSize.isFinite() && options.fontSize > 0) { "Invalid font size" }
    require(options.color.isFinite() && options.color >= 0 && options.color <= 0xffffffffL.toDouble() && options.color == options.color.toLong().toDouble()) { "Invalid text color" }
    editor.setTextSize(if (options.allowFontScaling) TypedValue.COMPLEX_UNIT_SP else TypedValue.COMPLEX_UNIT_DIP, options.fontSize.toFloat())
    val rgba = options.color.toLong()
    editor.setTextColor(((rgba and 255) shl 24 or (rgba ushr 8)).toInt())
    fun color(value: Double): Int {
      require(value.isFinite() && value >= 0 && value <= 0xffffffffL.toDouble() && value == value.toLong().toDouble())
      val packed = value.toLong()
      return ((packed and 255) shl 24 or (packed ushr 8)).toInt()
    }
    options.selectionColor?.let { editor.highlightColor = color(it) }
    options.placeholderColor?.let { editor.setHintTextColor(color(it)) }
    // clearButtonMode is iOS-only, matching the existing React Native prop.
    // Cursor tint requires API29; preserving the original theme tint on API26-28 needs native theme setup.
    if (android.os.Build.VERSION.SDK_INT >= 29 && (options.cursorColor != null || options.selectionColor != null)) {
      val cursor = editor.textCursorDrawable?.constantState?.newDrawable()?.mutate()
      val tint = (options.cursorColor ?: options.selectionColor!!).toLong()
      cursor?.setTint(((tint and 255) shl 24 or (tint ushr 8)).toInt())
      editor.textCursorDrawable = cursor
    }
    // Keep the stock editor/TextWatcher/InputConnection and composition pipeline.
    if (editor.inputType != inputType) editor.inputType = inputType
    editor.typeface = label.typeface
    options.lineHeight?.let { lineHeight ->
      require(lineHeight.isFinite() && lineHeight > 0) { "Invalid line height" }
      // RN TextAttributeProps.kt:35–43 converts lineHeight independently usingSP (nonlinear at API34+).
      val unit = if(options.allowFontScaling) TypedValue.COMPLEX_UNIT_SP else TypedValue.COMPLEX_UNIT_DIP
      val pixels = kotlin.math.ceil(TypedValue.applyDimension(unit,lineHeight.toFloat(),editor.resources.displayMetrics).toDouble()).toInt()
      if(android.os.Build.VERSION.SDK_INT >= 28) editor.setLineHeight(pixels)
      else editor.setLineSpacing((pixels-editor.paint.getFontMetricsInt(null)).toFloat(),1f)
      (input as? NativeView)?.nativeState?.layoutNode?.markDirty()
    }
    editor.imeOptions = if (options.kind == "search") EditorInfo.IME_ACTION_SEARCH else EditorInfo.IME_ACTION_DONE
    if (options.kind == "search") {
      editor.setAutofillHints()
      editor.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
    } else {
      editor.setAutofillHints(if (options.kind == "email") View.AUTOFILL_HINT_EMAIL_ADDRESS else "smsOTPCode")
      editor.importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_YES
    }
    editor.contentDescription = options.accessibilityLabel
    editor.accessibilityDelegate = object : View.AccessibilityDelegate() {
      override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
        super.onInitializeAccessibilityNodeInfo(host, info)
        info.hintText = options.accessibilityHint
        info.isShowingHintText = editor.text.isEmpty()
      }
    }
    editor.isEnabled = options.enabled
    editor.setOnEditorActionListener { _, action, event ->
      val done = action == EditorInfo.IME_ACTION_DONE || options.kind == "search" && action == EditorInfo.IME_ACTION_SEARCH
      val enter = event?.keyCode == KeyEvent.KEYCODE_ENTER
      if (done || enter) {
        if (event == null && done || event?.action == KeyEvent.ACTION_UP && enter) onSubmit?.callAndForget()
        true
      } else false
    }
    val remove: Callback<() -> Unit> = Callback.native {
      editor.setLineSpacing(originalLineExtra,originalLineMultiplier)
      editor.highlightColor = originalHighlight
      editor.setHintTextColor(originalHintColors)
      if (android.os.Build.VERSION.SDK_INT >= 29) editor.textCursorDrawable = originalCursor
      editor.setOnEditorActionListener(null)
      editor.accessibilityDelegate = null
      Unit
    }
    return ListenerSubscription(remove)
  }
  companion object : HybridInputTraitsSpec.Companion {
    override fun constructor() = HybridInputTraits()
  }
}
