import Combine
// Literal SwiftUI argument port from existing auth/{init/screen.ios,email/screen.ios,email/components/steps.ios}.tsx.
// System buttonStyle/controlSize/font fallbacks match inspected @expo/ui57 native modifier source.
import SwiftUI
import UIKit

struct AuthStateData {
  var kind = "email", emailStep = true, emailInvalid = false, otpInvalid = false, submitting = false
  var otpValue = "", errorPresented = false, errorMessage: String? = nil, reduceMotion = false,
    googleReady = false
  var background = Color.white, foreground = Color.black, input = Color.black.opacity(0.1),
    matcha = Color.green, validationError = Color.red
  var regularFont = "Inter-Regular", mediumFont = "Inter-Medium", semiboldFont = "Inter-SemiBold",
    boldFont = "Inter-Bold"
  var heroSize = 30.0, titleSize = 24.0, bodyLargeSize = 17.0, bodySize = 16.0, inputSize = 17.0,
    otpSize = 22.0, buttonSize = 17.0
}
final class AuthNativeModel: ObservableObject {
  @Published var state = AuthStateData()
  @Published var email = ""
  @Published var otp = ""
  @Published var logo: UIImage?
  @Published var google: UIImage?
  @Published var apple: UIImage?
  @Published var lock: UIImage?
  @Published var focusVersion = 0
  var focusTarget: AuthFocus = .email
  var action: ((String) -> Void)?
  var emailChange: ((String) -> Void)?
  var otpChange: ((String) -> Void)?
  func requestFocus(_ target: AuthFocus) {
    focusTarget = target
    focusVersion += 1
  }
}
enum AuthFocus: Hashable { case email, otp }
private struct AuthControlSize: ViewModifier {
  @ViewBuilder func body(content: Content) -> some View {
    if #available(iOS 17, *) {
      content.controlSize(.extraLarge)
    } else {
      content.controlSize(.large)
    }
  }
}
private struct AuthCircleBorder: ViewModifier {
  @ViewBuilder func body(content: Content) -> some View {
    if #available(iOS 17, *) {
      content.buttonBorderShape(.circle)
    } else {
      content.buttonBorderShape(.automatic)
    }
  }
}
private struct AuthGlassStyle: ViewModifier {
  let prominent: Bool
  @ViewBuilder func body(content: Content) -> some View {
    if #available(iOS 26, *) {
      if prominent { content.buttonStyle(.glassProminent) } else { content.buttonStyle(.glass) }
    } else {
      content.buttonStyle(.automatic)
    }
  }
}
private struct AuthStepVisibility: ViewModifier {
  let active: Bool
  func body(content: Content) -> some View {
    content.frame(maxWidth: .infinity).frame(height: active ? nil : 0, alignment: .topLeading)
      .opacity(active ? 1 : 0).disabled(!active).accessibilityHidden(!active)
  }
}
struct AuthNativeContent: View {
  @ObservedObject var model: AuthNativeModel
  @FocusState private var focus: AuthFocus?
  private var s: AuthStateData { model.state }
  private var labelFont: Font { Font.custom(s.semiboldFont, size: s.buttonSize).weight(.semibold) }
  var body: some View {
    Group { if s.kind == "init" { initial } else { emailSheet } }
      .onChange(of: model.focusVersion) { _ in focus = model.focusTarget }
  }
  private func icon(_ image: UIImage?, size: CGFloat, template: Bool = false) -> some View {
    Group {
      if let image {
        Image(uiImage: image).renderingMode(template ? .template : .original).resizable()
          .scaledToFit()
      }
    }
    .frame(width: size, height: size).accessibilityHidden(true)
  }
  private var initial: some View {
    VStack(spacing: 0) {
      Spacer()
      icon(model.logo, size: 48, template: true).foregroundStyle(s.matcha)
      Text("Find your interests.\nAll your feeds, one spot.")
        .padding(.top, 24).multilineTextAlignment(.center).lineLimit(2).allowsTightening(true)
        .minimumScaleFactor(0.85)
        .font(.custom(s.semiboldFont, size: s.heroSize).weight(.semibold)).foregroundStyle(
          s.foreground)
      Spacer().frame(maxHeight: 48)
      VStack(spacing: 12) {
        Button {
          model.action?("email")
        } label: {
          Text("Continue with email").frame(maxWidth: .infinity, alignment: .center).font(labelFont)
            .foregroundStyle(s.background)
        }
        .modifier(AuthGlassStyle(prominent: true)).buttonBorderShape(.capsule).tint(s.matcha)
        .padding(.vertical, 2).modifier(AuthControlSize()).frame(maxWidth: .infinity)
        initialProvider("Continue with Google", action: "google", image: model.google, size: 20)
          .disabled(!s.googleReady)
        initialProvider("Continue with Apple", action: "apple", image: model.apple, size: 24)
      }
    }.frame(maxWidth: .infinity, maxHeight: .infinity).padding(.horizontal, 24).padding(
      .vertical, 40
    ).background(s.background)
  }
  private func initialProvider(_ label: String, action: String, image: UIImage?, size: CGFloat)
    -> some View
  {
    Button {
      model.action?(action)
    } label: {
      ZStack(alignment: .leading) {
        icon(image, size: size, template: action == "apple").foregroundStyle(s.foreground).frame(
          maxWidth: .infinity, alignment: .leading
        ).padding(.leading, 20)
        Text(label).frame(maxWidth: .infinity, alignment: .center).font(labelFont)
      }.frame(maxWidth: .infinity)
    }.modifier(AuthGlassStyle(prominent: false)).buttonBorderShape(.capsule).padding(.vertical, 2)
      .modifier(AuthControlSize()).frame(maxWidth: .infinity)
  }
  private var emailSheet: some View {
    ZStack(alignment: .topTrailing) {
      VStack {
        ScrollView {
          VStack(alignment: .leading, spacing: 0) {
            ZStack {
              if s.emailStep {
                Image(systemName: "envelope").font(
                  .custom(s.semiboldFont, size: s.titleSize).weight(.semibold)
                ).foregroundStyle(s.foreground)
              } else {
                icon(model.lock, size: s.titleSize, template: true).foregroundStyle(s.foreground)
              }
            }.frame(width: 64, height: 64).background(s.input).clipShape(Circle())
            VStack(spacing: 0) {
              ZStack(alignment: .topLeading) {
                emailStep
                otpStep
              }.frame(maxWidth: .infinity)
              if !s.emailStep {
                Button {
                  model.action?("different-email")
                } label: {
                  ZStack {
                    Text("Use a different email").frame(maxWidth: .infinity, alignment: .center)
                      .font(labelFont).foregroundStyle(s.foreground)
                  }
                  .frame(maxWidth: .infinity).padding(.vertical, 12)
                }.buttonStyle(.plain).padding(.top, 12).frame(maxWidth: .infinity)
              }
            }.frame(maxWidth: .infinity).animation(
              .easeOut(duration: s.reduceMotion ? 0.16 : 0.24), value: s.emailStep)
          }.frame(maxWidth: .infinity).padding(.top, 36)
        }.frame(maxWidth: .infinity, maxHeight: .infinity).scrollDismissesKeyboard(.automatic)
          .padding(.bottom, 12)
        Button {
          model.action?("submit")
        } label: {
          ZStack {
            if s.submitting {
              ProgressView().tint(s.background).controlSize(.regular).frame(width: 20, height: 20)
            } else {
              Text(s.emailStep || s.otpValue.count == 6 ? "Continue" : "Resend email").frame(
                maxWidth: .infinity, alignment: .center
              ).font(labelFont).foregroundStyle(s.background)
            }
          }.frame(maxWidth: .infinity).frame(height: 22)
        }.modifier(AuthGlassStyle(prominent: true)).buttonBorderShape(.capsule).tint(s.matcha)
          .padding(.top, 18).padding(.bottom, 8).modifier(AuthControlSize()).frame(
            maxWidth: .infinity)
      }.frame(maxWidth: .infinity, maxHeight: .infinity)
      Button("Close", systemImage: "xmark") { model.action?("dismiss") }
        .buttonStyle(.bordered).modifier(AuthCircleBorder()).controlSize(.regular).labelStyle(
          .iconOnly
        )
        .accessibilityLabel("Close").foregroundStyle(s.foreground).font(
          .system(size: 17, weight: .semibold))
    }.frame(maxWidth: .infinity).padding(.top, 20).padding(.horizontal, 20)
  }
  private func header(_ title: String, _ subtitle: String, size: Double) -> some View {
    VStack(alignment: .leading, spacing: 0) {
      Text(title).padding(.top, 20).font(.custom(s.boldFont, size: s.titleSize).weight(.bold))
        .foregroundStyle(s.foreground)
      Text(subtitle).padding(.top, 6).font(.custom(s.mediumFont, size: size).weight(.medium))
        .foregroundStyle(s.foreground)
    }
  }
  private var emailStep: some View {
    VStack(alignment: .leading, spacing: 0) {
      VStack(alignment: .leading, spacing: 0) {
        header("Continue with Email", "Sign in or sign up to get started", size: s.bodyLargeSize)
        TextField(
          "you@example.com",
          text: Binding(
            get: { model.email },
            set: { value in
              guard value != model.email else { return }
              model.email = value
              model.emailChange?(value)
            })
        ).focused($focus, equals: .email).textFieldStyle(.plain).keyboardType(.emailAddress)
          .onSubmit { model.action?("submit") }.submitLabel(.done)
          .textContentType(.emailAddress).textInputAutocapitalization(.never)
          .autocorrectionDisabled()
          .font(.custom(s.regularFont, size: s.inputSize)).foregroundStyle(s.foreground)
          .padding(.horizontal, 20).frame(height: 52).background(s.input).clipShape(Capsule())
          .accessibilityLabel("Email address").accessibilityHint(
            s.emailInvalid
              ? s.errorMessage ?? "Check your email address and try again."
              : "Enter your email address."
          ).padding(.top, 24)
      }.modifier(AuthStepVisibility(active: s.emailStep))
      errorAlert(email: true)
    }.frame(maxWidth: .infinity)
  }
  private var otpStep: some View {
    VStack(alignment: .leading, spacing: 0) {
      VStack(alignment: .leading, spacing: 0) {
        header("Enter your Passcode", "Check your inbox for a one-time passcode", size: s.bodySize)
        ZStack {
          ZStack {
            TextField(
              "",
              text: Binding(
                get: { model.otp },
                set: { value in
                  // Existing Expo TextField maxLength=6 precedes the existing JS digits-only sanitizer.
                  let limited = String(value.prefix(6))
                  guard limited != model.otp else { return }
                  model.otp = limited
                  model.otpChange?(limited)
                })
            ).focused($focus, equals: .otp).textFieldStyle(.plain).keyboardType(.numberPad).onSubmit
            { model.action?("submit") }.submitLabel(.done)
              .textContentType(.oneTimeCode).textInputAutocapitalization(.never)
              .autocorrectionDisabled()
              .font(.custom(s.semiboldFont, size: s.otpSize))
              .accessibilityLabel(
                s.otpInvalid ? "Invalid 6-digit verification code" : "6-digit verification code"
              )
              .accessibilityHint(
                s.otpInvalid
                  ? s.errorMessage ?? "Enter the 6-digit code and try again."
                  : "Enter the verification code we sent."
              )
              .padding(.horizontal, 20).frame(width: 240, height: 52).opacity(0.02)
          }.frame(width: 1, height: 52).clipped()
          HStack(spacing: 10) {
            ForEach(0..<6, id: \.self) { slot in
              ZStack {
                Text(
                  Array(s.otpValue).indices.contains(slot) ? String(Array(s.otpValue)[slot]) : ""
                ).font(.custom(s.semiboldFont, size: s.otpSize).weight(.semibold)).foregroundStyle(
                  s.foreground)
              }
              .frame(maxWidth: .infinity).frame(height: 52).background(s.input).clipShape(
                RoundedRectangle(cornerRadius: 14)
              )
              .overlay(
                RoundedRectangle(cornerRadius: 14).strokeBorder(
                  s.otpInvalid ? s.validationError : s.otpValue.count == slot ? s.matcha : .clear,
                  lineWidth: 2))
            }
          }.frame(maxWidth: .infinity).onTapGesture { focus = .otp }
        }.frame(maxWidth: .infinity).padding(.top, 24)
      }.modifier(AuthStepVisibility(active: !s.emailStep))
      errorAlert(email: false)
    }.frame(maxWidth: .infinity)
  }
  private func errorAlert(email: Bool) -> some View {
    Text("").frame(width: 0, height: 0).alert(
      email ? "Invalid email" : "Invalid code",
      isPresented: Binding(
        get: { s.errorPresented && (email ? s.emailInvalid : s.otpInvalid) },
        set: { presented in if !presented { model.action?("alert-dismissed") } }
      )
    ) {
      Button("OK") { model.action?("alert-dismissed") }
    } message: {
      Text(
        s.errorMessage
          ?? (email
            ? "Check your email address and try again." : "Enter the 6-digit code and try again."))
    }
  }
}
