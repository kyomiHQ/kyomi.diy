import NitroModules
import NitroUIRenderer
import UIKit

final class HybridPagesRemoteImageView: HybridPagesRemoteImageViewSpec {
  typealias AllowedChildrenType = Never
  let view = PagesRemoteImageControl(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  var source: String? { didSet { view.source = source } }
  var fit: RemoteImageFit = .cover { didSet { view.fit = fit.stringValue } }
  var sourceAspectRatio: Double? { didSet { view.sourceAspectRatio = sourceAspectRatio } }
  var placeholder: (any HybridImageSpec)? { didSet { view.placeholder = placeholder?.uiImage } }
  var transitionMs: Double = 0 { didSet { view.transitionMs = transitionMs } }
  var original = false { didSet { view.original = original } }
  var recyclingKey: String? { didSet { view.recyclingKey = recyclingKey } }
  var ignoresInvertColors = false { didSet { view.ignoresInvertColors = ignoresInvertColors } }
  var onLoad: (any Callback<(), Void>)?
  var onError: (any Callback<(), Void>)?
  override init() throws {
    try super.init()
    view.onLoad = { [weak self] in
      do { try self?.onLoad?.callSync() } catch { UIErrorHandler.report(error) }
    }
    view.onError = { [weak self] in
      do { try self?.onError?.callSync() } catch { UIErrorHandler.report(error) }
    }
  }
  func afterUpdate() throws { view.loadIfNeeded() }
}
