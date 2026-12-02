import CoreText
import ObjectiveC
import UIKit

private var accessibilityDefaultsKey: UInt8 = 0
private var textStateKey: UInt8 = 0
private final class TextState: NSObject {
  var original: NSAttributedString?
  var applied: NSAttributedString?
}

enum PagesViewTraits {
  static func configureAccessibility(_ view: UIView, _ options: AccessibilityOptions) {
    if objc_getAssociatedObject(view, &accessibilityDefaultsKey) == nil {
      objc_setAssociatedObject(
        view, &accessibilityDefaultsKey, NSNumber(value: view.accessibilityTraits.rawValue),
        .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
    }
    let original =
      (objc_getAssociatedObject(view, &accessibilityDefaultsKey) as? NSNumber)?.uint64Value ?? 0
    var traits = UIAccessibilityTraits(rawValue: original)
    if let role = options.role {
      traits.subtract([.button, .header, .link, .image, .staticText, .adjustable])
      switch role {
      case "button", "imagebutton": traits.insert(.button)
      case "header": traits.insert(.header)
      case "link": traits.insert(.link)
      case "image": traits.insert(.image)
      case "text": traits.insert(.staticText)
      case "adjustable": traits.insert(.adjustable)
      case "progressbar", "alert": traits.insert(.updatesFrequently)
      default: break
      }
    }
    if options.selected == true { traits.insert(.selected) } else { traits.remove(.selected) }
    if options.disabled == true { traits.insert(.notEnabled) } else { traits.remove(.notEnabled) }
    view.accessibilityTraits = traits
    view.accessibilityLabel = options.label
    view.accessibilityHint = options.hint
    view.accessibilityIdentifier = options.identifier
    view.accessibilityElementsHidden = options.hidden ?? false
    if let accessible = options.accessible { view.isAccessibilityElement = accessible }
    var values: [String] = []
    if let text = options.valueText {
      values.append(text)
    } else if let now = options.valueNow {
      if let min = options.valueMin, let max = options.valueMax, max > min {
        let formatter = NumberFormatter()
        formatter.numberStyle = .percent
        values.append(
          formatter.string(from: NSNumber(value: (now - min) / (max - min))) ?? String(now))
      } else {
        values.append(String(now))
      }
    }
    if let expanded = options.expanded {
      values.append(
        expanded
          ? NSLocalizedString("Expanded", comment: "Accessibility state")
          : NSLocalizedString("Collapsed", comment: "Accessibility state"))
    }
    view.accessibilityValue = values.isEmpty ? nil : values.joined(separator: ", ")
    if options.role == "alert", let label = options.label, view.window != nil {
      // Post only when its label changes so ordinary rerenders do not reannounce it.
      let key = "pages.lastAccessibilityAlert"
      let previous = view.layer.value(forKey: key) as? String
      if previous != label {
        view.layer.setValue(label, forKey: key)
        UIAccessibility.post(notification: .announcement, argument: label)
      }
    }
  }

  // RCTAccessibilityManager.mm:259–272 defaults, used by Fabric RCTFontUtils.mm:339.
  static func fontScale() -> Double {
    switch UIApplication.shared.preferredContentSizeCategory {
    case .extraSmall: return 0.823
    case .small: return 0.882
    case .medium: return 0.941
    case .large: return 1
    case .extraLarge: return 1.118
    case .extraExtraLarge: return 1.235
    case .extraExtraExtraLarge: return 1.353
    case .accessibilityMedium: return 1.786
    case .accessibilityLarge: return 2.143
    case .accessibilityExtraLarge: return 2.643
    case .accessibilityExtraExtraLarge: return 3.143
    case .accessibilityExtraExtraExtraLarge: return 3.571
    default: return 1
    }
  }
  static func configureText(_ label: UILabel, baseSize: Double, _ options: TextOptions) {
    let state: TextState
    if let existing = objc_getAssociatedObject(label, &textStateKey) as? TextState {
      state = existing
    } else {
      state = TextState()
      objc_setAssociatedObject(label, &textStateKey, state, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
    }
    if let current = label.attributedText,
      state.applied == nil || !current.isEqual(to: state.applied!)
    {
      state.original = current
    }
    let text = NSMutableAttributedString(
      attributedString: state.original ?? NSAttributedString(string: label.text ?? ""))
    let range = NSRange(location: 0, length: text.length)
    let originalFont =
      text.length > 0 ? text.attribute(.font, at: 0, effectiveRange: nil) as? UIFont : nil
    var font = (originalFont ?? label.font ?? UIFont.systemFont(ofSize: baseSize)).withSize(
      baseSize)
    if options.tabularNumbers == true {
      let descriptor = font.fontDescriptor.addingAttributes([
        .featureSettings: [
          [
            UIFontDescriptor.FeatureKey.type: kNumberSpacingType,
            UIFontDescriptor.FeatureKey.selector: kMonospacedNumbersSelector,
          ]
        ]
      ])
      font = UIFont(descriptor: descriptor, size: baseSize)
    }
    let allowScaling = options.allowFontScaling ?? true
    let cap = options.maxFontSizeMultiplier ?? 0
    let scale = allowScaling ? min(fontScale(), cap >= 1 ? cap : .infinity) : 1
    font = font.withSize(baseSize * scale)
    label.adjustsFontForContentSizeCategory = false  // JS/native metrics listener reapplies from the unscaled source once.
    label.font = font
    text.addAttribute(.font, value: font, range: range)
    if let tracking = options.tracking { text.addAttribute(.kern, value: tracking, range: range) }
    if allowScaling, baseSize > 0 {
      text.enumerateAttribute(.paragraphStyle, in: range) { value, range, _ in
        guard let style = (value as? NSParagraphStyle)?.mutableCopy() as? NSMutableParagraphStyle
        else { return }
        if style.minimumLineHeight > 0 { style.minimumLineHeight *= scale }
        if style.maximumLineHeight > 0 { style.maximumLineHeight *= scale }
        text.addAttribute(.paragraphStyle, value: style, range: range)
      }
    }
    label.adjustsFontSizeToFitWidth = options.minimumScaleFactor != nil
    label.minimumScaleFactor = options.minimumScaleFactor ?? 0
    label.allowsDefaultTighteningForTruncation = options.allowsTightening ?? false
    label.attributedText = text
    state.applied = text.copy() as? NSAttributedString
    label.setNeedsDisplay()
    label.invalidateIntrinsicContentSize()
  }
}
