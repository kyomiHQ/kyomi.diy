import AuthenticationServices
import Network
import NitroModules
import SafariServices
// Localization sources: Expo web-browser57.0.3 expo-web-browser/ios/WebAuthSession.swift (ASWebAuthenticationSession)
// and native NitroUI HybridLinking.swift (Promise + UIApplication URL opening).
import UIKit

private final class AuthPresentationContext: NSObject,
  ASWebAuthenticationPresentationContextProviding
{
  func anchor() -> ASPresentationAnchor {
    UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }.first(where: { $0.isKeyWindow }) ?? ASPresentationAnchor()
  }
  func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
    anchor()
  }
}
final class HybridAuthServices: HybridAuthServicesSpec {
  private let context = AuthPresentationContext()
  private var authSession: ASWebAuthenticationSession?
  private var authPromise: (any Promise<String?>)?
  private func error(_ message: String) -> NSError {
    NSError(domain: "Pages.AuthServices", code: 1, userInfo: [NSLocalizedDescriptionKey: message])
  }
  private func matches(_ callback: URL, _ redirect: URL) -> Bool {
    callback.scheme?.lowercased() == redirect.scheme?.lowercased()
      && callback.host?.lowercased() == redirect.host?.lowercased()
      && callback.port == redirect.port && callback.path == redirect.path
  }
  func warmUpBrowser() throws {}  // Original hook warms only Android.
  func coolDownBrowser() throws {}
  func isAppActive() throws -> Bool {
    MainActor.assumeIsolated { UIApplication.shared.applicationState == .active }
  }
  func generatePKCE() throws -> PKCE { try PagesPKCE.generate() }
  func openAuthSession(url: String, redirectURL: String) throws -> any Promise<String?> {
    guard let target = URL(string: url),
      ["https", "http"].contains(target.scheme?.lowercased() ?? ""),
      let redirect = URL(string: redirectURL), let scheme = redirect.scheme, !scheme.isEmpty
    else {
      throw error("Invalid authorization or redirect URL")
    }
    let promise: any Promise<String?> = .pending()
    DispatchQueue.main.async {
      guard self.authSession == nil else {
        promise.reject(error: self.error("An authorization session is already open"))
        return
      }
      self.authPromise = promise
      let session = ASWebAuthenticationSession(url: target, callbackURLScheme: scheme) {
        callback, failure in
        defer {
          self.authSession = nil
          self.authPromise = nil
        }
        if let callback {
          guard self.matches(callback, redirect) else {
            promise.reject(error: self.error("Authorization callback endpoint mismatch"))
            return
          }
          // PKCE, state, OAuth error/access_denied and token exchange remain in the existing JS flow.
          promise.resolve(result: callback.absoluteString)
        } else if let failure, (failure as? ASWebAuthenticationSessionError)?.code != .canceledLogin
        {
          promise.reject(error: failure)
        } else {
          promise.resolve(result: nil)
        }
      }
      session.presentationContextProvider = self.context
      session.prefersEphemeralWebBrowserSession = false  // Expo default; retain browser sign-in cookies.
      self.authSession = session
      if !session.start() {
        self.authSession = nil
        self.authPromise = nil
        promise.reject(error: self.error("Authorization session could not start"))
      }
    }
    return promise
  }
  func openURL(url: String) throws -> any Promise<Void> {
    guard let target = URL(string: url), target.scheme != nil else { throw error("Invalid URL") }
    let promise: any Promise<Void> = .pending()
    DispatchQueue.main.async {
      if ["http", "https"].contains(target.scheme?.lowercased() ?? "") {
        let anchor = self.context.anchor()
        guard var presenter = anchor.rootViewController else {
          promise.reject(error: self.error("No browser presentation window"))
          return
        }
        while let next = presenter.presentedViewController { presenter = next }
        presenter.present(SFSafariViewController(url: target), animated: true) { promise.resolve() }
      } else {
        UIApplication.shared.open(target) { opened in
          if opened {
            promise.resolve()
          } else {
            promise.reject(error: self.error("No application can open URL"))
          }
        }
      }
    }
    return promise
  }
  func isReduceMotionEnabled() throws -> Bool { UIAccessibility.isReduceMotionEnabled }
  func addReduceMotionListener(callback: any Callback<(Bool), Void>) throws -> Subscription {
    let token = NotificationCenter.default.addObserver(
      forName: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil, queue: .main
    ) { _ in
      callback.callAndForget(UIAccessibility.isReduceMotionEnabled)
    }
    return Subscription(remove: .native { NotificationCenter.default.removeObserver(token) })
  }
  func addAppStateListener(callback: any Callback<(Bool), Void>) throws -> Subscription {
    let center = NotificationCenter.default
    let active = center.addObserver(
      forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
    ) { _ in callback.callAndForget(true) }
    let inactive = center.addObserver(
      forName: UIApplication.willResignActiveNotification, object: nil, queue: .main
    ) { _ in callback.callAndForget(false) }
    return Subscription(
      remove: .native {
        center.removeObserver(active)
        center.removeObserver(inactive)
      })
  }
  func addOnlineListener(callback: any Callback<(Bool), Void>) throws -> Subscription {
    let monitor = NWPathMonitor()
    monitor.pathUpdateHandler = { path in callback.callAndForget(path.status == .satisfied) }
    monitor.start(queue: DispatchQueue(label: "Pages.NetworkStatus"))
    return Subscription(remove: .native { monitor.cancel() })
  }
}
