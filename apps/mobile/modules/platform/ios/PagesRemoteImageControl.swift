import SDWebImage
// Native SDAnimatedImageView preserves original Expo Image's SVG/GIF/WebP/AVIF/caching backend.
// Installed ExpoImage/ios/ImageView.swift and ImageLoader.swift identify thumbnail/context behavior.
import UIKit

final class PagesRemoteImageControl: UIView {
  private let image = SDAnimatedImageView(frame: .zero)
  private let preview = UIImageView(frame: .zero)
  var source: String? { didSet { if source != oldValue { key = nil } } }
  var sourceAspectRatio: Double? { didSet { if sourceAspectRatio != oldValue { key = nil } } }
  var fit = "cover" {
    didSet {
      if fit != oldValue { key = nil }
      let mode: UIView.ContentMode = fit == "contain" ? .scaleAspectFit : .scaleAspectFill
      image.contentMode = mode
      preview.contentMode = mode
    }
  }
  var placeholder: UIImage? { didSet { preview.image = placeholder } }
  var transitionMs: Double = 0
  var original = false { didSet { if original != oldValue { key = nil } } }
  var recyclingKey: String? {
    didSet {
      if recyclingKey != oldValue {
        key = nil
        generation += 1
        image.sd_cancelCurrentImageLoad()
        image.image = nil
        preview.alpha = 1
        image.alpha = 0
      }
    }
  }
  var ignoresInvertColors = false {
    didSet { accessibilityIgnoresInvertColors = ignoresInvertColors }
  }
  var onLoad: (() -> Void)?
  var onError: (() -> Void)?
  private var key: String?
  private var generation = 0
  override init(frame: CGRect) {
    super.init(frame: frame)
    PagesImageCodecs.register()
    image.contentMode = .scaleAspectFill
    preview.contentMode = .scaleAspectFill
    addSubview(preview)
    addSubview(image)
    image.isAccessibilityElement = false
    preview.isAccessibilityElement = false
    image.clipsToBounds = true
    preview.clipsToBounds = true
  }
  required init?(coder: NSCoder) { nil }
  deinit { image.sd_cancelCurrentImageLoad() }
  override func layoutSubviews() {
    super.layoutSubviews()
    image.frame = bounds
    preview.frame = bounds
    loadIfNeeded()
  }
  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window != nil {
      loadIfNeeded()
    } else {
      generation += 1
      key = nil
      image.sd_cancelCurrentImageLoad()
      image.stopAnimating()
    }
  }
  func loadIfNeeded() {
    guard let source, !source.isEmpty, let url = URL(string: source) else {
      generation += 1
      key = nil
      image.sd_cancelCurrentImageLoad()
      image.image = nil
      image.alpha = 0
      preview.alpha = 1
      return
    }
    guard window != nil, bounds.width > 0, bounds.height > 0 else { return }
    let next =
      "\(source)|\(original)|\(fit)|\(sourceAspectRatio ?? 0)|\(Int(ceil(bounds.width)))x\(Int(ceil(bounds.height)))"
    if next == key { return }
    key = next
    generation += 1
    let token = generation
    image.sd_cancelCurrentImageLoad()
    image.layer.removeAllAnimations()
    preview.layer.removeAllAnimations()
    image.alpha = 0
    preview.alpha = 1
    preview.image = placeholder
    var context: [SDWebImageContextOption: Any] = [
      .imagePreserveAspectRatio: true, .animatedImageClass: SDAnimatedImage.self,
      .queryCacheType: SDImageCacheType.disk.rawValue,
      .storeCacheType: SDImageCacheType.disk.rawValue,
    ]
    if !original {
      let scale = window?.screen.scale ?? UIScreen.main.scale
      var target = bounds.size
      if fit == "cover", let ratio = sourceAspectRatio, ratio.isFinite, ratio > 0 {
        if target.width / target.height > ratio {
          target.height = target.width / ratio
        } else {
          target.width = target.height * ratio
        }
      }
      context[.imageThumbnailPixelSize] = CGSize(
        width: target.width * scale, height: target.height * scale)
    }
    image.sd_setImage(
      with: url, placeholderImage: nil, options: [], context: context, progress: nil
    ) { [weak self] result, error, _, _ in
      guard let self, self.generation == token else { return }
      guard result != nil else {
        self.onError?()
        return
      }
      let duration = max(0, self.transitionMs) / 1000
      if duration == 0 {
        self.image.alpha = 1
        self.preview.alpha = 0
      } else {
        UIView.animate(
          withDuration: duration, delay: 0,
          options: [.beginFromCurrentState, .allowUserInteraction],
          animations: {
            self.image.alpha = 1
            self.preview.alpha = 0
          })
      }
      self.image.startAnimating()
      self.onLoad?()
    }
  }
}
