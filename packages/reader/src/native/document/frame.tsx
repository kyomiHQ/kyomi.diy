import { useLayoutEffect, useRef } from "react";
import { View, type ViewRef, type SharedViewProps } from "nitro-ui-renderer";
import { accessibilityOptions, type AccessibilityProps } from "@pages/ui/native/accessibility";
import { useReaderNative } from "./context";
type Edges = {
  borderTopWidth?: number;
  borderBottomWidth?: number;
  borderLeftWidth?: number;
  borderRightWidth?: number;
  borderTopColor?: string;
  borderBottomColor?: string;
  borderLeftColor?: string;
  borderRightColor?: string;
};
/** Reader separators use actual child views: stock Nitro has only uniform borders. */
export function ReaderFrame({
  children,
  edges,
  accessible,
  accessibilityLabel,
  accessibilityRole,
  importantForAccessibility,
  ...props
}: SharedViewProps & AccessibilityProps & { edges?: Edges }) {
  const { host } = useReaderNative();
  const ref = useRef<ViewRef | null>(null);
  useLayoutEffect(() => {
    if (ref.current)
      host.native.configureAccessibility(
        ref.current,
        accessibilityOptions({
          accessible,
          accessibilityLabel,
          accessibilityRole,
          importantForAccessibility,
        }),
      );
  });
  const color = props.style?.borderColor;
  const base = props.layout;
  const layout = edges
    ? {
        ...base,
        paddingTop:
          Number(base?.paddingTop ?? base?.paddingVertical ?? base?.padding ?? 0) +
          (edges.borderTopWidth ?? 0),
        paddingBottom:
          Number(base?.paddingBottom ?? base?.paddingVertical ?? base?.padding ?? 0) +
          (edges.borderBottomWidth ?? 0),
        paddingLeft:
          Number(base?.paddingLeft ?? base?.paddingHorizontal ?? base?.padding ?? 0) +
          (edges.borderLeftWidth ?? 0),
        paddingRight:
          Number(base?.paddingRight ?? base?.paddingHorizontal ?? base?.padding ?? 0) +
          (edges.borderRightWidth ?? 0),
      }
    : base;
  return (
    <View {...props} ref={ref} layout={layout}>
      {children}
      {edges
        ? (["Top", "Bottom", "Left", "Right"] as const).map((edge) => {
            const width = edges[`border${edge}Width`];
            if (!width) return null;
            const horizontal = edge === "Top" || edge === "Bottom";
            return (
              <View
                key={edge}
                isUserInteractionEnabled={false}
                layout={{
                  position: "absolute",
                  ...(horizontal
                    ? { left: 0, right: 0, height: width, [edge === "Top" ? "top" : "bottom"]: 0 }
                    : { top: 0, bottom: 0, width, [edge === "Left" ? "left" : "right"]: 0 }),
                }}
                style={{ background: edges[`border${edge}Color`] ?? color }}
              />
            );
          })
        : null}
    </View>
  );
}
