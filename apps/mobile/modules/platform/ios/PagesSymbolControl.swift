// Localized from expo-symbols/ios/SymbolView.swift: UIImage system symbols use default 17pt
// configuration and scaleAspectFit inside the requested square, preserving original optical sizing.
import UIKit

final class PagesSymbolControl: UIImageView {
  var symbolName = "" { didSet { updateSymbol() } }
  var symbolWeight = "regular" { didSet { updateSymbol() } }
  var symbolColor: UIColor? { didSet { updateSymbol() } }
  override init(frame: CGRect) {
    super.init(frame: frame)
    contentMode = .scaleAspectFit
    isUserInteractionEnabled = false
  }
  required init?(coder: NSCoder) { nil }
  private func updateSymbol() {
    let weights: [String: UIImage.SymbolWeight] = [
      "ultraLight": .ultraLight, "thin": .thin, "light": .light,
      "regular": .regular, "medium": .medium, "semibold": .semibold, "bold": .bold, "heavy": .heavy,
      "black": .black,
    ]
    let configuration = UIImage.SymbolConfiguration(
      pointSize: UIFont.systemFontSize, weight: weights[symbolWeight] ?? .regular,
      scale: .unspecified
    )
    .applying(UIImage.SymbolConfiguration.preferringMonochrome())
    let symbol = UIImage(systemName: symbolName, withConfiguration: configuration)
    image = symbolColor.map { symbol?.withTintColor($0, renderingMode: .alwaysOriginal) } ?? symbol
  }
}
