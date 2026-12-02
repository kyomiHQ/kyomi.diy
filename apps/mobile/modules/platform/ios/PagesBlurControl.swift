// Reuses expo-blur/ios/BlurEffectView.swift's partially-completed UIVisualEffectView animation.
// Falloff/scrim are exactly the existing ProgressiveBlur's CSS gradient stops.
import UIKit

final class PagesBlurControl: UIView {
  private let effectView = UIVisualEffectView(effect: nil)
  private let falloff = CAGradientLayer()
  private let scrim = CAGradientLayer()
  private var animator: UIViewPropertyAnimator?
  var intensity: Double = 50 { didSet { updateEffect() } }
  var tint = "light" {
    didSet {
      updateEffect()
      updateGradients()
    }
  }
  var progressive = false { didSet { updateGradients() } }
  var direction = "top" { didSet { updateGradients() } }
  override init(frame: CGRect) {
    super.init(frame: frame)
    isUserInteractionEnabled = false
    addSubview(effectView)
    layer.addSublayer(scrim)
    updateEffect()
    updateGradients()
  }
  required init?(coder: NSCoder) { nil }
  deinit { animator?.stopAnimation(true) }
  override func layoutSubviews() {
    super.layoutSubviews()
    effectView.frame = bounds
    falloff.frame = bounds
    scrim.frame = bounds
  }
  private func updateEffect() {
    let styles: [String: UIBlurEffect.Style] = [
      "default": .regular, "light": .light, "dark": .dark,
      "systemThickMaterial": .systemThickMaterial, "systemChromeMaterial": .systemChromeMaterial,
    ]
    effectView.effect = nil
    animator?.stopAnimation(true)
    let effect = UIBlurEffect(style: styles[tint] ?? .regular)
    let next = UIViewPropertyAnimator(duration: 1, curve: .linear) { [weak self] in
      self?.effectView.effect = effect
    }
    animator = next
    next.fractionComplete = CGFloat(max(0.01, min(1, intensity / 100)))
  }
  private func updateGradients() {
    let start = CGPoint(x: 0.5, y: direction == "top" ? 0 : 1)
    let end = CGPoint(x: 0.5, y: direction == "top" ? 1 : 0)
    falloff.startPoint = start
    falloff.endPoint = end
    falloff.locations = [0, 0.30, 0.45, 0.58, 0.70, 0.81, 0.91, 1]
    falloff.colors = [1.0, 1, 0.95, 0.82, 0.62, 0.38, 0.16, 0].map {
      UIColor.black.withAlphaComponent($0).cgColor
    }
    effectView.layer.mask = progressive ? falloff : nil
    scrim.isHidden = !progressive
    scrim.startPoint = start
    scrim.endPoint = end
    scrim.locations = [0, 0.34, 0.60, 0.80, 0.98]
    let base = tint == "dark" ? UIColor.black : UIColor.white
    scrim.colors = [0.96, 0.86, 0.5, 0.16, 0].map { base.withAlphaComponent($0).cgColor }
  }
}
