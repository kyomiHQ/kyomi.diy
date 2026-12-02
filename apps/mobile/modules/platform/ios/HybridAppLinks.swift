// URL-only delegate ingress; this never completes/consumes ASWebAuthenticationSession.
import Foundation
import NitroModules

public enum PagesAppLinks {
  private static let lock = NSLock()
  private static var initial: String?
  private static var pending: [String] = []
  private static var listeners: [UUID: any Callback<String, Void>] = [:]
  public static func captureInitial(_ url: String) {
    lock.lock()
    defer { lock.unlock() }
    if initial == nil { initial = url } else { pending.append(url) }
  }
  public static func receive(_ url: String) {
    lock.lock()
    let current = Array(listeners.values)
    if current.isEmpty { pending.append(url) }
    lock.unlock()
    current.forEach { $0.callAndForget(url) }
  }
  static func takeInitial() -> String? {
    lock.lock()
    defer { lock.unlock() }
    let url = initial
    initial = nil
    return url
  }
  static func subscribe(_ callback: any Callback<String, Void>) -> ListenerSubscription {
    let id = UUID()
    lock.lock()
    listeners[id] = callback
    let queued = pending
    pending = []
    lock.unlock()
    queued.forEach { callback.callAndForget($0) }
    return ListenerSubscription(
      remove: .native {
        lock.lock()
        listeners.removeValue(forKey: id)
        lock.unlock()
      })
  }
}
final class HybridAppLinks: HybridAppLinksSpec {
  func getInitialURL() -> String? { PagesAppLinks.takeInitial() }
  func addURLListener(callback: any Callback<String, Void>) -> ListenerSubscription {
    PagesAppLinks.subscribe(callback)
  }
}
