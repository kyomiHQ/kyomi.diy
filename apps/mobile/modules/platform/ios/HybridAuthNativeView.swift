import NitroModules
import NitroUIRenderer
import SwiftUI
import UIKit

private func authColor(_ value: Double) -> SwiftUI.Color {
  guard let rgba = UInt32(exactly: value) else { return .clear }
  return SwiftUI.Color(
    .sRGB, red: Double((rgba >> 24) & 255) / 255, green: Double((rgba >> 16) & 255) / 255,
    blue: Double((rgba >> 8) & 255) / 255, opacity: Double(rgba & 255) / 255)
}
final class HybridAuthNativeView: HybridAuthNativeViewSpec {
  typealias AllowedChildrenType = Never
  let view = AuthHostingView(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  var regularFontProbe: (any HybridLabelSpec)? {
    didSet {
      MainActor.assumeIsolated {
        if let font = (regularFontProbe?.view as? UILabel)?.font {
          view.model.state.regularFont = font.fontName
        }
      }
    }
  }
  var mediumFontProbe: (any HybridLabelSpec)? {
    didSet {
      MainActor.assumeIsolated {
        if let font = (mediumFontProbe?.view as? UILabel)?.font {
          view.model.state.mediumFont = font.fontName
        }
      }
    }
  }
  var semiboldFontProbe: (any HybridLabelSpec)? {
    didSet {
      MainActor.assumeIsolated {
        if let font = (semiboldFontProbe?.view as? UILabel)?.font {
          view.model.state.semiboldFont = font.fontName
        }
      }
    }
  }
  var state: AuthViewState? { didSet { MainActor.assumeIsolated { applyState() } } }
  var logo: (any HybridImageSpec)? {
    didSet { MainActor.assumeIsolated { view.model.logo = logo?.uiImage } }
  }
  var google: (any HybridImageSpec)? {
    didSet { MainActor.assumeIsolated { view.model.google = google?.uiImage } }
  }
  var apple: (any HybridImageSpec)? {
    didSet { MainActor.assumeIsolated { view.model.apple = apple?.uiImage } }
  }
  var lock: (any HybridImageSpec)? {
    didSet { MainActor.assumeIsolated { view.model.lock = lock?.uiImage } }
  }
  var onAction: (any Callback<String, Void>)?
  var onEmailChange: (any Callback<String, Void>)?
  var onOTPChange: (any Callback<String, Void>)?
  override init() throws {
    try super.init()
    view.model.action = { [weak self] action in self?.onAction?.callAndForget(action) }
    view.model.emailChange = { [weak self] value in self?.onEmailChange?.callAndForget(value) }
    view.model.otpChange = { [weak self] value in self?.onOTPChange?.callAndForget(value) }
  }
  func focusEmail() { MainActor.assumeIsolated { view.model.requestFocus(.email) } }
  func focusOTP() { MainActor.assumeIsolated { view.model.requestFocus(.otp) } }
  func setEmail(value: String) {
    MainActor.assumeIsolated { if view.model.email != value { view.model.email = value } }
  }
  func setOTP(value: String) {
    MainActor.assumeIsolated { if view.model.otp != value { view.model.otp = value } }
  }
  private func applyState() {
    guard let v = state else { return }
    var s = AuthStateData()
    s.kind = v.kind
    s.emailStep = v.emailStep
    s.emailInvalid = v.emailInvalid
    s.otpInvalid = v.otpInvalid
    s.submitting = v.submitting
    s.otpValue = v.otpValue
    s.errorPresented = v.errorPresented
    s.errorMessage = v.errorMessage
    s.reduceMotion = v.reduceMotion
    s.googleReady = v.googleReady
    s.background = authColor(v.background)
    s.foreground = authColor(v.foreground)
    s.input = authColor(v.input)
    s.matcha = authColor(v.matcha)
    s.validationError = authColor(v.validationError)
    s.regularFont = v.regularFont
    s.mediumFont = v.mediumFont
    s.semiboldFont = v.semiboldFont
    s.boldFont = v.boldFont
    s.heroSize = v.heroSize
    s.titleSize = v.titleSize
    s.bodyLargeSize = v.bodyLargeSize
    s.bodySize = v.bodySize
    s.inputSize = v.inputSize
    s.otpSize = v.otpSize
    s.buttonSize = v.buttonSize
    view.model.state = s
  }
}
