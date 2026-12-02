import UIKit

final class PagesSpinnerControl: UIView {
  private let spinner = UIActivityIndicatorView(style: .medium)
  var color: UIColor = .label { didSet { spinner.color = color } }
  var size: CGFloat = 20 { didSet { setNeedsLayout() } }
  override init(frame: CGRect) {
    super.init(frame: frame)
    isUserInteractionEnabled = false
    spinner.isAccessibilityElement = false
    spinner.hidesWhenStopped = false
    addSubview(spinner)
    spinner.startAnimating()
  }
  @available(*, unavailable)
  required init?(coder: NSCoder) { fatalError("init(coder:) is unavailable") }
  override func layoutSubviews() {
    super.layoutSubviews()
    spinner.center = CGPoint(x: bounds.midX, y: bounds.midY)
    let base = max(spinner.intrinsicContentSize.width, 1)
    spinner.transform = CGAffineTransform(scaleX: size / base, y: size / base)
  }
}
