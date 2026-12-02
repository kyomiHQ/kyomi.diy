import NitroModules
import NitroUIRenderer
import ObjectiveC
// UIKit's native navigation items retain their ordinary glass, activation and accessibility behavior.
import UIKit

private var pagesToolbarKey: UInt8 = 0
private final class PagesToolbarItems {
  struct Entry {
    let id: UUID
    let item: UIBarButtonItem
    let right: Bool
  }
  let originalLeft: [UIBarButtonItem]?
  let originalRight: [UIBarButtonItem]?
  let originalHidesBack: Bool
  var entries: [Entry] = []
  init(_ item: UINavigationItem) {
    originalLeft = item.leftBarButtonItems
    originalRight = item.rightBarButtonItems
    originalHidesBack = item.hidesBackButton
  }
  func apply(_ item: UINavigationItem) {
    let left = entries.filter { !$0.right }.map(\.item)
    let right = entries.filter(\.right).map(\.item)
    item.leftBarButtonItems = left.isEmpty ? originalLeft : left
    item.rightBarButtonItems = right.isEmpty ? originalRight : right
    item.hidesBackButton = left.isEmpty ? originalHidesBack : true
  }
}
// Native navigation owns this wrapper's placement. The React portal owns only its
// inner view, so solving the portal cannot overwrite the bar item's native position.
private final class PagesNavigationPortalHost: UIView {
  let content: UIView
  var onSize: ((CGSize) -> Void)?
  private var observation: NSKeyValueObservation?
  private var previousSize: CGSize?
  init(_ content: UIView) {
    self.content = content
    super.init(frame: CGRect(origin: .zero, size: content.bounds.size))
    content.removeFromSuperview()
    addSubview(content)
    observation = content.observe(\.bounds) { [weak self] _, _ in
      self?.invalidateIntrinsicContentSize()
    }
  }
  @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }
  override var intrinsicContentSize: CGSize { content.bounds.size }
  override func layoutSubviews() {
    super.layoutSubviews()
    content.frame = bounds
    if previousSize != bounds.size {
      previousSize = bounds.size
      onSize?(bounds.size)
    }
  }
}
final class HybridNavigationTraits: HybridNavigationTraitsSpec {
  func configureCanvas(controller: any HybridViewControllerSpec, background: Double, scheme: String)
    throws
  {
    guard let rgba = UInt32(exactly: background) else { throw RuntimeError("Invalid canvas color") }
    controller.viewController.view.backgroundColor = UIColor(
      red: Double(rgba >> 24) / 255, green: Double((rgba >> 16) & 255) / 255,
      blue: Double((rgba >> 8) & 255) / 255, alpha: Double(rgba & 255) / 255)
    controller.viewController.overrideUserInterfaceStyle = scheme == "dark" ? .dark : .light
    controller.viewController.setNeedsStatusBarAppearanceUpdate()
  }
  func configureHeader(controller: any HybridViewControllerSpec, options: HeaderChrome) throws {
    let native = controller.viewController
    if options.backButtonMinimal == true {
      native.navigationItem.backButtonDisplayMode = .minimal
      if let stack = native.navigationController?.viewControllers,
        let index = stack.firstIndex(of: native), index > 0
      {
        stack[index - 1].navigationItem.backButtonDisplayMode = .minimal
      }
    }
    if let large = options.largeTitle {
      native.navigationController?.navigationBar.prefersLargeTitles = large
      native.navigationItem.largeTitleDisplayMode = large ? .always : .never
    }
    if options.shadowHidden == true {
      let standard =
        native.navigationItem.standardAppearance?.copy() as? UINavigationBarAppearance
        ?? UINavigationBarAppearance()
      standard.shadowColor = .clear
      let scroll =
        native.navigationItem.scrollEdgeAppearance?.copy() as? UINavigationBarAppearance ?? standard
      scroll.shadowColor = .clear
      native.navigationItem.standardAppearance = standard
      native.navigationItem.scrollEdgeAppearance = scroll
      native.navigationItem.compactAppearance = standard
      native.navigationItem.compactScrollEdgeAppearance = scroll
    }
  }
  func attachToolbar(
    controller: any HybridViewControllerSpec, view: any HybridViewSpec, placement: String,
    hideSharedBackground: Bool
  ) throws -> ListenerSubscription {
    let navigation = controller.viewController.navigationItem
    let store: PagesToolbarItems
    if let existing = objc_getAssociatedObject(navigation, &pagesToolbarKey) as? PagesToolbarItems {
      store = existing
    } else {
      store = PagesToolbarItems(navigation)
      objc_setAssociatedObject(
        navigation, &pagesToolbarKey, store, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
    }
    let host = PagesNavigationPortalHost(view.view)
    let item = UIBarButtonItem(customView: host)
    if #available(iOS 26.0, *) { item.hidesSharedBackground = hideSharedBackground }
    let id = UUID()
    store.entries.append(.init(id: id, item: item, right: placement == "right"))
    store.apply(navigation)
    return ListenerSubscription(
      remove: .native { [weak navigation] in
        store.entries.removeAll { $0.id == id }
        if let navigation { store.apply(navigation) }
        host.removeFromSuperview()
      })
  }
  func attachHeaderBackground(
    controller: any HybridViewControllerSpec, view: any HybridViewSpec, topInset: Double,
    bleed: Double, onSizeChanged: any Callback<PortalSize, Void>
  ) throws -> ListenerSubscription {
    let item = controller.viewController.navigationItem
    let oldStandard = item.standardAppearance
    let oldScroll = item.scrollEdgeAppearance
    let appearance = UINavigationBarAppearance()
    appearance.configureWithTransparentBackground()
    appearance.shadowColor = .clear
    item.standardAppearance = appearance
    item.scrollEdgeAppearance = appearance
    let host = PagesNavigationPortalHost(view.view)
    host.onSize = { size in
      do { try onSizeChanged.callSync(PortalSize(width: size.width, height: size.height)) } catch {
        UIErrorHandler.report(error)
      }
    }
    var active = true
    var constraints: [NSLayoutConstraint] = []
    DispatchQueue.main.async {
      guard active, let bar = controller.viewController.navigationController?.navigationBar else {
        return
      }
      let native = host
      native.removeFromSuperview()
      native.isUserInteractionEnabled = false
      native.translatesAutoresizingMaskIntoConstraints = false
      bar.insertSubview(native, at: 0)
      constraints = [
        native.leadingAnchor.constraint(equalTo: bar.leadingAnchor),
        native.trailingAnchor.constraint(equalTo: bar.trailingAnchor),
        native.topAnchor.constraint(equalTo: bar.topAnchor, constant: -topInset),
        native.heightAnchor.constraint(equalTo: bar.heightAnchor, constant: topInset + bleed),
      ]
      NSLayoutConstraint.activate(constraints)
    }
    return ListenerSubscription(
      remove: .native {
        active = false
        NSLayoutConstraint.deactivate(constraints)
        host.onSize = nil
        host.removeFromSuperview()
        item.standardAppearance = oldStandard
        item.scrollEdgeAppearance = oldScroll
      })
  }
}
