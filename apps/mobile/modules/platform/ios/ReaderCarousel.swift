import ObjectiveC
// Preserve original RCTScrollView snapToInterval=start behavior, with actual UIKit fast deceleration.
// Source audited locally: react-native0.86.3/React/Views/ScrollView/RCTScrollView.m lines817-855.
// Nitro stock List has no snap API; this proxy forwards every original collection delegate method.
import UIKit

private var readerCarouselKey: UInt8 = 0
final class PagesReaderCarouselDelegate: NSObject, UICollectionViewDelegateFlowLayout {
  weak var original: (any UIScrollViewDelegate)?
  var interval: CGFloat
  init(original: (any UIScrollViewDelegate)?, interval: CGFloat) {
    self.original = original
    self.interval = interval
    super.init()
  }
  override func conforms(to protocolValue: Protocol) -> Bool {
    super.conforms(to: protocolValue) || original?.conforms(to: protocolValue) == true
  }
  override func responds(to selector: Selector!) -> Bool {
    super.responds(to: selector) || original?.responds(to: selector) == true
  }
  override func forwardingTarget(for selector: Selector!) -> Any? {
    if original?.responds(to: selector) == true { return original }
    return super.forwardingTarget(for: selector)
  }
  func scrollViewWillEndDragging(
    _ scrollView: UIScrollView, withVelocity velocity: CGPoint,
    targetContentOffset: UnsafeMutablePointer<CGPoint>
  ) {
    original?.scrollViewWillEndDragging?(
      scrollView, withVelocity: velocity, targetContentOffset: targetContentOffset)
    let horizontal =
      (scrollView as? UICollectionView).flatMap {
        $0.collectionViewLayout as? UICollectionViewFlowLayout
      }?.scrollDirection == .horizontal
    let target = horizontal ? targetContentOffset.pointee.x : targetContentOffset.pointee.y
    let speed = horizontal ? velocity.x : velocity.y
    let fraction = target / interval
    let index = speed > 0 ? ceil(fraction) : speed < 0 ? floor(fraction) : round(fraction)
    // UIKit clamps to the native scrollable extent, just as it does for the old RN delegate.
    if horizontal {
      targetContentOffset.pointee.x = index * interval
    } else {
      targetContentOffset.pointee.y = index * interval
    }
  }
}
func pagesReaderConfigureCarousel(_ scroll: UIScrollView, interval: Double?, fast: Bool?) throws {
  if let fast { scroll.decelerationRate = fast ? .fast : .normal }
  guard let interval else { return }
  guard interval.isFinite, interval >= 0 else {
    throw NSError(
      domain: "PagesReaderList", code: 3,
      userInfo: [NSLocalizedDescriptionKey: "Snap interval must be finite and nonnegative"])
  }
  let existing =
    objc_getAssociatedObject(scroll, &readerCarouselKey) as? PagesReaderCarouselDelegate
  if interval == 0 {
    if let existing, scroll.delegate === existing { scroll.delegate = existing.original }
    objc_setAssociatedObject(scroll, &readerCarouselKey, nil, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
    return
  }
  if let existing, scroll.delegate === existing {
    existing.interval = interval
    return
  }
  let proxy = PagesReaderCarouselDelegate(original: scroll.delegate, interval: interval)
  objc_setAssociatedObject(scroll, &readerCarouselKey, proxy, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
  scroll.delegate = proxy
}
