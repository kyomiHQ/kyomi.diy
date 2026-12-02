// Measurement localized from stock LayoutNode.swift / shared selectable host using public NitroLayout.
// Text uses real UIKit attributed strings, selection, link actions and reserved attachment bounds.
import Foundation
import NitroLayout
import NitroModules
import NitroUIRenderer
import QuartzCore
import SDWebImage
import SDWebImageSVGCoder
import UIKit

private struct ReaderAttachment: Decodable, Equatable {
  let id: String
  let width: Double
  let height: Double
  let descent: Double
  let svg: String
  let naturalWidth: Double
  let naturalHeight: Double
  let scroll: Bool
  let label: String
}
/// The SDK's vector UIImage draw path eagerly rasterizes giant bounds. Decode only visible tiles.
/// * Original compiler SVG stays immutable; changing its root viewport applies the identical transform.
private final class ReaderSVGTileSource {
  let body: String
  let head: String
  let size: CGSize
  let origin: CGPoint
  let scaleX: CGFloat
  let scaleY: CGFloat
  private let cache = NSCache<NSString, UIImage>()
  private let pixelsPerPoint = UIScreen.main.scale
  init(svg: String, size: CGSize) throws {
    guard let end = svg.firstIndex(of: ">") else { throw RuntimeError("Missing compiler SVG root") }
    let root = String(svg[...end])
    let range = NSRange(root.startIndex..., in: root)
    func attribute(_ name: String) -> String? {
      guard let expression = try? NSRegularExpression(pattern: "\\s\(name)=\"([^\"]*)\""),
        let match = expression.firstMatch(in: root, range: range),
        let value = Range(match.range(at: 1), in: root)
      else { return nil }
      return String(root[value])
    }
    let values = (attribute("viewBox") ?? "").split(whereSeparator: { " ,\n\r\t".contains($0) })
      .compactMap { Double($0) }
    guard values.count == 4, values.allSatisfy({ $0.isFinite }), values[2] > 0, values[3] > 0 else {
      throw RuntimeError("Invalid compiler SVG viewBox")
    }
    self.size = size
    body = String(svg[svg.index(after: end)...])
    let remove = try NSRegularExpression(
      pattern: "\\s(?:width|height|viewBox|preserveAspectRatio)=\"[^\"]*\"")
    head = String(
      remove.stringByReplacingMatches(in: root, range: range, withTemplate: "").dropLast())
    let aspect = attribute("preserveAspectRatio") ?? "xMidYMid meet"
    let sx = size.width / values[2]
    let sy = size.height / values[3]
    if aspect.hasPrefix("none") {
      scaleX = sx
      scaleY = sy
      origin = CGPoint(x: -values[0] * sx, y: -values[1] * sy)
    } else {
      let scale = aspect.contains("slice") ? max(sx, sy) : min(sx, sy)
      scaleX = scale
      scaleY = scale
      let x = aspect.contains("xMin") ? 0.0 : aspect.contains("xMax") ? 1.0 : 0.5
      let y = aspect.contains("YMin") ? 0.0 : aspect.contains("YMax") ? 1.0 : 0.5
      origin = CGPoint(
        x: (size.width - values[2] * scale) * x - values[0] * scale,
        y: (size.height - values[3] * scale) * y - values[1] * scale)
    }
    cache.countLimit = 16
    cache.totalCostLimit = 4 * 1024 * 1024
    _ = try image(in: CGRect(x: 0, y: 0, width: min(1, size.width), height: min(1, size.height)))
  }
  func image(in requested: CGRect) throws -> UIImage {
    let tile = requested.intersection(CGRect(origin: .zero, size: size))
    guard !tile.isNull, tile.width > 0, tile.height > 0 else {
      throw RuntimeError("Invalid SVG tile bounds")
    }
    guard tile.width * tile.height * pixelsPerPoint * pixelsPerPoint <= 1024 * 1024 else {
      throw RuntimeError("SVG tile exceeds the bounded decoder budget")
    }
    let key = "\(tile.origin.x),\(tile.origin.y),\(tile.width),\(tile.height)" as NSString
    if let image = cache.object(forKey: key) { return image }
    let x = (tile.minX - origin.x) / scaleX
    let y = (tile.minY - origin.y) / scaleY
    let w = tile.width / scaleX
    let h = tile.height / scaleY
    let svg =
      "\(head) width=\"\(tile.width)\" height=\"\(tile.height)\" viewBox=\"\(x) \(y) \(w) \(h)\" preserveAspectRatio=\"none\">\(body)"
    guard
      let image = SDImageSVGCoder.shared.decodedImage(
        with: Data(svg.utf8),
        options: [.decodeThumbnailPixelSize: tile.size, .decodePreserveAspectRatio: false])
    else { throw RuntimeError("Compiler SVG tile could not be decoded") }
    let cost = image.cgImage.map { $0.bytesPerRow * $0.height } ?? 0
    cache.setObject(image, forKey: key, cost: cost)
    return image
  }
}
private final class ReaderTileLayer: CATiledLayer {
  override class func fadeDuration() -> CFTimeInterval { 0 }
}
private final class ReaderVectorDrawing: UIView {
  let source: ReaderSVGTileSource
  override class var layerClass: AnyClass { ReaderTileLayer.self }
  init(svg: String, size: CGSize) throws {
    source = try ReaderSVGTileSource(svg: svg, size: size)
    super.init(frame: CGRect(origin: .zero, size: size))
    isOpaque = false
    contentScaleFactor = UIScreen.main.scale
    if let tiles = layer as? CATiledLayer {
      tiles.tileSize = CGSize(width: 256, height: 256)
      tiles.levelsOfDetail = 1
      tiles.levelsOfDetailBias = 0
    }
  }
  required init?(coder: NSCoder) { fatalError("Reader vector drawing is programmatic") }
  override func draw(_ rect: CGRect) {
    do {
      let tile = rect.intersection(UIGraphicsGetCurrentContext()?.boundingBoxOfClipPath ?? rect)
        .intersection(bounds)
      try source.image(in: tile).draw(in: tile)
    } catch { DispatchQueue.main.async { UIErrorHandler.report(error) } }
  }
}
private final class ReaderSVGImage {
  let box: ReaderAttachment
  let image: UIImage?
  let scrollView: UIScrollView?
  init(box: ReaderAttachment) throws {
    guard box.naturalWidth.isFinite, box.naturalHeight.isFinite, box.naturalWidth > 0,
      box.naturalHeight > 0
    else { throw RuntimeError("Invalid SVG drawing dimensions") }
    self.box = box
    if box.scroll {
      self.image = nil
      let scroll = UIScrollView()
      scroll.contentInsetAdjustmentBehavior = .never
      scroll.showsHorizontalScrollIndicator = false
      scroll.showsVerticalScrollIndicator = false
      scroll.alwaysBounceHorizontal = true
      scroll.alwaysBounceVertical = false
      scroll.isDirectionalLockEnabled = true
      let drawing = try ReaderVectorDrawing(
        svg: box.svg, size: CGSize(width: box.naturalWidth, height: box.naturalHeight))
      scroll.addSubview(drawing)
      scroll.contentSize = CGSize(width: box.naturalWidth, height: box.naturalHeight)
      scroll.isAccessibilityElement = true
      scroll.accessibilityTraits = .image
      scroll.accessibilityLabel = box.label
      self.scrollView = scroll
    } else {
      // Actual1.7.0 interprets target as points and rasterizes at screen scale0 itself.
      guard
        let image = SDImageSVGCoder.shared.decodedImage(
          with: Data(box.svg.utf8),
          options: [
            .decodeThumbnailPixelSize: CGSize(width: box.naturalWidth, height: box.naturalHeight),
            .decodePreserveAspectRatio: true,
          ])
      else { throw RuntimeError("Compiler SVG could not be decoded") }
      image.accessibilityLabel = box.label
      self.image = image
      self.scrollView = nil
    }
  }
}
private struct ReaderRun: Decodable {
  let text: String
  let source: Int
  let background: Double?
  let decorationColor: Double?
  let underline: Bool?
  let strike: Bool?
  let italic: Bool?
  let nativeFont: String?
  let align: String?
  let action: String?
  let accessibilityLabel: String?
  let attachment: ReaderAttachment?
}
private func readerColor(_ packed: Double) throws -> UIColor {
  guard let rgba = UInt32(exactly: packed) else { throw RuntimeError("Invalid reader text color") }
  return UIColor(
    red: CGFloat((rgba >> 24) & 255) / 255, green: CGFloat((rgba >> 16) & 255) / 255,
    blue: CGFloat((rgba >> 8) & 255) / 255, alpha: CGFloat(rgba & 255) / 255)
}
final class ReaderTextView: UITextView {
  var afterLayout: (() -> Void)?
  var acceptsPoint: ((CGPoint) -> Bool)?
  override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
    super.point(inside: point, with: event) && (acceptsPoint?(point) ?? true)
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    afterLayout?()
  }
}
private final class ReaderTextDelegate: NSObject, UITextViewDelegate, UIGestureRecognizerDelegate {
  weak var owner: HybridReaderRichText?
  @objc func tapped(_ gesture: UITapGestureRecognizer) {
    guard gesture.state == .ended, let owner,
      let id = owner.action(at: gesture.location(in: owner.view))
    else { return }
    owner.emit(id, false)
  }
  @objc func held(_ gesture: UILongPressGestureRecognizer) {
    guard gesture.state == .began, let owner,
      let id = owner.action(at: gesture.location(in: owner.view))
    else { return }
    owner.emit(id, true)
  }
  func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
    guard let owner else { return false }
    return owner.action(at: gestureRecognizer.location(in: owner.view)) != nil
  }
  @available(iOS 17.0, *)
  func textView(
    _ textView: UITextView, primaryActionFor textItem: UITextItem, defaultAction: UIAction
  ) -> UIAction? {
    guard let owner, let id = owner.action(in: textItem.range) else { return nil }
    return UIAction { [weak owner] _ in owner?.emit(id, false) }
  }
  @available(iOS 17.0, *)
  func textView(
    _ textView: UITextView, menuConfigurationFor textItem: UITextItem, defaultMenu: UIMenu
  ) -> UITextItem.MenuConfiguration? {
    // The original reader invokes its share callback on long press, handled by the real gesture.
    // Never offer a system menu for the private action-tag URL.
    nil
  }
}
final class HybridReaderRichText: HybridReaderRichTextSpec {
  typealias AllowedChildrenType = Never
  let view: ReaderTextView
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  var sources: [any HybridLabelSpec] = []
  var runsJson = "[]"
  var selectable = true
  var fontScale = 1.0
  var maximumFontScale = 2.0
  var numberOfLines = 0.0
  var onAction: (any Callback<(String, Bool), Void>)?
  private let proxy = ReaderTextDelegate()
  private let tap: UITapGestureRecognizer
  private let hold: UILongPressGestureRecognizer
  private var actions: [(NSRange, String)] = []
  private var attachments: [(NSRange, ReaderAttachment)] = []
  private var images: [String: ReaderSVGImage] = [:]
  private var scheduled = false
  override init() throws {
    view = ReaderTextView(frame: .zero, textContainer: nil)
    tap = UITapGestureRecognizer(target: proxy, action: #selector(ReaderTextDelegate.tapped(_:)))
    hold = UILongPressGestureRecognizer(
      target: proxy, action: #selector(ReaderTextDelegate.held(_:)))
    try super.init()
    proxy.owner = self
    tap.delegate = proxy
    hold.delegate = proxy
    tap.cancelsTouchesInView = false
    hold.cancelsTouchesInView = true
    hold.minimumPressDuration = 0.5
    view.addGestureRecognizer(tap)
    view.addGestureRecognizer(hold)
    view.delegate = proxy
    view.isEditable = false
    view.isScrollEnabled = false
    view.contentInsetAdjustmentBehavior = .never
    view.textContainerInset = .zero
    view.textContainer.lineFragmentPadding = 0
    view.backgroundColor = .clear
    view.acceptsPoint = { [weak self] point in
      guard let self else { return false }
      return self.selectable || self.action(at: point) != nil
        || self.images.values.contains { $0.scrollView?.frame.contains(point) == true }
    }
    view.afterLayout = { [weak self] in self?.scheduleAttachments() }
    let pointer = Unmanaged.passUnretained(view).toOpaque()
    NLSetMeasureCallback(layoutNode.ref, pointer) { pointer, width, widthMode, height, heightMode in
      guard let pointer else { return NLSize(width: 0, height: 0) }
      let text = Unmanaged<ReaderTextView>.fromOpaque(pointer).takeUnretainedValue()
      let previousInsets = text.textContainerInset
      text.textContainerInset = .zero
      let measured = text.sizeThatFits(
        CGSize(
          width: widthMode == NLMeasureUndefined ? .greatestFiniteMagnitude : CGFloat(width),
          height: heightMode == NLMeasureUndefined ? .greatestFiniteMagnitude : CGFloat(height)))
      text.textContainerInset = previousInsets
      let w =
        widthMode == NLMeasureExactly
        ? width
        : widthMode == NLMeasureAtMost ? min(Float(measured.width), width) : Float(measured.width)
      let h =
        heightMode == NLMeasureExactly
        ? height
        : heightMode == NLMeasureAtMost
          ? min(Float(measured.height), height) : Float(measured.height)
      return NLSize(width: w, height: h)
    }
  }
  func afterUpdate() throws { try refresh() }
  func measureWidth() -> Double {
    let previous = view.textContainerInset
    view.textContainerInset = .zero
    defer { view.textContainerInset = previous }
    return Double(
      ceil(
        view.sizeThatFits(
          CGSize(width: CGFloat.greatestFiniteMagnitude, height: CGFloat.greatestFiniteMagnitude)
        ).width))
  }
  func measureHeight(width: Double) throws -> Double {
    guard width.isFinite, width > 0 else { throw RuntimeError("Invalid reader text measure width") }
    let previous = view.textContainerInset
    view.textContainerInset = .zero
    defer { view.textContainerInset = previous }
    return Double(
      ceil(view.sizeThatFits(CGSize(width: width, height: CGFloat.greatestFiniteMagnitude)).height))
  }
  func refresh() throws {
    guard fontScale.isFinite, fontScale > 0, maximumFontScale.isFinite, maximumFontScale > 0,
      let lines = Int(exactly: numberOfLines), lines >= 0
    else { throw RuntimeError("Invalid reader typography metrics") }
    let runs = try JSONDecoder().decode([ReaderRun].self, from: Data(runsJson.utf8))
    let scale = min(fontScale, maximumFontScale)
    for source in sources { try source.afterUpdate() }
    let content = NSMutableAttributedString(string: "")
    actions = []
    attachments = []
    var nextImages: [String: ReaderSVGImage] = [:]
    var accessibilityActions: [UIAccessibilityCustomAction] = []
    for run in runs {
      guard run.source >= 0, run.source < sources.count,
        let donor = sources[run.source].view as? UILabel
      else { throw RuntimeError("Reader run references a missing font resolver") }
      let source = sources[run.source]
      let range = NSRange(location: content.length, length: (run.text as NSString).length)
      var font = (donor.font ?? UIFont.systemFont(ofSize: source.fontSize)).withSize(
        source.fontSize * scale)
      if let name = run.nativeFont, name != "System" {
        guard let named = UIFont(name: name, size: source.fontSize * scale) else {
          throw RuntimeError("Reader native font is unavailable: \(name)")
        }
        font = named
      }
      if run.italic == true,
        let descriptor = font.fontDescriptor.withSymbolicTraits(
          font.fontDescriptor.symbolicTraits.union(.traitItalic))
      {
        font = UIFont(descriptor: descriptor, size: font.pointSize)
      }
      let paragraph = NSMutableParagraphStyle()
      paragraph.alignment = donor.textAlignment
      switch run.align {
      case "left": paragraph.alignment = .left
      case "right": paragraph.alignment = .right
      case "center": paragraph.alignment = .center
      case "justify": paragraph.alignment = .justified
      default: break
      }
      paragraph.lineBreakMode = lines > 0 ? .byTruncatingTail : .byWordWrapping
      if let lineHeight = source.lineHeight {
        paragraph.minimumLineHeight = lineHeight * scale
        paragraph.maximumLineHeight = lineHeight * scale
      }
      var attributes: [NSAttributedString.Key: Any] = [
        .font: font, .foregroundColor: donor.textColor ?? UIColor.label, .paragraphStyle: paragraph,
      ]
      if let color = run.background { attributes[.backgroundColor] = try readerColor(color) }
      if run.underline == true { attributes[.underlineStyle] = NSUnderlineStyle.single.rawValue }
      if run.strike == true { attributes[.strikethroughStyle] = NSUnderlineStyle.single.rawValue }
      if let color = run.decorationColor {
        attributes[.underlineColor] = try readerColor(color)
        attributes[.strikethroughColor] = try readerColor(color)
      }
      if let id = run.action {
        attributes[.link] = URL(
          string:
            "pages-reader-action://tap/\(id.addingPercentEncoding(withAllowedCharacters:.urlPathAllowed) ?? "")"
        )
        actions.append((range, id))
        if let label = run.accessibilityLabel {
          accessibilityActions.append(
            UIAccessibilityCustomAction(name: label) { [weak self] _ in
              self?.emit(id, false)
              return true
            })
        }
      }
      if let box = run.attachment {
        guard run.text == "\u{FFFC}", box.width.isFinite, box.height.isFinite, box.descent.isFinite,
          box.width > 0, box.height > 0
        else { throw RuntimeError("Invalid inline reader attachment") }
        let decoded: ReaderSVGImage
        if let existing = images[box.id], existing.box == box {
          decoded = existing
        } else {
          decoded = try ReaderSVGImage(box: box)
        }
        nextImages[box.id] = decoded
        let attachment = NSTextAttachment()
        attachment.bounds = CGRect(x: 0, y: -box.descent, width: box.width, height: box.height)
        attachment.accessibilityLabel = box.label
        if !box.scroll {
          attachment.image = decoded.image
        } else if let scroll = decoded.scrollView, scroll.superview !== view {
          let tap = UITapGestureRecognizer(
            target: proxy, action: #selector(ReaderTextDelegate.tapped(_:)))
          tap.delegate = proxy
          tap.cancelsTouchesInView = false
          let hold = UILongPressGestureRecognizer(
            target: proxy, action: #selector(ReaderTextDelegate.held(_:)))
          hold.delegate = proxy
          hold.minimumPressDuration = 0.5
          scroll.addGestureRecognizer(tap)
          scroll.addGestureRecognizer(hold)
          view.addSubview(scroll)
        }
        attributes[.attachment] = attachment
        attachments.append((range, box))
      }
      content.append(NSAttributedString(string: run.text, attributes: attributes))
    }
    for (id, previous) in images where nextImages[id] !== previous {
      previous.scrollView?.removeFromSuperview()
    }
    images = nextImages
    let selection = view.selectedRange
    if view.attributedText != content {
      view.attributedText = content
      let start = min(selection.location, content.length)
      view.selectedRange = NSRange(
        location: start, length: min(selection.length, content.length - start))
    }
    view.isSelectable = selectable
    tap.isEnabled = !selectable
    view.textContainer.maximumNumberOfLines = lines
    view.textContainer.lineBreakMode = lines > 0 ? .byTruncatingTail : .byWordWrapping
    // UIKit's default link tint must not override the stored per-run foreground/underline colour.
    view.linkTextAttributes = [:]
    view.accessibilityCustomActions = accessibilityActions
    NLMarkDirty(layoutNode.ref)
    scheduleAttachments()
  }
  func setFrame(frame: Frame) throws {
    let insets = NLGetInsets(layoutNode.ref)
    view.textContainerInset = UIEdgeInsets(
      top: CGFloat(insets.top), left: CGFloat(insets.left), bottom: CGFloat(insets.bottom),
      right: CGFloat(insets.right))
    view.bounds.size = CGSize(width: frame.width, height: frame.height)
    view.center = CGPoint(x: frame.x + frame.width / 2, y: frame.y + frame.height / 2)
    view.setNeedsLayout()
    scheduleAttachments()
  }
  fileprivate func action(in range: NSRange) -> String? {
    actions.first { NSIntersectionRange($0.0, range).length > 0 }?.1
  }
  fileprivate func action(at point: CGPoint) -> String? {
    let p = CGPoint(
      x: point.x - view.textContainerInset.left, y: point.y - view.textContainerInset.top)
    let manager = view.layoutManager
    let glyph = manager.glyphIndex(for: p, in: view.textContainer)
    guard glyph < manager.numberOfGlyphs,
      manager.boundingRect(
        forGlyphRange: NSRange(location: glyph, length: 1), in: view.textContainer
      ).contains(p)
    else { return nil }
    return action(in: NSRange(location: manager.characterIndexForGlyph(at: glyph), length: 1))
  }
  fileprivate func emit(_ id: String, _ long: Bool) {
    do { try onAction?.callSync((id, long)) } catch { UIErrorHandler.report(error) }
  }
  private func scheduleAttachments() {
    guard !scheduled else { return }
    scheduled = true
    DispatchQueue.main.async { [weak self] in
      guard let self else { return }
      self.scheduled = false
      self.view.layoutManager.ensureLayout(for: self.view.textContainer)
      for (range, box) in self.attachments {
        guard let scroll = self.images[box.id]?.scrollView else { continue }
        let glyph = self.view.layoutManager.glyphRange(
          forCharacterRange: range, actualCharacterRange: nil)
        let rect = self.view.layoutManager.boundingRect(
          forGlyphRange: glyph, in: self.view.textContainer)
        scroll.frame = CGRect(
          x: rect.minX + self.view.textContainerInset.left,
          y: rect.minY + self.view.textContainerInset.top, width: box.width, height: box.height)
      }
    }
  }
}
