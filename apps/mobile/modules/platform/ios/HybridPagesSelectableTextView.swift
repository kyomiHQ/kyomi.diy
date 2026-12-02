import NitroLayout
import NitroModules
import NitroUIRenderer
// Measurement follows upstream LayoutNode.swift via public NitroLayout C ABI.
// Font/paragraph data comes from the stock Label; no duplicate bundled-font loader.
import UIKit

final class HybridPagesSelectableTextView: HybridPagesSelectableTextViewSpec {
  typealias AllowedChildrenType = Never
  let view = UITextView(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  var source: (any HybridLabelSpec)?
  override init() throws {
    try super.init()
    view.isEditable = false
    view.isSelectable = true
    view.isScrollEnabled = false
    view.backgroundColor = .clear
    view.textContainerInset = .zero
    view.textContainer.lineFragmentPadding = 0
    let pointer = Unmanaged.passUnretained(view).toOpaque()
    NLSetMeasureCallback(layoutNode.ref, pointer) { pointer, width, widthMode, height, heightMode in
      guard let pointer else { return NLSize(width: 0, height: 0) }
      let text = Unmanaged<UITextView>.fromOpaque(pointer).takeUnretainedValue()
      let measured = text.sizeThatFits(
        CGSize(
          width: widthMode == NLMeasureUndefined ? .greatestFiniteMagnitude : CGFloat(width),
          height: heightMode == NLMeasureUndefined ? .greatestFiniteMagnitude : CGFloat(height)))
      let w =
        widthMode == NLMeasureExactly
        ? width
        : widthMode == NLMeasureAtMost ? min(Float(measured.width), width) : Float(measured.width)
      let h =
        heightMode == NLMeasureExactly
        ? height
        : heightMode == NLMeasureAtMost
          ? min(Float(measured.height), height) : Float(measured.height)
      return NLSize(width: w, height: h)
    }
  }
  func afterUpdate() throws {
    try source?.afterUpdate()
    try refresh()
  }
  func refresh() throws {
    guard let label = source?.view as? UILabel else { return }
    let previous = view.selectedRange
    let content = label.attributedText ?? NSAttributedString(string: label.text ?? "")
    if view.attributedText != content {
      view.attributedText = content
      let start = min(previous.location, content.length)
      view.selectedRange = NSRange(
        location: start, length: min(previous.length, content.length - start))
    }
    view.font = label.font
    view.textColor = label.textColor
    view.textAlignment = label.textAlignment
    view.textContainer.maximumNumberOfLines = label.numberOfLines
    view.textContainer.lineBreakMode = label.lineBreakMode
    NLMarkDirty(layoutNode.ref)
  }
  func setFrame(frame: Frame) throws {
    let insets = NLGetInsets(layoutNode.ref)
    view.textContainerInset = UIEdgeInsets(
      top: CGFloat(insets.top), left: CGFloat(insets.left), bottom: CGFloat(insets.bottom),
      right: CGFloat(insets.right))
    view.bounds.size = CGSize(width: frame.width, height: frame.height)
    view.center = CGPoint(x: frame.x + frame.width / 2, y: frame.y + frame.height / 2)
  }
}
