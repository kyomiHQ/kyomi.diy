import NitroLayout
import NitroModules
import NitroUIRenderer
// https://nitro-ui.com/docs/native-modules
// https://developer.apple.com/documentation/uikit/uitextinputtraits
// https://developer.apple.com/documentation/uikit/uicontrol/addaction(_:for:)
import UIKit

final class HybridInputTraits: HybridInputTraitsSpec {
  func bind(
    input: any HybridTextInputSpec, options: InputOptions,
    fontProbe: any HybridLabelSpec, onSubmit: (any Callback<(), Void>)?
  ) throws -> ListenerSubscription {
    guard let field = input.view as? UITextField else {
      throw NSError(
        domain: "Pages.Input", code: 1,
        userInfo: [NSLocalizedDescriptionKey: "Auth input must be single-line"])
    }
    guard options.kind == "email" || options.kind == "otp" || options.kind == "search" else {
      throw NSError(domain: "Pages.Input", code: 2)
    }
    guard let label = fontProbe.view as? UILabel, let baseFont = label.font,
      options.fontSize.isFinite, options.fontSize > 0,
      let color = UInt32(exactly: options.color)
    else {
      throw NSError(domain: "Pages.Input", code: 3)
    }
    let originalTextAttributes = field.defaultTextAttributes
    field.adjustsFontForContentSizeCategory = options.allowFontScaling
    field.font =
      options.allowFontScaling ? UIFontMetrics.default.scaledFont(for: baseFont) : baseFont
    func uiColor(_ rgba: UInt32) -> UIColor {
      UIColor(
        red: CGFloat((rgba >> 24) & 255) / 255, green: CGFloat((rgba >> 16) & 255) / 255,
        blue: CGFloat((rgba >> 8) & 255) / 255, alpha: CGFloat(rgba & 255) / 255)
    }
    field.textColor = uiColor(color)
    if let lineHeight = options.lineHeight {
      guard lineHeight.isFinite, lineHeight > 0 else {
        throw NSError(domain: "Pages.Input", code: 5)
      }
      // RCTAttributedTextUtils.mm:229–232 applies scalar-multiplied fixed paragraph lineheight.
      let paragraph = NSMutableParagraphStyle()
      paragraph.minimumLineHeight =
        lineHeight * (options.allowFontScaling ? PagesViewTraits.fontScale() : 1)
      paragraph.maximumLineHeight = paragraph.minimumLineHeight
      var attributes = field.defaultTextAttributes
      attributes[.paragraphStyle] = paragraph
      field.defaultTextAttributes = attributes
      if let current = field.attributedText {
        let selection = field.selectedTextRange
        let styled = NSMutableAttributedString(attributedString: current)
        styled.addAttribute(
          .paragraphStyle, value: paragraph, range: NSRange(location: 0, length: styled.length))
        field.attributedText = styled
        if let selection { field.selectedTextRange = selection }
      }
      field.setNeedsLayout()
      NLMarkDirty(input.layoutNode.ref)
    }
    if let accent = options.cursorColor ?? options.selectionColor {
      guard let packed = UInt32(exactly: accent) else {
        throw NSError(domain: "Pages.Input", code: 3)
      }
      field.tintColor = uiColor(packed)
    }
    let placeholder = field.placeholder
    if let value = options.placeholderColor {
      guard let packed = UInt32(exactly: value) else {
        throw NSError(domain: "Pages.Input", code: 3)
      }
      field.attributedPlaceholder = NSAttributedString(
        string: placeholder ?? "", attributes: [.foregroundColor: uiColor(packed)])
    } else {
      field.attributedPlaceholder = nil
      field.placeholder = placeholder
    }
    switch options.clearButtonMode ?? (options.kind == "search" ? "while-editing" : "never") {
    case "never": field.clearButtonMode = .never
    case "while-editing": field.clearButtonMode = .whileEditing
    case "unless-editing": field.clearButtonMode = .unlessEditing
    case "always": field.clearButtonMode = .always
    default: throw NSError(domain: "Pages.Input", code: 4)
    }
    // Keep its delegate/editingChanged action: they own IME composition and caret state.
    field.keyboardType =
      options.kind == "email" ? .emailAddress : (options.kind == "otp" ? .numberPad : .default)
    field.textContentType =
      options.kind == "email" ? .emailAddress : (options.kind == "otp" ? .oneTimeCode : nil)
    field.autocapitalizationType = .none
    field.autocorrectionType = .no
    field.spellCheckingType = .no
    field.returnKeyType = options.kind == "search" ? .search : .done
    field.accessibilityLabel = options.accessibilityLabel
    field.accessibilityHint = options.accessibilityHint
    field.isEnabled = options.enabled
    if field.isFirstResponder { field.reloadInputViews() }
    let id = UIAction.Identifier(UUID().uuidString)
    let action = UIAction(identifier: id) { _ in
      do { try onSubmit?.callSync(()) } catch { UIErrorHandler.report(error) }
    }
    field.addAction(action, for: .editingDidEndOnExit)
    let remove: any Callback<(), Void> = .native { [weak field] in
      field?.removeAction(identifiedBy: id, for: .editingDidEndOnExit)
      field?.defaultTextAttributes = originalTextAttributes
    }
    return ListenerSubscription(remove: remove)
  }
}
