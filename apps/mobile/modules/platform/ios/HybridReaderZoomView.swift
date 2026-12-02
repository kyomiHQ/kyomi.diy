import NitroModules
import NitroUIRenderer
import UIKit

private final class ReaderZoomScrollView: UIScrollView, UIScrollViewDelegate {
  weak var content: UIView?
  override init(frame: CGRect) {
    super.init(frame: frame)
    delegate = self
    minimumZoomScale = 1
    maximumZoomScale = 4
    alwaysBounceVertical = true
    showsVerticalScrollIndicator = false
    showsHorizontalScrollIndicator = false
    contentInsetAdjustmentBehavior = .never
  }
  required init?(coder: NSCoder) { nil }
  func viewForZooming(in scrollView: UIScrollView) -> UIView? { content }
  override func layoutSubviews() {
    super.layoutSubviews()
    guard let content else { return }
    contentSize = CGSize(
      width: content.bounds.width * zoomScale, height: content.bounds.height * zoomScale)
    let inset = UIEdgeInsets(
      top: max(0, (bounds.height - contentSize.height) / 2),
      left: max(0, (bounds.width - contentSize.width) / 2), bottom: 0, right: 0)
    if contentInset != inset { contentInset = inset }
  }
}
final class HybridReaderZoomView: HybridReaderZoomViewSpec {
  typealias AllowedChildrenType = any View
  private let scroll = ReaderZoomScrollView(frame: .zero)
  var view: UIScrollView { scroll }
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  override init() throws { try super.init() }
  func appendChild(child: any HybridViewSpec) throws {
    guard scroll.content == nil else { throw RuntimeError("Reader zoom expects one content view") }
    scroll.content = child.view
    scroll.addSubview(child.view)
    child.parentReference = self
  }
  func insertBefore(child: any HybridViewSpec, beforeChild: any HybridViewSpec) throws {
    if child === beforeChild { return }
    try appendChild(child: child)
  }
  func removeChild(child: any HybridViewSpec) throws {
    scroll.setZoomScale(1, animated: false)
    child.view.removeFromSuperview()
    child.parentReference = nil
    scroll.content = nil
  }
}
