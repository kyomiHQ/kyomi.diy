// Activity initialization pattern: https://nitro-ui.com/docs/native-modules
package com.margelo.nitro.app.pagesplatform

import android.content.Context
import java.lang.ref.WeakReference
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer

object PlatformModule : NitroActivityInitializer {
  internal lateinit var context: Context
    private set
  private var activity = WeakReference<NitroActivity>(null)
  internal fun requireActivity(): NitroActivity = activity.get() ?: error("No active Pages activity")
  override fun onCreate(activity: NitroActivity) {
    this.activity = WeakReference(activity)
    PagesDocumentPicker.attach(activity)
    AuthServiceState.initialize(activity.application)
    context = activity.applicationContext
  }
}
