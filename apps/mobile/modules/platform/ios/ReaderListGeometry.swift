import ObjectiveC
// Public UIKit operations only. Source identities are Nitro ListDataSource listItemId(type,key).
// Nitro source inspected: Components/List/NativeListCollectionView.swift and ListHost.ts (0.2.1).
import UIKit

struct PagesVisibleListGeometry {
  var index: Int
  var key: String?
  var frame: CGRect
}
func pagesReaderCollection(in view: UIView) -> UICollectionView? {
  if let list = view as? UICollectionView { return list }
  for child in view.subviews { if let list = pagesReaderCollection(in: child) { return list } }
  return nil
}
func pagesReaderVisibleItems(_ list: UICollectionView, minimumItemVisiblePercent: Double) throws
  -> [PagesVisibleListGeometry]
{
  guard minimumItemVisiblePercent.isFinite, (0...100).contains(minimumItemVisiblePercent) else {
    throw NSError(
      domain: "PagesReaderList", code: 1,
      userInfo: [NSLocalizedDescriptionKey: "Visibility percentage must be between 0 and 100"])
  }
  let horizontal =
    (list.collectionViewLayout as? UICollectionViewFlowLayout)?.scrollDirection == .horizontal
  let source = list.dataSource as? UICollectionViewDiffableDataSource<Int, String>
  return list.indexPathsForVisibleItems.sorted { $0.item < $1.item }.compactMap { path in
    guard let attributes = list.layoutAttributesForItem(at: path), path.section == 0 else {
      return nil
    }
    let frame = attributes.frame
    let intersection = frame.intersection(list.bounds)
    let extent = horizontal ? frame.width : frame.height
    let visible = intersection.isNull ? 0 : horizontal ? intersection.width : intersection.height
    guard extent > 0, visible > 0, visible / extent * 100 >= minimumItemVisiblePercent else {
      return nil
    }
    return PagesVisibleListGeometry(
      index: path.item, key: source?.itemIdentifier(for: path),
      frame: frame.offsetBy(dx: -list.bounds.minX, dy: -list.bounds.minY))
  }
}

private var readerIndexRequestKey: UInt8 = 0
private final class PagesReaderIndexRequest {
  weak var list: UICollectionView?
  let index: Int
  let alignment: CGFloat
  let animated: Bool
  var cancelled = false
  var estimatedJump = false
  let deadline = ProcessInfo.processInfo.systemUptime + 1.5
  init(_ list: UICollectionView, index: Int, alignment: CGFloat, animated: Bool) {
    self.list = list
    self.index = index
    self.alignment = alignment
    self.animated = animated
  }
  func apply() {
    guard !cancelled, let list else { return }
    guard ProcessInfo.processInfo.systemUptime <= deadline else {
      objc_setAssociatedObject(
        list, &readerIndexRequestKey, nil, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
      return
    }
    guard list.window != nil else {
      retry()
      return
    }
    list.layoutIfNeeded()
    guard list.numberOfSections > 0, index < list.numberOfItems(inSection: 0),
      let attributes = list.layoutAttributesForItem(at: IndexPath(item: index, section: 0))
    else {
      retry()
      return
    }
    let horizontal =
      (list.collectionViewLayout as? UICollectionViewFlowLayout)?.scrollDirection == .horizontal
    let insets = list.adjustedContentInset
    let frame = attributes.frame
    let viewport =
      horizontal
      ? list.bounds.width - insets.left - insets.right
      : list.bounds.height - insets.top - insets.bottom
    let itemExtent = horizontal ? frame.width : frame.height
    let start = horizontal ? frame.minX - insets.left : frame.minY - insets.top
    let minimum = horizontal ? -insets.left : -insets.top
    let maximum = max(
      minimum,
      horizontal
        ? list.contentSize.width - list.bounds.width + insets.right
        : list.contentSize.height - list.bounds.height + insets.bottom)
    let offset = min(maximum, max(minimum, start - (viewport - itemExtent) * alignment))
    let measured = list.cellForItem(at: IndexPath(item: index, section: 0)) != nil
    let point =
      horizontal
      ? CGPoint(x: offset, y: list.contentOffset.y) : CGPoint(x: list.contentOffset.x, y: offset)
    // Existing RN onScrollToIndexFailed jumped near without animation and retried after50ms.
    list.setContentOffset(point, animated: measured && !estimatedJump && animated)
    if measured {
      objc_setAssociatedObject(
        list, &readerIndexRequestKey, nil, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
    } else {
      estimatedJump = true
      retry()
    }
  }
  private func retry() {
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { [weak self] in self?.apply() }
  }
}
func pagesReaderScrollToIndex(
  _ list: UICollectionView, index: Int, alignment: Double, animated: Bool
) throws {
  guard index >= 0, alignment.isFinite, (0...1).contains(alignment) else {
    throw NSError(
      domain: "PagesReaderList", code: 2,
      userInfo: [NSLocalizedDescriptionKey: "Invalid native reader index/alignment"])
  }
  (objc_getAssociatedObject(list, &readerIndexRequestKey) as? PagesReaderIndexRequest)?.cancelled =
    true
  let request = PagesReaderIndexRequest(
    list, index: index, alignment: alignment, animated: animated)
  objc_setAssociatedObject(
    list, &readerIndexRequestKey, request, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
  request.apply()
}
