package com.margelo.nitro.app.pagesplatform
import android.provider.OpenableColumns
import java.io.ByteArrayOutputStream
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import com.margelo.nitro.core.Promise
import com.margelo.nitroui.runtime.NitroActivity

internal object PagesDocumentPicker {
  private var launcher: ActivityResultLauncher<Array<String>>? = null
  private var pending: Promise<PickedDocument?>? = null
  private const val MAX_BYTES = 10 * 1024 * 1024
  fun attach(activity: NitroActivity) {
    val registered = activity.activityResultRegistry.register("pages.opml.document", ActivityResultContracts.OpenDocument()) { uri ->
      val promise = pending ?: return@register
      pending = null
      if (uri == null) { promise.resolve(null); return@register }
      try {
        val resolver = activity.contentResolver
        var name = uri.lastPathSegment ?: "document.opml"
        resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE), null, null, null)?.use { cursor ->
          if (cursor.moveToFirst()) {
            val nameIndex = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
            val sizeIndex = cursor.getColumnIndex(OpenableColumns.SIZE)
            if (nameIndex >= 0 && !cursor.isNull(nameIndex)) name = cursor.getString(nameIndex)
            if (sizeIndex >= 0 && !cursor.isNull(sizeIndex)) require(cursor.getLong(sizeIndex) <= MAX_BYTES) { "Choose an OPML file smaller than 10 MB." }
          }
        }
        val bytes = resolver.openInputStream(uri)?.use { input ->
          val output = ByteArrayOutputStream()
          val buffer = ByteArray(8192)
          while (output.size() <= MAX_BYTES) {
            val count = input.read(buffer, 0, minOf(buffer.size, MAX_BYTES + 1 - output.size()))
            if (count < 0) break
            output.write(buffer, 0, count)
          }
          output.toByteArray() } ?: error("The selected document could not be opened.")
        require(bytes.size <= MAX_BYTES) { "Choose an OPML file smaller than 10 MB." }
        // Fetch.text() uses UTF-8 replacement decoding and removes an initial BOM.
        val content = bytes.toString(Charsets.UTF_8).removePrefix("\uFEFF")
        promise.resolve(PickedDocument(name, content, bytes.size.toDouble()))
      } catch (error: Throwable) { promise.reject(error) }
    }
    launcher = registered
    activity.lifecycle.addObserver(LifecycleEventObserver { _, event ->
      if (event == Lifecycle.Event.ON_DESTROY) {
        if (launcher === registered) launcher = null
        registered.unregister()
        if (!activity.isChangingConfigurations) { pending?.resolve(null); pending = null }
      }
    })
  }
  fun launch(): Promise<PickedDocument?> {
    check(pending == null) { "A document picker is already open." }
    val launch = launcher ?: error("No active Pages activity")
    val promise = Promise<PickedDocument?>()
    pending = promise
    try { launch.launch(arrayOf("*/*")) } catch (error: Throwable) { pending = null; promise.reject(error) }
    return promise
  }
}
