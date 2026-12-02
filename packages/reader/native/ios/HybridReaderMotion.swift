import NitroModules
import NitroUIRenderer
// UIKit timing parameters match existing Easing.bezier(.2,0,0,1); no stock-curve substitution.
import UIKit

private final class ReaderMotionToken {
  weak var view: UIView?
  let animator: UIViewPropertyAnimator
  let initialAlpha: CGFloat
  let initialTransform: CGAffineTransform
  init(view: UIView, opacity: CGFloat, scale: CGFloat, duration: Double) {
    self.view = view
    initialAlpha = view.alpha
    initialTransform = view.transform
    animator = UIViewPropertyAnimator(
      duration: duration,
      timingParameters: UICubicTimingParameters(
        controlPoint1: CGPoint(x: 0.2, y: 0), controlPoint2: CGPoint(x: 0, y: 1)))
    animator.addAnimations { [weak view] in
      view?.alpha = opacity
      view?.transform = CGAffineTransform(scaleX: scale, y: scale)
    }
    animator.startAnimation()
  }
  func remove() {
    guard animator.state == .active, let view else { return }
    let presentation = view.layer.presentation()
    let alpha = presentation.map { CGFloat($0.opacity) } ?? initialAlpha
    let transform = presentation?.affineTransform() ?? initialTransform
    animator.stopAnimation(true)
    view.alpha = alpha
    view.transform = transform
  }
}
final class HybridReaderMotion: HybridReaderMotionSpec {
  func animate(view: any HybridViewSpec, opacity: Double, scale: Double, duration: Double) throws
    -> ListenerSubscription
  {
    guard opacity.isFinite, scale.isFinite, duration.isFinite, (0...1).contains(opacity), scale > 0,
      duration >= 0
    else { throw RuntimeError("Invalid reader animation") }
    let token = ReaderMotionToken(
      view: view.view, opacity: opacity, scale: scale, duration: duration)
    let remove: any Callback<(), Void> = .native { token.remove() }
    return ListenerSubscription(remove: remove)
  }
}
