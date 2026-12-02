// Same cross-package View composition as HybridPagesTabBar.
import UIKit
import NitroModules
import NitroUIRenderer

final class HybridPagesIconMenu: HybridPagesIconMenuSpec {
  typealias AllowedChildrenType = Never
  let view = IconMenuView(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  var items: [IconMenuItemRecord] { get { view.items } set { view.items = newValue } }
  var symbol: String? { get { view.symbol } set { view.symbol = newValue } }
  var tintColor: Double? { didSet { view.tint = tintColor.flatMap(pagesColor) } }
  var accessibilityLabel: String? { get { view.menuAccessibilityLabel } set { view.menuAccessibilityLabel = newValue } }
  var onSelect: (any Callback<String, Void>)?
  override init() throws {
    try super.init()
    view.onSelect = { [weak self] event in
      guard let id = event["id"] as? String else { return }
      do { try self?.onSelect?.callSync(id) } catch { UIErrorHandler.report(error) }
    }
  }
}
