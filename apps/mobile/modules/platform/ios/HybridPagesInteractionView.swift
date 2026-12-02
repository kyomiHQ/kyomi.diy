import NitroModules
import NitroUIRenderer
// Public custom-view pattern: upstream NitroUIRenderer HybridView + View protocol.
import UIKit

final class HybridPagesInteractionView: HybridPagesInteractionViewSpec {
  typealias AllowedChildrenType = any View
  let view = PagesInteractionControl(frame: .zero)
  let layoutNode = LayoutNode()
  var parentReference: (any HybridViewSpec)?
  var gestureRecognizers: [any HybridGestureRecognizerSpec] = []
  var dragEnabled = false { didSet { view.dragEnabled = dragEnabled } }
  var dragMinDistance: Double = 10 { didSet { view.dragMinDistance = CGFloat(dragMinDistance) } }
  var onDrag: (any Callback<(DragPoint), Void>)?
  var disabled: Bool = false { didSet { view.isEnabled = !disabled } }
  var hitSlop = HitInsets(top: 0, right: 0, bottom: 0, left: 0) {
    didSet {
      view.hitInsets = UIEdgeInsets(
        top: hitSlop.top, left: hitSlop.left, bottom: hitSlop.bottom, right: hitSlop.right)
    }
  }
  var pointerEvents: PointerEvents = .auto {
    didSet { view.pointerMode = pointerEvents.stringValue }
  }
  var pressedOpacity: Double = 1 { didSet { view.pressedOpacity = pressedOpacity } }
  var onPress: (any Callback<(), Void>)?
  var onPressIn: (any Callback<(), Void>)?
  var onPressOut: (any Callback<(), Void>)?
  override init() throws {
    try super.init()
    view.onDrag = { [weak self] phase, point in
      let phaseValue: DragPhase =
        phase == "began"
        ? .began : phase == "changed" ? .changed : phase == "ended" ? .ended : .cancelled
      do { try self?.onDrag?.callSync(DragPoint(phase: phaseValue, x: point.x, y: point.y)) } catch
      { UIErrorHandler.report(error) }
    }
    view.onPress = { [weak self] in
      do { try self?.onPress?.callSync() } catch { UIErrorHandler.report(error) }
    }
    view.onPressIn = { [weak self] in
      do { try self?.onPressIn?.callSync() } catch { UIErrorHandler.report(error) }
    }
    view.onPressOut = { [weak self] in
      do { try self?.onPressOut?.callSync() } catch { UIErrorHandler.report(error) }
    }
  }
}
