// Same underlap mapping as original platform files: 0..4..16px => 0..0..50 intensity.
import type { PropsWithChildren, RefObject } from "react";
import { Platform } from "nitro-ui-core";
import { View, useColorScheme, type ViewProps } from "nitro-ui-renderer";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { Blur, type BlurTargetRef } from "../liquid-glass/blur";
import { useScrollOffset, type ScrollState } from "./scroll";
export type HeaderSurfaceProps = PropsWithChildren<{
  blurTarget: RefObject<BlurTargetRef | null>;
  scrollY: ScrollState;
  layout?: ViewProps["layout"];
  style?: ViewProps["style"];
}>;
export function HeaderSurface({
  children,
  blurTarget,
  scrollY,
  layout,
  style,
}: HeaderSurfaceProps) {
  const progress = Math.max(0, Math.min(1, (useScrollOffset(scrollY) - 4) / 12));
  const theme = getMobileSurfaceTheme(useColorScheme());
  const android = Platform.OS === "android";
  return (
    <View
      layout={layout}
      style={{
        ...(android
          ? { boxShadow: [{ offsetX: 0, offsetY: 1, blurRadius: 2, color: "rgba(0,0,0,.12)" }] }
          : {}),
        ...style,
      }}
    >
      <Blur
        target={blurTarget}
        intensity={progress * 50}
        tint={android ? "default" : "systemThickMaterial"}
        reduction={android ? 2 : 4}
        legacyHeaderShadow={android}
        layout={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
      />
      {android ? (
        <View
          isUserInteractionEnabled={false}
          layout={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
          style={{ background: theme.background, opacity: progress * 0.68 }}
        />
      ) : null}
      {children}
    </View>
  );
}
