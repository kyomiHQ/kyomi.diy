import NitroModules
import NitroUIRenderer
import UIKit

final class HybridPagesBlurView: HybridPagesBlurViewSpec {
  typealias AllowedChildrenType = Never
  let view = PagesBlurControl(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  // UIKit captures its real backdrop; an explicit Android recording target is not required on iOS.
  var target: (any HybridViewSpec)?
  var intensity: Double = 50 { didSet { view.intensity = intensity } }
  var tint: String = "light" { didSet { view.tint = tint } }
  var reduction: Double = 4
  // Android28–30 only; UIKit uses the original header surface without this Android shadow.
  var legacyHeaderShadow = false
  var progressive = false { didSet { view.progressive = progressive } }
  var direction = "top" { didSet { view.direction = direction } }
  override init() throws { try super.init() }
}
final class HybridPagesBlurTarget: HybridPagesBlurTargetSpec {
  typealias AllowedChildrenType = any View
  let view = UIView(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  override init() throws { try super.init() }
}
