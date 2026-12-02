// Localized existing TabBarHostingView child-controller integration, with full safe areas for forms.
import SwiftUI
import UIKit

final class AuthHostingView: UIView {
  let model = AuthNativeModel()
  private let controller: UIHostingController<AuthNativeContent>
  override init(frame: CGRect) {
    controller = UIHostingController(rootView: AuthNativeContent(model: model))
    super.init(frame: frame)
    backgroundColor = .clear
    controller.view.backgroundColor = .clear
    controller.sizingOptions = []
    // Keep default .all safeAreaRegions: SwiftUI raises footer with keyboard, matching old Host/BottomSheet.
    addSubview(controller.view)
  }
  @available(*, unavailable) required init?(coder: NSCoder) {
    fatalError("init(coder:) has not been implemented")
  }
  override func layoutSubviews() {
    super.layoutSubviews()
    controller.view.frame = bounds
  }
  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window != nil, controller.parent == nil {
      var responder = next
      while let current = responder {
        if let parent = current as? UIViewController, !(parent is UINavigationController),
          !(parent is UITabBarController)
        {
          parent.addChild(controller)
          controller.didMove(toParent: parent)
          break
        }
        responder = current.next
      }
    } else if window == nil, controller.parent != nil {
      controller.willMove(toParent: nil)
      controller.removeFromParent()
    }
  }
}
