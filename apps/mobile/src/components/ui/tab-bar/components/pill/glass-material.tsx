import type { PropsWithChildren } from "react";
import { View, useColorScheme, type ViewProps } from "nitro-ui-renderer";
import { LiquidGlassView, isLiquidGlassSupported } from "nitro-ui-glass";
export type GlassMaterialProps = PropsWithChildren<ViewProps & { borderRadius?: number }>;
export function GlassMaterial({ children, style, layout, borderRadius = 32 }: GlassMaterialProps) {
  const light = useColorScheme() === "light";
  return (
    <View
      layout={{ overflow: "hidden", ...layout }}
      style={{
        cornerRadius: borderRadius,
        background: isLiquidGlassSupported
          ? "transparent"
          : light
            ? "rgba(245,245,247,.88)"
            : "rgba(36,36,36,.96)",
        ...style,
      }}
    >
      {isLiquidGlassSupported ? (
        <LiquidGlassView
          effect="regular"
          interactive
          layout={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            overflow: "hidden",
          }}
          style={{ cornerRadius: borderRadius }}
        />
      ) : null}
      {children}
    </View>
  );
}
