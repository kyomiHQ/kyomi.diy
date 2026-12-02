// Preserve existing expo-web-browser warmUpAsync/coolDownAsync using its AndroidX1.6 API.
// https://developer.chrome.com/docs/android/custom-tabs/guide-warmup-prefetch
package com.margelo.nitro.app.pagesplatform
import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent
import androidx.browser.customtabs.CustomTabsServiceConnection
import androidx.browser.customtabs.CustomTabsSession

internal object PagesBrowser {
  private var connection: CustomTabsServiceConnection? = null
  private var session: CustomTabsSession? = null
  private var browserPackage: String? = null
  fun warmUp() {
    if (connection != null) return
    val context = PlatformModule.context
    val name = CustomTabsClient.getPackageName(context, null) ?: return
    val candidate = object : CustomTabsServiceConnection() {
      override fun onCustomTabsServiceConnected(name: ComponentName, client: CustomTabsClient) {
        client.warmup(0)
        session = client.newSession(null)
      }
      override fun onServiceDisconnected(name: ComponentName) { session = null }
    }
    if (CustomTabsClient.bindCustomTabsService(context, name, candidate)) { connection = candidate; browserPackage = name }
  }
  fun coolDown() {
    connection?.let { runCatching { PlatformModule.context.unbindService(it) } }
    connection = null; session = null; browserPackage = null
  }
  fun intent(uri: Uri): Intent {
    if (uri.scheme !in listOf("http", "https")) return Intent(Intent.ACTION_VIEW, uri)
    return CustomTabsIntent.Builder(session).build().intent.apply {
      data = uri
      browserPackage?.let { setPackage(it) }
    }
  }
}
