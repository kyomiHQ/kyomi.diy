import CoreText
import NitroModules
import NitroUIRenderer
// Native binding: https://nitro-ui.com/docs/native-modules.
// Reuses UIKit providers used by the prior Expo modules, retaining cancellation and native menus.
import UIKit
import UniformTypeIdentifiers

func pagesPresentingController() throws -> UIViewController {
  let windows = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(
    \.windows)
  guard var controller = (windows.first(where: \.isKeyWindow) ?? windows.first)?.rootViewController
  else {
    throw RuntimeError("No active Pages window")
  }
  while true {
    if let presented = controller.presentedViewController, !presented.isBeingDismissed {
      controller = presented
    } else if let navigation = controller as? UINavigationController,
      let visible = navigation.visibleViewController
    {
      controller = visible
    } else if let tab = controller as? UITabBarController, let selected = tab.selectedViewController
    {
      controller = selected
    } else {
      return controller
    }
  }
}
private final class PagesPickerDelegate: NSObject, UIDocumentPickerDelegate,
  UIAdaptivePresentationControllerDelegate
{
  let promise: any Promise<PickedDocument?>
  var release: (() -> Void)?
  private var finished = false
  init(_ promise: any Promise<PickedDocument?>) { self.promise = promise }
  func finish(_ value: PickedDocument?) {
    guard !finished else { return }
    finished = true
    promise.resolve(result: value)
    release?()
  }
  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finish(nil) }
  func presentationControllerDidDismiss(_ controller: UIPresentationController) { finish(nil) }
  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL])
  {
    guard let url = urls.first else {
      finish(nil)
      return
    }
    let access = url.startAccessingSecurityScopedResource()
    defer { if access { url.stopAccessingSecurityScopedResource() } }
    do {
      let resources = try url.resourceValues(forKeys: [.fileSizeKey, .nameKey])
      let maximum = 10 * 1024 * 1024
      guard let size = resources.fileSize, size <= maximum else {
        throw RuntimeError("Choose an OPML file smaller than 10 MB.")
      }
      let handle = try FileHandle(forReadingFrom: url)
      defer { try? handle.close() }
      let data = try handle.read(upToCount: maximum + 1) ?? Data()
      guard data.count <= maximum else {
        throw RuntimeError("Choose an OPML file smaller than 10 MB.")
      }
      guard let text = String(data: data, encoding: .utf8) else {
        throw RuntimeError("The selected file is not UTF-8 text.")
      }
      finish(
        PickedDocument(
          name: resources.name ?? url.lastPathComponent,
          content: text.hasPrefix("\u{feff}") ? String(text.dropFirst()) : text,
          size: Double(data.count)))
    } catch {
      guard !finished else { return }
      finished = true
      promise.reject(error: error)
      release?()
    }
  }
}

private final class PagesMenuButton: UIButton {
  override func contextMenuInteraction(
    _ interaction: UIContextMenuInteraction, willEndFor configuration: UIContextMenuConfiguration,
    animator: (any UIContextMenuInteractionAnimating)?
  ) {
    super.contextMenuInteraction(interaction, willEndFor: configuration, animator: animator)
    if let animator {
      animator.addCompletion { [weak self] in self?.removeFromSuperview() }
    } else {
      removeFromSuperview()
    }
  }
}

