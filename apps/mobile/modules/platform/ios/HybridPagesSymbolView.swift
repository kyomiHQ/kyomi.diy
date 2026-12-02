import NitroModules
import NitroUIRenderer
import UIKit

final class HybridPagesSymbolView: HybridPagesSymbolViewSpec {
  typealias AllowedChildrenType = Never
  let view = PagesSymbolControl(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  var name: String = "" { didSet { view.symbolName = name } }
  var weight: String = "regular" { didSet { view.symbolWeight = weight } }
  var color: Double? {
    didSet {
      view.symbolColor = color.map { value in
        let rgba = UInt32(clamping: Int64(value))
        return UIColor(
          red: CGFloat((rgba >> 24) & 255) / 255, green: CGFloat((rgba >> 16) & 255) / 255,
          blue: CGFloat((rgba >> 8) & 255) / 255, alpha: CGFloat(rgba & 255) / 255)
      }
    }
  }
  override init() throws { try super.init() }
}
