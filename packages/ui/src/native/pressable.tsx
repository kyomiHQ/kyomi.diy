// App-owned native interaction host using the documented registerView extension seam.
// Root implements real native hit-testing/passthrough and release/cancel opacity restoration.
import { useCallback, useLayoutEffect, useRef, type Ref } from "react";
import { registerView, viewPropsSetters, type SharedViewProps } from "nitro-ui-renderer";
import {
  PagesInteractionView,
  type HitInsets,
  type PointerEvents,
  type DragPoint,
  nativePlatform,
} from "@pages/mobile-platform";
import { accessibilityOptions, type AccessibilityProps } from "./accessibility";

type NativeProps = SharedViewProps & {
  dragEnabled: boolean;
  dragMinDistance: number;
  onDrag?: (point: DragPoint) => void;
  disabled: boolean;
  hitSlop: HitInsets;
  pointerEvents: PointerEvents;
  pressedOpacity: number;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
};
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesInteractionView: { view: PagesInteractionView; props: NativeProps };
  }
}
const InteractionHost = registerView("PagesInteractionView", () => new PagesInteractionView(), {
  ...viewPropsSetters,
  dragEnabled: (view, value) => {
    view.dragEnabled = value;
  },
  dragMinDistance: (view, value) => {
    view.dragMinDistance = value;
  },
  onDrag: (view, value) => {
    view.onDrag = value;
  },
  disabled: (view, value) => {
    view.disabled = value;
  },
  hitSlop: (view, value) => {
    view.hitSlop = value;
  },
  pointerEvents: (view, value) => {
    view.pointerEvents = value;
  },
  pressedOpacity: (view, value) => {
    view.pressedOpacity = value;
  },
  onPress: (view, value) => {
    view.onPress = value;
  },
  onPressIn: (view, value) => {
    view.onPressIn = value;
  },
  onPressOut: (view, value) => {
    view.onPressOut = value;
  },
});
export type PressableProps = SharedViewProps &
  AccessibilityProps & {
    ref?: Ref<PagesInteractionView>;
    onPress?: () => void;
    onPressIn?: () => void;
    onPressOut?: () => void;
    onDrag?: (point: DragPoint) => void;
    dragMinDistance?: number;
    disabled?: boolean;
    hitSlop?: number | Partial<HitInsets>;
    pointerEvents?: PointerEvents;
    /** RN Pressable has no implicit opacity change; callers map their existing pressed style explicitly. */
    pressedOpacity?: number;
  };
const ZERO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };
export function Pressable({
  ref: forwardedRef,
  disabled = false,
  hitSlop = 0,
  onDrag,
  dragMinDistance = 10,
  pointerEvents = "auto",
  pressedOpacity = 1,
  accessible = true,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole,
  accessibilityElementsHidden,
  importantForAccessibility,
  accessibilityState,
  accessibilityValue,
  testID,
  ...props
}: PressableProps) {
  const nativeRef = useRef<PagesInteractionView | null>(null);
  const ref = useCallback(
    (value: PagesInteractionView | null) => {
      nativeRef.current = value;
      if (typeof forwardedRef === "function") forwardedRef(value);
      else if (forwardedRef) forwardedRef.current = value;
    },
    [forwardedRef],
  );
  useLayoutEffect(() => {
    if (!nativeRef.current) return;
    nativePlatform.configureAccessibility(
      nativeRef.current,
      accessibilityOptions({
        accessible,
        accessibilityLabel,
        accessibilityHint,
        accessibilityRole,
        accessibilityElementsHidden,
        importantForAccessibility,
        accessibilityState: { ...accessibilityState, disabled },
        accessibilityValue,
        testID,
      }),
    );
  });
  const insets =
    typeof hitSlop === "number"
      ? { top: hitSlop, right: hitSlop, bottom: hitSlop, left: hitSlop }
      : { ...ZERO_INSETS, ...hitSlop };
  return (
    <InteractionHost
      {...props}
      ref={ref}
      onDrag={onDrag}
      dragEnabled={!!onDrag}
      dragMinDistance={dragMinDistance}
      disabled={disabled}
      hitSlop={insets}
      pointerEvents={pointerEvents}
      pressedOpacity={pressedOpacity}
    />
  );
}
