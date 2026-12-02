package com.margelo.nitro.app.pagesplatform

import android.content.Context
import android.graphics.Rect
import android.os.Build
import android.view.MotionEvent
import android.view.TouchDelegate
import android.view.View
import android.view.ViewGroup
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.TextView
import android.widget.FrameLayout
import java.util.WeakHashMap

/** Native touch cancellation and child routing, including expanded parent-dispatched hit regions. */
class PagesInteractionLayout(context: Context) : FrameLayout(context) {
  // RN0.86 ReactAccessibilityDelegate.getTalkbackDescription groups nonfocusable child text.
  // Populate the queried node only: never store a derived contentDescription on the recycled view.
  override fun onInitializeAccessibilityNodeInfo(info: AccessibilityNodeInfo) {
    super.onInitializeAccessibilityNodeInfo(info)
    if (contentDescription == null && info.contentDescription == null && info.text.isNullOrEmpty() &&
        isFocusable && importantForAccessibility != View.IMPORTANT_FOR_ACCESSIBILITY_NO &&
        importantForAccessibility != View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS) {
      info.contentDescription = descendantAccessibilityLabel(this)
    }
  }
  private fun descendantAccessibilityLabel(group: ViewGroup): CharSequence? {
    val labels = ArrayList<CharSequence>()
    for (index in 0 until group.childCount) {
      val child = group.getChildAt(index)
      if (child.visibility != View.VISIBLE || child.alpha <= 0f ||
          child.importantForAccessibility == View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS ||
          child.isFocusable || child.isClickable || child.isLongClickable) continue
      val own = if (child.importantForAccessibility == View.IMPORTANT_FOR_ACCESSIBILITY_NO) null
        else child.contentDescription ?: (child as? TextView)?.text
      val label = if (own != null) own else (child as? ViewGroup)?.let { descendantAccessibilityLabel(it) }
      if (!label.isNullOrEmpty()) labels.add(label)
    }
    return labels.takeIf { it.isNotEmpty() }?.joinToString(", ")
  }
  var pointerMode = PointerEvents.AUTO
    set(value) {
      field = value
      if (value == PointerEvents.NONE || value == PointerEvents.BOX_NONE) cancelPress()
      updateTouchDelegate()
    }
  var dragEnabled = false
  var dragMinDistance = 10f
  var onDrag: ((DragPoint) -> Unit)? = null
  private var dragOriginX = 0f
  private var dragOriginY = 0f
  private var dragging = false
  private fun emitDrag(phase: String, event: MotionEvent) {
    val density = resources.displayMetrics.density
    onDrag?.invoke(DragPoint(DragPhase.valueOf(phase), (event.x/density).toDouble(), (event.y/density).toDouble()))
  }
  var onPress: (() -> Unit)? = null
  var onPressIn: (() -> Unit)? = null
  var onPressOut: (() -> Unit)? = null
  var pressedOpacity = 1f
    set(value) { field = value; updateAlpha() }
  var hitInsets = floatArrayOf(0f, 0f, 0f, 0f)
    set(value) { field = value; updateTouchDelegate() }
  private var pressInside = false
  private var tracking = false
  private var restingAlpha = 1f
  private var applyingAlpha = false
  private var delegateParent: ViewGroup? = null

