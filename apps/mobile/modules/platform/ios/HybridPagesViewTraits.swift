import NitroLayout
import NitroModules
import NitroUIRenderer
import UIKit

final class HybridPagesViewTraits: HybridPagesViewTraitsSpec {
  private var metricsVersion: Double = 0
  private var observers: [UUID: any Callback<(), Void>] = [:]
  private var token: NSObjectProtocol?
  override init() throws {
    try super.init()
    token = NotificationCenter.default.addObserver(
      forName: UIContentSizeCategory.didChangeNotification, object: nil, queue: .main
    ) { [weak self] _ in
      guard let self else { return }
      self.metricsVersion += 1
      for listener in Array(self.observers.values) {
        do { try listener.callSync() } catch { UIErrorHandler.report(error) }
      }
    }
  }
  deinit { if let token { NotificationCenter.default.removeObserver(token) } }
  func getDisplayScale() throws -> Double { Double(UIScreen.main.scale) }
  func getFontScale() throws -> Double { PagesViewTraits.fontScale() }
  func getTextMetricsVersion() throws -> Double { metricsVersion }
  func addTextMetricsListener(callback: any Callback<(), Void>) throws -> ListenerSubscription {
    let id = UUID()
    observers[id] = callback
    return ListenerSubscription(
      remove: .native { [weak self] in self?.observers.removeValue(forKey: id) })
  }
  func configureAccessibility(view: any HybridViewSpec, options: AccessibilityOptions) throws {
    PagesViewTraits.configureAccessibility(view.view, options)
  }
  func configureText(label: any HybridLabelSpec, options: TextOptions) throws {
    guard let native = label.view as? UILabel else {
      throw RuntimeError("Text traits require a UIKit label")
    }
    PagesViewTraits.configureText(native, baseSize: label.fontSize, options)
    NLMarkDirty(label.layoutNode.ref)
  }
}
