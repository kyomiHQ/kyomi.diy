package com.margelo.nitro.app.pagesplatform

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.Intent
import android.database.ContentObserver
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise

// Root's initializer calls AuthServiceState.initialize(activity.application), once per process.
internal object AuthServiceState : Application.ActivityLifecycleCallbacks {
  val main = Handler(Looper.getMainLooper())
  private var initialized = false
  var foreground = false
    private set
  private val listeners = mutableSetOf<Callback<(Boolean) -> Unit>>()
  fun initialize(application: Application) {
    if (initialized) return
    initialized = true
    application.registerActivityLifecycleCallbacks(this)
  }
  fun subscribe(callback: Callback<(Boolean) -> Unit>): Subscription {
    main.post { listeners.add(callback) }
    return Subscription(Callback.native { main.post { listeners.remove(callback) }; Unit })
  }
  override fun onActivityStarted(activity: Activity) {}
  override fun onActivityStopped(activity: Activity) {}
  override fun onActivityCreated(activity: Activity, state: Bundle?) {}
  private fun setForeground(activity: Activity, value: Boolean) {
    // Match RN AppState's React host resume/pause; browser trampoline activities are not the app UI.
    if (activity !is NitroActivity || foreground == value) return
    foreground = value
    listeners.toList().forEach { it.callAndForget(value) }
  }
  override fun onActivityResumed(activity: Activity) = setForeground(activity, true)
  override fun onActivityPaused(activity: Activity) = setForeground(activity, false)
  override fun onActivitySaveInstanceState(activity: Activity, state: Bundle) {}
  override fun onActivityDestroyed(activity: Activity) {}
}

class HybridAuthServices : HybridAuthServicesSpec() {
  companion object : HybridAuthServicesSpec.Companion { override fun constructor() = HybridAuthServices() }
  override fun warmUpBrowser() = PagesBrowser.warmUp()
  override fun coolDownBrowser() = PagesBrowser.coolDown()
  override fun isAppActive() = AuthServiceState.foreground
  override fun generatePKCE(): PKCE = PagesPKCE.generate()
  override fun openAuthSession(url: String, redirectURL: String): Promise<String?> {
    val promise = Promise<String?>()
    AuthServiceState.main.post {
      try {
        val target = Uri.parse(url)
        val redirect = Uri.parse(redirectURL)
        require(target.scheme in listOf("http", "https") && !target.host.isNullOrEmpty()) { "Invalid authorization URL" }
        require(!redirect.scheme.isNullOrEmpty()) { "Invalid redirect URL" }
        require(PagesAuthActivity.pending == null) { "An authorization session is already open" }
        PagesAuthActivity.pending = PagesAuthActivity.Attempt(redirect, promise)
        PlatformModule.requireActivity().startActivity(Intent(PlatformModule.requireActivity(), PagesAuthActivity::class.java).putExtra(PagesAuthActivity.URL, url))
      } catch (error: Throwable) {
        if (PagesAuthActivity.pending?.promise === promise) PagesAuthActivity.pending = null
        promise.reject(error)
      }
    }
    return promise
  }
  override fun openURL(url: String): Promise<Unit> {
    val promise = Promise<Unit>()
    AuthServiceState.main.post {
      try {
        val target = Uri.parse(url)
        require(!target.scheme.isNullOrEmpty()) { "Invalid URL" }
        PlatformModule.requireActivity().startActivity(browserIntent(target))
        promise.resolve(Unit)
      } catch (error: Throwable) { promise.reject(error) }
    }
    return promise
  }
  override fun isReduceMotionEnabled(): Boolean = Settings.Global.getFloat(PlatformModule.context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
  override fun addReduceMotionListener(callback: Callback<(Boolean) -> Unit>): Subscription {
    val resolver = PlatformModule.context.contentResolver
    val observer = object : ContentObserver(AuthServiceState.main) {
      override fun onChange(selfChange: Boolean) { callback.callAndForget(isReduceMotionEnabled()) }
    }
    resolver.registerContentObserver(Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), false, observer)
    return Subscription(Callback.native { resolver.unregisterContentObserver(observer) })
  }
  override fun addAppStateListener(callback: Callback<(Boolean) -> Unit>) = AuthServiceState.subscribe(callback)
  override fun addOnlineListener(callback: Callback<(Boolean) -> Unit>): Subscription {
    val manager = PlatformModule.context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    fun notifyStatus() {
      val caps = manager.getNetworkCapabilities(manager.activeNetwork)
      callback.callAndForget(caps?.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) == true && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED))
    }
    val listener = object : ConnectivityManager.NetworkCallback() {
      override fun onAvailable(network: Network) { notifyStatus() }
      override fun onLost(network: Network) { notifyStatus() }
      override fun onCapabilitiesChanged(network: Network, capabilities: NetworkCapabilities) { notifyStatus() }
    }
    manager.registerDefaultNetworkCallback(listener)
    notifyStatus()
    return Subscription(Callback.native { manager.unregisterNetworkCallback(listener) })
  }
}

// The null SESSION binder is the AndroidX CustomTabsIntent protocol. Browser remains a real
// installed browser; no embedded WebView receives credentials. Non-HTTP URLs use platform apps.
internal fun browserIntent(uri: Uri): Intent = PagesBrowser.intent(uri)
