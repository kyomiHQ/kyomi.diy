package com.margelo.nitro.app.pagesplatform

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import com.margelo.nitro.core.Promise

/** Localized Expo BrowserProxyActivity pause/resume trampoline, plus exact callback routing. */
class PagesAuthActivity : Activity() {
  internal data class Attempt(val redirect: Uri, val promise: Promise<String?>)
  companion object {
    internal const val URL = "pages.auth.URL"
    internal var pending: Attempt? = null // accessed on the main looper only
  }
  private var launched = false
  private var paused = false
  override fun onCreate(state: Bundle?) {
    super.onCreate(state)
    if (intent.data != null) { completeRedirect(intent.data!!); return }
    launched = state?.getBoolean("launched") ?: false
    paused = state?.getBoolean("paused") ?: false
    if (state != null) return
    val url = intent.getStringExtra(URL)
    if (url == null || pending == null) { finish(); return }
    try {
      startActivity(browserIntent(Uri.parse(url)))
      launched = true
    } catch (error: Throwable) {
      pending?.promise?.reject(error); pending = null; finish()
    }
  }
  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    intent.data?.let(::completeRedirect)
  }
  private fun completeRedirect(callback: Uri) {
    val attempt = pending
    if (attempt != null) {
      if (callback.scheme.equals(attempt.redirect.scheme, true) && callback.host.equals(attempt.redirect.host, true) && callback.port == attempt.redirect.port && callback.path == attempt.redirect.path) {
        // JS validates OAuth state and exchanges the authorization code with its PKCE verifier.
        attempt.promise.resolve(callback.toString())
      } else { attempt.promise.reject(IllegalArgumentException("Authorization callback endpoint mismatch")) }
      pending = null
    }
    finish()
  }
  override fun onResume() {
    super.onResume()
    // Initial resume occurs before Custom Tabs opens. Only a subsequent return is cancellation.
    if (launched && paused) { pending?.promise?.resolve(null); pending = null; finish() }
  }
  override fun onPause() { super.onPause(); paused = true }
  override fun onSaveInstanceState(outState: Bundle) {
    super.onSaveInstanceState(outState)
    outState.putBoolean("launched", launched); outState.putBoolean("paused", paused)
  }
}
