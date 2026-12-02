// Native view delegation follows NitroUIRenderer/android/.../HybridView.kt (0.2.1).
// Secure bridge contract: WebViewCompat.addWebMessageListener(sourceOrigin, isMainFrame).
// Requires app-owned Android dependency androidx.webkit:webkit and WEB_MESSAGE_LISTENER support.
package com.margelo.nitro.app.reader

import android.content.Context
import android.graphics.Color
import android.net.Uri
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.*
import org.json.JSONObject

class HybridReaderView private constructor(
  private val webView: ReaderWebView,
  override val nativeState: ViewState,
) : HybridReaderViewSpec(), NativeView, ViewOperations by nativeState {
  private var loaded = false
  private val applied = mutableMapOf<String, String>()
  override var onMessage: Callback<(String) -> Unit>? = null
  override var documentHtml = ""
    set(value) {
      if (field == value) return
      field = value
      loaded = false
      applied.clear()
      webView.loadDataWithBaseURL(DOCUMENT, value, "text/html", "UTF-8", null)
    }
  override var documentJson = "{}"
    set(value) { field = value; applyState() }
  override var stateJson = "{}"
    set(value) { field = value; applyState() }
  override var scrollEnabled = true
    set(value) { field = value; webView.pageScrollingEnabled = value; webView.isVerticalScrollBarEnabled = value; webView.isHorizontalScrollBarEnabled = value }
  override var isReaderRoot = false
    set(value) { field = value /* iOS transition identifier has no Android equivalent. */ }

  init {
    nativeState.bind(this)
    check(WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
      "This Android WebView does not support the origin-restricted reader bridge. Update Android System WebView."
    }
    webView.settings.javaScriptEnabled = true
    webView.settings.domStorageEnabled = true
    webView.settings.mediaPlaybackRequiresUserGesture = true
    webView.isNestedScrollingEnabled = true
    webView.settings.allowFileAccess = false
    webView.settings.allowContentAccess = false
    webView.setBackgroundColor(Color.TRANSPARENT)
    // Host cannot be navigated to an untrusted page, and subframes cannot call its native bridge.
    WebViewCompat.addWebMessageListener(webView, "PagesReaderBridge", setOf(ORIGIN)) { _, message, origin, main, _ ->
      if (main && origin.toString() == ORIGIN) message.data?.let { onMessage?.callAndForget(it) }
    }
    webView.webViewClient = object : WebViewClient() {
      override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
        loaded = false
        val id = runCatching { JSONObject(documentJson).optString("id") }.getOrDefault("")
        val message = JSONObject().put("type", "terminated").put("documentId", id).toString()
        view.destroy()
        onMessage?.callAndForget(message)
        return true
      }
      override fun onPageFinished(view: WebView, url: String?) {
        loaded = true
        applyState()
      }
      override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
        val uri = request.url
        if (!request.isForMainFrame) return !(uri.scheme == "https" && uri.host != "reader.pages.invalid") && uri.toString() != "about:blank"
        return uri.scheme != "https" || uri.host != "reader.pages.invalid" || uri.port != -1 ||
          uri.path != "/document" || uri.query != null || uri.userInfo != null
      }
    }
  }
  private fun applyState() {
    if (!loaded) return
    for ((kind, json) in listOf("document" to documentJson, "settings" to stateJson)) {
      if (applied[kind] == json) continue
      applied[kind] = json
      val script = "window.__pagesReaderReceive(" + JSONObject.quote(kind) + "," + JSONObject.quote(json) + ")"
      webView.evaluateJavascript(script, null)
    }
  }
  companion object : HybridReaderViewSpec.Companion {
    private const val ORIGIN = "https://reader.pages.invalid"
    private const val DOCUMENT = "$ORIGIN/document"
    override fun constructor(): HybridReaderView {
      val view = ReaderWebView(AndroidHost.context)
      return HybridReaderView(view, ViewState(view))
    }
  }
}

/** Keep island touch/iframe interactions while pinning its outer document offset. */
private class ReaderWebView(context: Context) : WebView(context) {
  var pageScrollingEnabled = true
  override fun onScrollChanged(left: Int, top: Int, oldLeft: Int, oldTop: Int) {
    if (!pageScrollingEnabled && (left != 0 || top != 0)) {
      super.scrollTo(0, 0)
    } else {
      super.onScrollChanged(left, top, oldLeft, oldTop)
    }
  }
}
