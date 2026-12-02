// Native UIActivityIndicatorView/ProgressBar retain system progress animation.
// Custom host registration follows nitro-ui-navigation NativeTabsHost.ts.
import { useLayoutEffect, useRef } from "react";
import {
  processColor,
  registerView,
  viewPropsSetters,
  type ColorValue,
  type SharedViewProps,
} from "nitro-ui-renderer";
import { PagesSpinnerView } from "@pages/mobile-platform";
import { nativePlatform } from "@lib/platform";
import { accessibilityOptions, type AccessibilityProps } from "./accessibility";
type NativeProps = SharedViewProps & { color: number; size: number };
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesSpinnerView: { view: PagesSpinnerView; props: NativeProps };
  }
}
const SpinnerHost = registerView("PagesSpinnerView", () => new PagesSpinnerView(), {
  ...viewPropsSetters,
  color: (view, value) => {
    view.color = value;
  },
  size: (view, value) => {
    view.size = value;
  },
});
export type ActivityIndicatorProps = SharedViewProps &
  AccessibilityProps & { color?: ColorValue; size: number };
export function ActivityIndicator({
  color = "#8e8e93",
  size,
  layout,
  style,
  accessible = false,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole,
  accessibilityElementsHidden,
  importantForAccessibility,
  accessibilityState,
  accessibilityValue,
  testID,
}: ActivityIndicatorProps) {
  if (!Number.isFinite(size) || size < 0)
    throw new Error("ActivityIndicator size must be a nonnegative finite number.");
  const ref = useRef<PagesSpinnerView | null>(null);
  useLayoutEffect(() => {
    if (ref.current)
      nativePlatform.configureAccessibility(
        ref.current,
        accessibilityOptions({
          accessible,
          accessibilityLabel,
          accessibilityHint,
          accessibilityRole,
          accessibilityElementsHidden,
          importantForAccessibility,
          accessibilityState,
          accessibilityValue,
          testID,
        }),
      );
  });
  return (
    <SpinnerHost
      ref={ref}
      color={processColor(color)}
      size={size}
      isUserInteractionEnabled={false}
      layout={{ width: size, height: size, ...layout }}
      style={style}
    />
  );
}
