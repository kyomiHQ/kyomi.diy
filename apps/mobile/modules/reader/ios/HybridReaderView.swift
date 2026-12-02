// Native binding/view composition: NitroUI docs/native-modules.mdx and
// NitroUIRenderer/Sources/NitroUIRenderer/Components/{HybridView,View}.swift (0.2.1).
// Platform contract read from iPhoneSimulator27.2.sdk/WebKit.framework/Headers:
// WKScriptMessage.h, WKFrameInfo.h, WKNavigationDelegate.h, WKWebView.h.
import Foundation
import NitroModules
import NitroUIRenderer
import UIKit
import WebKit

private final class ReaderMessageProxy: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
  weak var owner: HybridReaderView?
  func userContentController(
    _ controller: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    owner?.receive(message)
  }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { owner?.rendererTerminated() }
  func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
    owner?.navigationFinished()
  }
  func webView(
    _ view: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    guard let owner else {
      decisionHandler(.cancel)
      return
    }
    owner.decideNavigation(action, decisionHandler: decisionHandler)
  }
}

final class HybridReaderView: HybridReaderViewSpec {
  typealias AllowedChildrenType = Never
  static let documentURL = URL(string: "https://reader.pages.invalid/document")!
  let view: WKWebView
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  private let messageProxy: ReaderMessageProxy
  private var loaded = false
  private var applied: [String: String] = [:]
  private var loadingAppDocument = false
  var onMessage: (any Callback<String, Void>)?
  var documentHtml = "" {
    didSet {
      guard documentHtml != oldValue else { return }
      loaded = false
      applied.removeAll()
      loadingAppDocument = true
      view.loadHTMLString(documentHtml, baseURL: Self.documentURL)
    }
  }
  var stateJson = "{}" { didSet { applyState() } }
  var documentJson = "{}" { didSet { applyState() } }
  var scrollEnabled = true {
    didSet { view.scrollView.isScrollEnabled = scrollEnabled }
  }
  var isReaderRoot = false {
    didSet {
      view.scrollView.contentInsetAdjustmentBehavior = isReaderRoot ? .automatic : .never
    }
  }

  override init() throws {
    let proxy = ReaderMessageProxy()
    messageProxy = proxy
    let configuration = WKWebViewConfiguration()
    // No bridge from this view can read credentials, open a browser, or invoke native services.
    configuration.userContentController.add(proxy, name: "pagesReader")
    configuration.defaultWebpagePreferences.allowsContentJavaScript = true
    // Carry the installed Expo DOM WebView defaults, audited before removing its host.
    configuration.allowsInlineMediaPlayback = true
    configuration.allowsPictureInPictureMediaPlayback = true
    configuration.allowsAirPlayForMediaPlayback = true
    configuration.mediaTypesRequiringUserActionForPlayback = .all
    view = WKWebView(frame: .zero, configuration: configuration)
    try super.init()
    proxy.owner = self
    view.navigationDelegate = proxy
    view.isOpaque = false
    view.backgroundColor = .clear
    view.scrollView.backgroundColor = .clear
    view.scrollView.contentInsetAdjustmentBehavior = .never
    view.scrollView.isDirectionalLockEnabled = true
    view.allowsBackForwardNavigationGestures = false
  }

  fileprivate func receive(_ message: WKScriptMessage) {
    guard message.webView === view, message.frameInfo.isMainFrame,
      message.frameInfo.securityOrigin.protocol == "https",
      message.frameInfo.securityOrigin.host == Self.documentURL.host,
      [0, 443].contains(message.frameInfo.securityOrigin.port),
      let value = message.body as? String
    else { return }
    emit(value)
  }

  fileprivate func rendererTerminated() {
    // The React host remounts a fresh view; Android also cannot reuse a dead renderer.
    let id = (try? JSONSerialization.jsonObject(with: Data(documentJson.utf8))) as? [String: Any]
    let value: [String: Any] = ["type": "terminated", "documentId": id?["id"] ?? ""]
    if let data = try? JSONSerialization.data(withJSONObject: value),
      let raw = String(data: data, encoding: .utf8)
    {
      emit(raw)
    }
  }
  private func emit(_ value: String) {
    do { try onMessage?.callSync(value) } catch { UIErrorHandler.report(error) }
  }

  private func applyState() {
    guard loaded else { return }
    for (kind, json) in [("document", documentJson), ("settings", stateJson)] {
      guard applied[kind] != json else { continue }
      // Keep document and settings channels separate: font/theme edits retain reader object identity.
      guard let data = try? JSONSerialization.data(withJSONObject: [kind, json]),
        let quoted = String(data: data, encoding: .utf8)
      else { continue }
      applied[kind] = json
      view.evaluateJavaScript("window.__pagesReaderReceive(...(\(quoted)))") {
        [weak self] _, error in
        if error != nil {
          if self?.applied[kind] == json { self?.applied[kind] = nil }
          self?.emit("{\"type\":\"error\",\"message\":\"Reader state could not be applied\"}")
        }
      }
    }
  }

  fileprivate func navigationFinished() {
    loadingAppDocument = false
    loaded = true
    applyState()
    // This is not article readiness: the existing DOM progress hook emits that after restoration.
  }

  fileprivate func decideNavigation(
    _ navigationAction: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    guard let frame = navigationAction.targetFrame, let url = navigationAction.request.url else {
      decisionHandler(.cancel)
      return
    }
    if !frame.isMainFrame {
      let remoteFrame = url.scheme == "https" && url.host != Self.documentURL.host
      decisionHandler(remoteFrame || url.absoluteString == "about:blank" ? .allow : .cancel)
      return
    }
    var components = URLComponents(url: url, resolvingAgainstBaseURL: false)
    components?.fragment = nil
    let sameDocument = components?.url == Self.documentURL
    let initial =
      loadingAppDocument && url.absoluteString == "about:blank"
      && navigationAction.navigationType == .other
    decisionHandler(sameDocument || initial ? .allow : .cancel)
  }
}