  init { isClickable = true; isFocusable = true }
  override fun setAlpha(alpha: Float) {
    if (applyingAlpha) { super.setAlpha(alpha); return }
    restingAlpha = alpha
    updateAlpha()
  }
  private fun updateAlpha() {
    applyingAlpha = true
    super.setAlpha(if (pressInside) restingAlpha * pressedOpacity else restingAlpha)
    applyingAlpha = false
  }
  override fun setEnabled(enabled: Boolean) {
    super.setEnabled(enabled)
    if (!enabled) cancelPress()
  }
  private fun updatePress(inside: Boolean) {
    if (inside == pressInside) return
    pressInside = inside
    updateAlpha()
    if (inside) onPressIn?.invoke() else onPressOut?.invoke()
  }
  private fun cancelPress() { tracking = false; updatePress(false) }
  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    if (pointerMode == PointerEvents.NONE) { cancelPress(); return false }
    return super.dispatchTouchEvent(event)
  }
  override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
    if (dragEnabled && isEnabled) {
      when(event.actionMasked) {
        MotionEvent.ACTION_DOWN -> { dragOriginX=event.x;dragOriginY=event.y;dragging=false }
        MotionEvent.ACTION_MOVE -> if (!dragging && kotlin.math.hypot(event.x-dragOriginX,event.y-dragOriginY) >= dragMinDistance*resources.displayMetrics.density) {
          dragging=true;parent?.requestDisallowInterceptTouchEvent(true);cancelPress();emitDrag("BEGAN",event)
        }
      }
      if(dragging) return true
    }
    return pointerMode == PointerEvents.BOX_ONLY || super.onInterceptTouchEvent(event)
  }
  override fun onTouchEvent(event: MotionEvent): Boolean {
    if (!isEnabled || pointerMode == PointerEvents.NONE || (pointerMode == PointerEvents.BOX_NONE && !dragging)) return false
    if (dragEnabled && dragging) {
      when(event.actionMasked) {
        MotionEvent.ACTION_MOVE -> emitDrag("CHANGED",event)
        MotionEvent.ACTION_UP -> { emitDrag("ENDED",event);dragging=false }
        MotionEvent.ACTION_CANCEL -> { emitDrag("CANCELLED",event);dragging=false }
      }
      return true
    }
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> { tracking = true; updatePress(true); return true }
      MotionEvent.ACTION_MOVE -> if (tracking) {
        updatePress(event.x >= -hitInsets[3] && event.x <= width + hitInsets[1] && event.y >= -hitInsets[0] && event.y <= height + hitInsets[2])
      }
      MotionEvent.ACTION_UP -> {
        val activate = tracking && pressInside
        cancelPress()
        if (activate) performClick()
      }
      MotionEvent.ACTION_CANCEL -> cancelPress()
    }
    return tracking || event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL
  }
  override fun performClick(): Boolean {
    super.performClick()
    if (!isEnabled) return false
    onPress?.invoke()
    return true
  }
  override fun onAttachedToWindow() { super.onAttachedToWindow(); post { updateTouchDelegate() } }
  override fun onLayout(changed: Boolean, left: Int, top: Int, right: Int, bottom: Int) {
    // Nitro owns childframes; FrameLayout.onLayout would overwrite their positions.
    updateTouchDelegate()
  }
  override fun onDetachedFromWindow() { cancelPress(); removeTouchDelegate(); super.onDetachedFromWindow() }
  private fun removeTouchDelegate() {
    delegateParent?.let { parent ->
      delegates[parent]?.remove(this)
    }
    delegateParent = null
  }
  private fun updateTouchDelegate() {
    val host = parent as? ViewGroup ?: return
    if (hitInsets.all { it == 0f }) { removeTouchDelegate(); return }
    if (pointerMode == PointerEvents.NONE || pointerMode == PointerEvents.BOX_NONE) { removeTouchDelegate(); return }
    if (delegateParent !== host) removeTouchDelegate()
    delegateParent = host
    val group = delegates[host] ?: DelegateGroup(host, if (Build.VERSION.SDK_INT >= 29) host.touchDelegate else null).also {
      delegates[host] = it
      host.touchDelegate = it
    }
    val bounds = Rect(); getHitRect(bounds)
    bounds.left -= hitInsets[3].toInt(); bounds.top -= hitInsets[0].toInt()
    bounds.right += hitInsets[1].toInt(); bounds.bottom += hitInsets[2].toInt()
    group.put(this, bounds)
  }
  private class DelegateGroup(private val host: ViewGroup, private val fallback: TouchDelegate?) : TouchDelegate(Rect(), host) {
    private val targets = LinkedHashMap<View, Pair<Rect, TouchDelegate>>()
    private var active: TouchDelegate? = null
    fun put(view: View, bounds: Rect) { targets[view] = bounds to TouchDelegate(bounds, view) }
    fun remove(view: View) {
      targets.remove(view)
      if (targets.isEmpty()) {
        if (Build.VERSION.SDK_INT >= 29 && host.touchDelegate === this) host.touchDelegate = fallback
        delegates.remove(host)
      }
    }
    override fun onTouchEvent(event: MotionEvent): Boolean {
      if (event.actionMasked == MotionEvent.ACTION_DOWN) {
        active = targets.entries.sortedByDescending { host.indexOfChild(it.key) }.firstOrNull {
          it.key.isShown && it.key.isEnabled && it.value.first.contains(event.x.toInt(), event.y.toInt())
        }?.value?.second
      }
      val originalX = event.x; val originalY = event.y
      val handled = active?.onTouchEvent(event) ?: fallback?.onTouchEvent(event) ?: false
      event.setLocation(originalX, originalY)
      if (event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL) active = null
      return handled
    }
  }
  companion object { private val delegates = WeakHashMap<ViewGroup, DelegateGroup>() }
}