final class HybridPagesServices: HybridPagesServicesSpec {
  private var pickers: [UUID: PagesPickerDelegate] = [:]
  func alert(title: String, message: String) throws {
    let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
    alert.addAction(UIAlertAction(title: "OK", style: .default))
    try pagesPresentingController().present(alert, animated: true)
  }
  func confirm(title: String, message: String, destructiveLabel: String) throws -> any Promise<Bool>
  {
    let promise: any Promise<Bool> = .pending()
    let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
    alert.addAction(
      UIAlertAction(title: "Cancel", style: .cancel) { _ in promise.resolve(result: false) })
    alert.addAction(
      UIAlertAction(title: destructiveLabel, style: .destructive) { _ in
        promise.resolve(result: true)
      })
    try pagesPresentingController().present(alert, animated: true)
    return promise
  }
  func choose(title: String, message: String, actions: [NativeAction]) throws -> any Promise<
    String?
  > {
    let promise: any Promise<String?> = .pending()
    let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
    for item in actions {
      let action = UIAlertAction(
        title: item.title,
        style: item.id == "cancel" ? .cancel : item.destructive == true ? .destructive : .default
      ) { _ in promise.resolve(result: item.id == "cancel" ? nil : item.id) }
      action.isEnabled = item.disabled != true
      alert.addAction(action)
    }
    if !actions.contains(where: { $0.id == "cancel" }) {
      alert.addAction(
        UIAlertAction(title: "Cancel", style: .cancel) { _ in promise.resolve(result: nil) })
    }
    try pagesPresentingController().present(alert, animated: true)
    return promise
  }
  func showMenu(
    view: any HybridViewSpec, actions: [NativeAction], onSelect: any Callback<String, Void>
  ) throws -> ListenerSubscription {
    let anchor = view.view
    guard let window = anchor.window else { throw RuntimeError("Menu anchor is not mounted") }
    let button = PagesMenuButton(type: .custom)
    button.frame = anchor.convert(anchor.bounds, to: window)
    func children(_ parent: String?, _ ancestors: Set<String> = []) -> [UIMenuElement] {
      actions.filter { $0.parentId == parent }.map { item in
        if actions.contains(where: { $0.parentId == item.id }) && !ancestors.contains(item.id) {
          return UIMenu(
            title: item.title, image: item.icon.flatMap(UIImage.init(systemName:)),
            children: children(item.id, ancestors.union([item.id])))
        }
        var attributes: UIMenuElement.Attributes = []
        if item.destructive == true { attributes.insert(.destructive) }
        if item.disabled == true { attributes.insert(.disabled) }
        return UIAction(
          title: item.title, image: item.icon.flatMap(UIImage.init(systemName:)),
          attributes: attributes, state: item.checked == true ? .on : .off
        ) { _ in
          do { try onSelect.callSync(item.id) } catch { UIErrorHandler.report(error) }
        }
      }
    }
    button.menu = UIMenu(children: children(nil))
    button.showsMenuAsPrimaryAction = true
    window.addSubview(button)
    button.performPrimaryAction()
    // Keep the menu anchor alive until the screen replaces/unmounts the menu subscription.
    let remove: any Callback<(), Void> = .native { button.removeFromSuperview() }
    return ListenerSubscription(remove: remove)
  }
  func share(content: SharedContent) throws -> any Promise<Void> {
    let promise: any Promise<Void> = .pending()
    var items: [Any] = []
    if let message = content.message { items.append(message) }
    if let raw = content.url, let url = URL(string: raw) { items.append(url) }
    let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
    sheet.setValue(content.title, forKey: "subject")
    sheet.completionWithItemsHandler = { _, _, _, error in
      if let error { promise.reject(error: error) } else { promise.resolve() }
    }
    let presenter = try pagesPresentingController()
    if let popover = sheet.popoverPresentationController {
      popover.sourceView = presenter.view
      popover.sourceRect = CGRect(
        x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1)
    }
    presenter.present(sheet, animated: true)
    return promise
  }
  func pickDocument() throws -> any Promise<PickedDocument?> {
    let promise: any Promise<PickedDocument?> = .pending()
    let delegate = PagesPickerDelegate(promise)
    let id = UUID()
    pickers[id] = delegate
    delegate.release = { [weak self] in self?.pickers.removeValue(forKey: id) }
    let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.item], asCopy: true)
    picker.allowsMultipleSelection = false
    picker.delegate = delegate
    picker.presentationController?.delegate = delegate
    try pagesPresentingController().present(picker, animated: true)
    return promise
  }
  func haptic(kind: HapticKind) throws {
    switch kind {
    case .light: UIImpactFeedbackGenerator(style: .light).impactOccurred()
    case .selection: UISelectionFeedbackGenerator().selectionChanged()
    case .success, .warning, .error:
      UINotificationFeedbackGenerator().notificationOccurred(
        kind == .success ? .success : kind == .warning ? .warning : .error)
    case .toggleOn, .toggleOff: UISelectionFeedbackGenerator().selectionChanged()
    }
  }
  func copyText(text: String) throws { UIPasteboard.general.string = text }
  func registerFonts(labels: [any HybridLabelSpec]) throws {
    for label in labels {
      guard let native = label.view as? UILabel, let font = native.font else {
        throw RuntimeError("Font resolver must be a native label")
      }
      let graphic = CTFontCopyGraphicsFont(font as CTFont, nil)
      var error: Unmanaged<CFError>?
      if !CTFontManagerRegisterGraphicsFont(graphic, &error),
        let failure = error?.takeRetainedValue(),
        CFErrorGetCode(failure) != CTFontManagerError.alreadyRegistered.rawValue
      {
        throw failure
      }
    }
  }
}
