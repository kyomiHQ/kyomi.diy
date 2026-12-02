import NitroModules
import NitroUIRenderer
// Observe stock native views without replacing Nitro's UICollectionView/UIScrollView delegates.
// Sources: NitroUIRenderer Components/HybridScrollView.swift and Components/List/NativeListCollectionView.swift.
import UIKit

private func pagesScrollView(_ view: UIView) -> UIScrollView? {
  if let scroll = view as? UIScrollView { return scroll }
  for child in view.subviews { if let scroll = pagesScrollView(child) { return scroll } }
  return nil
}

private final class PagesScrollObservation: NSObject {
  weak var scroll: UIScrollView?
  let callback: any Callback<ScrollMetrics, Void>
  var observations: [NSKeyValueObservation] = []
  var active = true
  var scheduled = false
  init(_ scroll: UIScrollView, callback: any Callback<ScrollMetrics, Void>) {
    self.scroll = scroll
    self.callback = callback
    super.init()
    observations = [
      scroll.observe(\.contentOffset) { [weak self] _, _ in self?.schedule() },
      scroll.observe(\.contentSize) { [weak self] _, _ in self?.schedule() },
      scroll.observe(\.bounds) { [weak self] _, _ in self?.schedule() },
    ]
    scroll.panGestureRecognizer.addTarget(self, action: #selector(panChanged))
    schedule()
  }
  @objc func panChanged() { schedule() }
  func schedule() {
    guard active, !scheduled else { return }
    scheduled = true
    // Emission after the native layout commit avoids transient recycled-cell dimensions.
    DispatchQueue.main.async { [weak self] in
      guard let self, self.active, let scroll = self.scroll else { return }
      self.scheduled = false
      let inset = scroll.adjustedContentInset
      let height = scroll.bounds.height
      let metrics = ScrollMetrics(
        y: scroll.contentOffset.y,
        maxY: max(-inset.top, scroll.contentSize.height - height + inset.bottom),
        viewportHeight: height, contentHeight: scroll.contentSize.height,
        dragging: scroll.isDragging, decelerating: scroll.isDecelerating)
      do { try self.callback.callSync(metrics) } catch { UIErrorHandler.report(error) }
    }
  }
  func remove() {
    active = false
    observations.removeAll()
    scroll?.panGestureRecognizer.removeTarget(self, action: #selector(panChanged))
  }
  deinit { remove() }
}

final class HybridScrollTraits: HybridScrollTraitsSpec {
  // Inside existing HybridScrollTraits. Keep observation delegate-free.
  func getVisibleListItems(view: any HybridViewSpec, minimumItemVisiblePercent: Double) throws
    -> [VisibleListItem]
  {
    guard let list = pagesReaderCollection(in: view.view) else {
      throw RuntimeError("Reader host contains no native recycling list")
    }
    return try pagesReaderVisibleItems(list, minimumItemVisiblePercent: minimumItemVisiblePercent)
      .map {
        VisibleListItem(
          index: Double($0.index), key: $0.key, x: $0.frame.minX, y: $0.frame.minY,
          width: $0.frame.width, height: $0.frame.height)
      }
  }
  func scrollToListIndex(view: any HybridViewSpec, index: Double, alignment: Double, animated: Bool)
    throws
  {
    guard let integer = Int(exactly: index), let list = pagesReaderCollection(in: view.view) else {
      throw RuntimeError("Invalid native recycling list index")
    }
    try pagesReaderScrollToIndex(list, index: integer, alignment: alignment, animated: animated)
  }

  func observeScroll(view: any HybridViewSpec, callback: any Callback<ScrollMetrics, Void>) throws
    -> ListenerSubscription
  {
    guard let scroll = pagesScrollView(view.view) else {
      throw RuntimeError("Scroll host contains no native scroll view")
    }
    let observation = PagesScrollObservation(scroll, callback: callback)
    let remove: any Callback<(), Void> = .native { observation.remove() }
    return ListenerSubscription(remove: remove)
  }
  func scrollTo(view: any HybridViewSpec, y: Double, animated: Bool) throws {
    guard y.isFinite, let scroll = pagesScrollView(view.view) else {
      throw RuntimeError("Invalid native scroll target")
    }
    scroll.setContentOffset(CGPoint(x: scroll.contentOffset.x, y: y), animated: animated)
  }
  func configureScroll(view: any HybridViewSpec, options: ScrollOptions) throws {
    guard let scroll = pagesScrollView(view.view) else {
      throw RuntimeError("Scroll host contains no native scroll view")
    }
    try pagesReaderConfigureCarousel(
      scroll, interval: options.snapToInterval, fast: options.decelerationRate.map { $0 == .fast })
    if let adjustment = options.insetAdjustment {
      switch adjustment {
      case .never: scroll.contentInsetAdjustmentBehavior = .never
      case .always: scroll.contentInsetAdjustmentBehavior = .always
      case .scrollableaxes: scroll.contentInsetAdjustmentBehavior = .scrollableAxes
      default: scroll.contentInsetAdjustmentBehavior = .automatic
      }
    }
    if let minimum = options.minimumZoomScale { scroll.minimumZoomScale = minimum }
    if let maximum = options.maximumZoomScale { scroll.maximumZoomScale = maximum }
    if let keyboard = options.keyboardDismissMode {
      switch keyboard {
      case .interactive: scroll.keyboardDismissMode = .interactive
      case .onDrag: scroll.keyboardDismissMode = .onDrag
      default: scroll.keyboardDismissMode = .none
      }
    }
    if let insets = options.indicatorInsets {
      scroll.scrollIndicatorInsets = UIEdgeInsets(
        top: insets.top ?? 0, left: insets.left ?? 0,
        bottom: insets.bottom ?? 0, right: insets.right ?? 0)
    }
    // RN centerContent adjusts undersized content; no current caller requests zoomable content.
    if options.centerContent == true {
      let horizontal = max(0, (scroll.bounds.width - scroll.contentSize.width) / 2)
      let vertical = max(0, (scroll.bounds.height - scroll.contentSize.height) / 2)
      scroll.contentInset = UIEdgeInsets(
        top: vertical, left: horizontal, bottom: vertical, right: horizontal)
    }
  }
}
