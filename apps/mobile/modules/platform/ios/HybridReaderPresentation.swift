import NitroModules
import NitroUIRenderer
import UIKit

private final class ReaderModalSession: NSObject, UIAdaptivePresentationControllerDelegate {
  let controller: UIViewController
  var onDismiss: (() -> Void)?
  var active = true
  var presented = false
  init(_ controller: UIViewController) { self.controller = controller }
  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    guard active else { return }
    active = false
    onDismiss?()
    onDismiss = nil
  }
  func close() {
    guard active else { return }
    active = false
    onDismiss = nil
    if presented { controller.dismiss(animated: true) }
  }
  func didPresent() {
    presented = true
    if !active { controller.dismiss(animated: true) }
  }
}
final class HybridReaderPresentation: HybridReaderPresentationSpec {
  func present(
    presenter: any HybridViewControllerSpec, controller: any HybridViewControllerSpec, mode: String,
    onDismiss: any Callback<(), Void>
  ) throws -> ListenerSubscription {
    guard mode == "image" || mode == "footnote" else {
      throw RuntimeError("Unknown reader presentation")
    }
    let modal = controller.viewController
    modal.modalPresentationStyle = mode == "image" ? .fullScreen : .pageSheet
    modal.modalTransitionStyle = mode == "image" ? .crossDissolve : .coverVertical
    let session = ReaderModalSession(modal)
    session.onDismiss = { do { try onDismiss.callSync() } catch { UIErrorHandler.report(error) } }
    modal.presentationController?.delegate = session
    var parent: UIViewController = presenter.viewController
    while let presented = parent.presentedViewController { parent = presented }
    parent.present(modal, animated: true) { session.didPresent() }
    modal.presentationController?.delegate = session
    return ListenerSubscription(remove: .native { session.close() })
  }
}
