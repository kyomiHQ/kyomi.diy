// Nitro binding https://nitro-ui.com/docs/native-modules; Android framework picker/menu/share APIs.
package com.margelo.nitro.app.pagesplatform
import android.app.AlertDialog
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Vibrator
import android.os.VibratorManager
import android.os.VibrationEffect
import android.view.HapticFeedbackConstants
import android.view.Menu
import android.widget.PopupMenu
import androidx.core.view.MenuItemCompat
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.HybridLabelSpec
import com.margelo.nitro.renderer.NativeView

class HybridPagesServices : HybridPagesServicesSpec() {
  override fun alert(title: String, message: String) {
    AlertDialog.Builder(PlatformModule.requireActivity()).setTitle(title).setMessage(message).setPositiveButton("OK", null).show()
  }
  override fun confirm(title: String, message: String, destructiveLabel: String): Promise<Boolean> {
    val promise = Promise<Boolean>()
    AlertDialog.Builder(PlatformModule.requireActivity()).setTitle(title).setMessage(message)
      .setNegativeButton("Cancel") { _, _ -> promise.resolve(false) }
      .setPositiveButton(destructiveLabel) { _, _ -> promise.resolve(true) }
      .setOnCancelListener { promise.resolve(false) }.show()
    return promise
  }
  override fun choose(title: String, message: String, actions: Array<NativeAction>): Promise<String?> {
    val promise = Promise<String?>()
    val enabled = actions.filter { it.disabled != true && it.id != "cancel" }
    AlertDialog.Builder(PlatformModule.requireActivity()).setTitle(title).setMessage(message)
      .setItems(enabled.map { it.title }.toTypedArray()) { _, index -> promise.resolve(enabled[index].id) }
      .setNegativeButton("Cancel") { _, _ -> promise.resolve(null) }
      .setOnCancelListener { promise.resolve(null) }.show()
    return promise
  }
  override fun showMenu(view: HybridViewSpec, actions: Array<NativeAction>, onSelect: Callback<(String) -> Unit>): ListenerSubscription {
    val anchor = (view as? NativeView)?.nativeState?.view ?: error("Menu anchor must be native")
    val popup = PopupMenu(PlatformModule.requireActivity(), anchor)
    val ids = mutableMapOf<Int, String>()
    var nextId = 1
    fun children(menu: Menu, parentId: String?, ancestors: Set<String>) {
      for (item in actions.filter { it.parentId == parentId }) {
        val id = nextId++
        val hasChildren = actions.any { it.parentId == item.id } && item.id !in ancestors
        val native = if (hasChildren) menu.addSubMenu(Menu.NONE, id, Menu.NONE, item.title).also {
          children(it, item.id, ancestors + item.id)
        }.item else menu.add(Menu.NONE, id, Menu.NONE, item.title)
        native.isEnabled = item.disabled != true
        native.isCheckable = item.checked != null
        native.isChecked = item.checked == true
        ids[id] = item.id
      }
    }
    children(popup.menu, null, emptySet())
    popup.setOnMenuItemClickListener { item -> ids[item.itemId]?.let { onSelect.callAndForget(it) }; true }
    popup.show()
    return ListenerSubscription(Callback.native { popup.dismiss(); Unit })
  }
  override fun share(content: SharedContent): Promise<Unit> {
    val intent = Intent(Intent.ACTION_SEND).apply {
      type = "text/plain"
      putExtra(Intent.EXTRA_TEXT, listOfNotNull(content.message, content.url).joinToString("\n"))
      content.title?.let { putExtra(Intent.EXTRA_SUBJECT, it) }
    }
    PlatformModule.requireActivity().startActivity(Intent.createChooser(intent, null))
    // Android's former RN Share resolved when the chooser opened (no result callback).
    return Promise.resolved(Unit)
  }
  override fun pickDocument(): Promise<PickedDocument?> = PagesDocumentPicker.launch()
  override fun haptic(kind: HapticKind) {
    if (kind == HapticKind.TOGGLE_ON || kind == HapticKind.TOGGLE_OFF) {
      val constant = if (Build.VERSION.SDK_INT >= 34) {
        if (kind == HapticKind.TOGGLE_ON) HapticFeedbackConstants.TOGGLE_ON else HapticFeedbackConstants.TOGGLE_OFF
      } else HapticFeedbackConstants.CLOCK_TICK
      PlatformModule.requireActivity().window.decorView.performHapticFeedback(constant)
      return
    }
    // Exact Expo Haptics57 waveform values used by the existing app (API26+).
    val pattern = when (kind) {
      HapticKind.SUCCESS -> longArrayOf(0, 40, 100, 40) to intArrayOf(0, 50, 0, 60)
      HapticKind.WARNING -> longArrayOf(0, 40, 120, 60) to intArrayOf(0, 40, 0, 60)
      HapticKind.ERROR -> longArrayOf(0, 60, 100, 40, 80, 50) to intArrayOf(0, 50, 0, 40, 0, 50)
      else -> longArrayOf(0, 50) to intArrayOf(0, 30)
    }
    val context = PlatformModule.context
    val vibrator = if (Build.VERSION.SDK_INT >= 31) (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
      else @Suppress("DEPRECATION") (context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator)
    vibrator.vibrate(VibrationEffect.createWaveform(pattern.first, pattern.second, -1))
  }

  override fun copyText(text: String) {
    (PlatformModule.context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager)
      .setPrimaryClip(ClipData.newPlainText("", text))
  }
  override fun registerFonts(labels: Array<HybridLabelSpec>) {
    // Renderer font probes already own the native Typeface; no process-wide Android name registration is needed.
    labels.forEach { require(it is NativeView) { "Font resolver must be a native label" } }
  }
  companion object : HybridPagesServicesSpec.Companion { override fun constructor() = HybridPagesServices() }
}
