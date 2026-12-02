package com.margelo.nitro.app.pagesplatform
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewState
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget

class HybridPagesInteractionView private constructor(private val control: PagesInteractionLayout, override val nativeState: ViewState) :
  HybridPagesInteractionViewSpec(), NativeView, ViewOperations by nativeState {
  init {
    nativeState.bind(this)
    control.onDrag = { onDrag?.callAndForget(it) }
    control.onPress = { onPress?.callAndForget() }
    control.onPressIn = { onPressIn?.callAndForget() }
    control.onPressOut = { onPressOut?.callAndForget() }
  }
  override var dragEnabled = false
    set(value) { field=value; control.dragEnabled=value }
  override var dragMinDistance = 10.0
    set(value) { field=value; control.dragMinDistance=value.toFloat() }
  override var onDrag: Callback<(DragPoint) -> Unit>? = null
  override var disabled = false
    set(value) { field = value; control.isEnabled = !value }
  override var hitSlop = HitInsets(0.0, 0.0, 0.0, 0.0)
    set(value) { field = value; val d = control.resources.displayMetrics.density; control.hitInsets = floatArrayOf(value.top.toFloat()*d,value.right.toFloat()*d,value.bottom.toFloat()*d,value.left.toFloat()*d) }
  override var pointerEvents = PointerEvents.AUTO
    set(value) { field = value; control.pointerMode = value }
  override var pressedOpacity = 1.0
    set(value) { field = value; control.pressedOpacity = value.toFloat() }
  override var onPress: Callback<() -> Unit>? = null
  override var onPressIn: Callback<() -> Unit>? = null
  override var onPressOut: Callback<() -> Unit>? = null
  companion object : HybridPagesInteractionViewSpec.Companion {
    override fun constructor(): HybridPagesInteractionView {
      val view = PagesInteractionLayout(AndroidHost.context)
      return HybridPagesInteractionView(view, ViewState(view))
    }
  }
}
