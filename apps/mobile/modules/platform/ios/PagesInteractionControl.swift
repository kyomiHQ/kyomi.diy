import UIKit

/// UIKit owns touch cancellation, nested-control routing and the actual expanded hit region.
/// This is an app-specific host; no RN renderer or responder API is emulated.
final class PagesInteractionControl: UIControl {
  // RN0.86 Fabric RCTViewComponentView's lazy descendant-label fallback; keep explicit labels.
  // Resolve at accessibility query time so recycled/dynamic child text never leaves a stale label.
  override var accessibilityLabel: String? {
    get {
      if let label = super.accessibilityLabel { return label }
      guard isAccessibilityElement, !accessibilityElementsHidden else { return nil }
      return descendantAccessibilityLabel(in: self)
    }
    set { super.accessibilityLabel = newValue }
  }
  private func descendantAccessibilityLabel(in view: UIView) -> String? {
    let labels = view.subviews.compactMap { child -> String? in
      guard !child.accessibilityElementsHidden, !child.isHidden, child.alpha > 0 else { return nil }
      // An explicit empty label suppresses this subtree, just as a supplied nonempty label groups it.
      if let label = child.accessibilityLabel { return label.isEmpty ? nil : label }
      // Nitro's stock UILabel has no RCTParagraph getter that returns attributedText.string.
      if let label = child as? UILabel { return label.attributedText?.string ?? label.text }
      if let text = child as? UITextView {
        return text.isEditable ? nil : (text.attributedText?.string ?? text.text)
      }
      return descendantAccessibilityLabel(in: child)
    }
    let spoken = labels.filter { !$0.isEmpty }
    return spoken.isEmpty ? nil : spoken.joined(separator: ", ")
  }
  var hitInsets = UIEdgeInsets.zero
  var pointerMode = "auto" {
    didSet { if pointerMode == "none" || pointerMode == "box-none" { finishPress() } }
  }
  var pressedOpacity: CGFloat = 1 { didSet { applyPressOpacity() } }
  var dragEnabled = false { didSet { pan.isEnabled = dragEnabled } }
  var dragMinDistance: CGFloat = 10
  var onDrag: ((String, CGPoint) -> Void)?
  private lazy var pan: UIPanGestureRecognizer = {
    let recognizer = UIPanGestureRecognizer(target: self, action: #selector(handleDrag(_:)))
    recognizer.isEnabled = false
    addGestureRecognizer(recognizer)
    return recognizer
  }()
  private var dragBegan = false
  @objc private func handleDrag(_ recognizer: UIPanGestureRecognizer) {
    let point = recognizer.location(in: self)
    let translation = recognizer.translation(in: self)
    if !dragBegan && (recognizer.state == .began || recognizer.state == .changed)
      && hypot(translation.x, translation.y) >= dragMinDistance
    {
      dragBegan = true
      finishPress()
      onDrag?("began", point)
    }
    if dragBegan {
      if recognizer.state == .changed { onDrag?("changed", point) }
      if recognizer.state == .ended {
        onDrag?("ended", point)
        dragBegan = false
      }
      if recognizer.state == .cancelled || recognizer.state == .failed {
        onDrag?("cancelled", point)
        dragBegan = false
      }
    }
  }
  var onPress: (() -> Void)?
  var onPressIn: (() -> Void)?
  var onPressOut: (() -> Void)?
  private var pressInside = false
  private var restingAlpha: CGFloat = 1
  private var applyingPressOpacity = false

  override var alpha: CGFloat {
    get { super.alpha }
    set {
      if applyingPressOpacity {
        super.alpha = newValue
        return
      }
      restingAlpha = newValue
      super.alpha = pressInside ? newValue * pressedOpacity : newValue
    }
  }
  override var isEnabled: Bool {
    didSet { if !isEnabled { finishPress() } }
  }
  private func applyPressOpacity() {
    applyingPressOpacity = true
    super.alpha = pressInside ? restingAlpha * pressedOpacity : restingAlpha
    applyingPressOpacity = false
  }
  private func updatePress(_ inside: Bool) {
    guard inside != pressInside else { return }
    pressInside = inside
    applyPressOpacity()
    if inside { onPressIn?() } else { onPressOut?() }
  }
  private func finishPress() { updatePress(false) }

  override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
    bounds.inset(
      by: UIEdgeInsets(
        top: -hitInsets.top, left: -hitInsets.left,
        bottom: -hitInsets.bottom, right: -hitInsets.right)
    ).contains(point)
  }
  override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    guard pointerMode != "none", !isHidden, alpha > 0.01, isUserInteractionEnabled else {
      return nil
    }
    let hit = super.hitTest(point, with: event)
    if pointerMode == "box-only" { return hit == nil ? nil : self }
    if pointerMode == "box-none" { return hit === self ? nil : hit }
    // Plain text/decorative native children cannot begin UIControl tracking for their parent.
    // Preserve independently interactive descendants and recognizers; own every other hit.
    var descendant = hit
    while let child = descendant, child !== self {
      let passThroughControl = (child as? PagesInteractionControl)?.pointerMode == "box-none"
      if (child is UIControl && !passThroughControl) || child is UIScrollView
        || child.gestureRecognizers?.contains(where: { $0.isEnabled }) == true
      {
        return hit
      }
      descendant = child.superview
    }
    return hit == nil ? nil : self
  }
  override func beginTracking(_ touch: UITouch, with event: UIEvent?) -> Bool {
    guard isEnabled, pointerMode == "auto" || pointerMode == "box-only" else { return false }
    updatePress(true)
    return true
  }
  override func continueTracking(_ touch: UITouch, with event: UIEvent?) -> Bool {
    updatePress(point(inside: touch.location(in: self), with: event))
    return true
  }
  override func endTracking(_ touch: UITouch?, with event: UIEvent?) {
    let shouldPress =
      isEnabled && touch.map { point(inside: $0.location(in: self), with: event) } == true
    finishPress()
    if shouldPress { onPress?() }
  }
  override func cancelTracking(with event: UIEvent?) { finishPress() }
  override func accessibilityActivate() -> Bool {
    guard isEnabled, onPress != nil else { return false }
    onPress?()
    return true
  }
  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil { finishPress() }
  }
}
