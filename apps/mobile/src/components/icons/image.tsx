// One app-owned decorative image seam for the same authored glyph/brand assets.
import { useCallback, useLayoutEffect, useRef } from "react";
import { Image, type ImageProps } from "nitro-ui-renderer";
import type { View } from "nitro-ui-renderer/hybrids";
import { nativePlatform } from "@lib/platform";
import type { AccessibilityProps } from "../ui/accessibility";
export type IconImageProps = Omit<ImageProps, "children"> & AccessibilityProps;
export function IconImage({
  accessibilityElementsHidden = true,
  importantForAccessibility = "no-hide-descendants",
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole,
  accessibilityState,
  accessibilityValue,
  testID,
  accessible = false,
  ...props
}: IconImageProps) {
  const nativeRef = useRef<View | null>(null);
  const ref = useCallback((view: View | null) => {
    nativeRef.current = view;
  }, []);
  useLayoutEffect(() => {
    if (nativeRef.current)
      nativePlatform.configureAccessibility(nativeRef.current, {
        label: accessibilityLabel,
        hint: accessibilityHint,
        role: accessibilityRole,
        hidden: accessibilityElementsHidden || importantForAccessibility === "no-hide-descendants",
        accessible,
        ...accessibilityState,
        valueText: accessibilityValue?.text,
        valueMin: accessibilityValue?.min,
        valueMax: accessibilityValue?.max,
        valueNow: accessibilityValue?.now,
        identifier: testID,
      });
  });
  return <Image {...props} ref={ref} isUserInteractionEnabled={false} />;
}
