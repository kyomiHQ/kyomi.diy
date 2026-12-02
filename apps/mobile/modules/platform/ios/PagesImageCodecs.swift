import SDWebImage
import SDWebImageAVIFCoder
import SDWebImageSVGCoder
import SDWebImageWebPCoder
// Reuses exact ExpoImage57.0.5 codec backends; no Expo or RN host/bridge.
import UIKit

// SVGCoder1.7.0 uses UIGraphics contextscale0 and treats the thumbnail option aspoints.
// Its source ignores decodeScaleFactor. Adjust only this coder, retaining truepixelbounds forrastercodecs.
private final class PagesSVGCoder: NSObject, SDImageCoder {
  func canDecode(from data: Data?) -> Bool { SDImageSVGCoder.shared.canDecode(from: data) }
  func decodedImage(with data: Data?, options: [SDImageCoderOption: Any]? = nil) -> UIImage? {
    var options = options ?? [:]
    if let size = options[.decodeThumbnailPixelSize] as? NSValue {
      let pixels = size.cgSizeValue
      let scale = UIScreen.main.scale
      options[.decodeThumbnailPixelSize] = NSValue(
        cgSize: CGSize(width: pixels.width / scale, height: pixels.height / scale))
    }
    return SDImageSVGCoder.shared.decodedImage(with: data, options: options)
  }
  func canEncode(to format: SDImageFormat) -> Bool { SDImageSVGCoder.shared.canEncode(to: format) }
  func encodedData(
    with image: UIImage?, format: SDImageFormat, options: [SDImageCoderOption: Any]? = nil
  ) -> Data? { SDImageSVGCoder.shared.encodedData(with: image, format: format, options: options) }
}
enum PagesImageCodecs {
  private static let svg = PagesSVGCoder()
  private static let once: Void = {
    SDImageCodersManager.shared.addCoder(ReaderWebPCoder.shared)
    SDImageCodersManager.shared.addCoder(ReaderPSDCoder.shared)
    SDImageCodersManager.shared.addCoder(SDImageAVIFCoder.shared)
    SDImageCodersManager.shared.addCoder(svg)
    SDImageCodersManager.shared.addCoder(SDImageHEICCoder.shared)
  }()
  static func register() { _ = once }
}
