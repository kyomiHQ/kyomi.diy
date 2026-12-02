import NitroUIRuntime
import PagesPlatform
import UIKit

final class SceneDelegate: NitroUISceneDelegate {
  override func scene(
    _ scene: UIScene, willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    // Before super: a retained/cold runtime may synchronously mount JavaScript there.
    connectionOptions.urlContexts.forEach { PagesAppLinks.captureInitial($0.url.absoluteString) }
    super.scene(scene, willConnectTo: session, options: connectionOptions)
  }
  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    // ASWebAuthenticationSession retains auth callback ownership; JS app routing filters its URL.
    URLContexts.forEach { PagesAppLinks.receive($0.url.absoluteString) }
  }
}
