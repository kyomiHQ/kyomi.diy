import NitroModules
import NitroUIRenderer
import UIKit

final class HybridPagesSpinnerView: HybridPagesSpinnerViewSpec {
  typealias AllowedChildrenType = Never
  let view = PagesSpinnerControl(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  var color: Double = 0x8e8e_93ff {
    didSet {
      let rgba = UInt32(clamping: Int64(color))
      view.color = UIColor(
        red: CGFloat((rgba >> 24) & 255) / 255,
        green: CGFloat((rgba >> 16) & 255) / 255,
        blue: CGFloat((rgba >> 8) & 255) / 255,
        alpha: CGFloat(rgba & 255) / 255)
    }
  }
  var size: Double = 20 { didSet { view.size = max(size, 0) } }
  override init() throws { try super.init() }
}
