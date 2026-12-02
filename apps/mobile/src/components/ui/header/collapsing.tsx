// Preserve exact existing scroll thresholds/transforms; native style fields follow renderer View.ts.
import type { PropsWithChildren, ReactNode } from "react";
import { View, useSafeAreaInsets, useColorScheme, type SharedViewProps } from "nitro-ui-renderer";
import { LiquidGlassContainerView } from "nitro-ui-glass";
import { Text } from "../text";
import { Pressable } from "../pressable";
import { ProgressiveBlur, CHROME_BLUR_BLEED } from "../liquid-glass/progressive-blur";
import { useTheme } from "../liquid-glass/hooks/use-theme";
import { useReducedMotion } from "../../../hooks/use-reduced-motion";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { useScrollOffset, type ScrollState } from "./scroll";
export { HeaderActionButton, type HeaderActionButtonProps } from "./action";
export const COMPACT_NAV_HEIGHT = 48,
  COLLAPSE_DISTANCE = 52,
  EXPANDED_TITLE_HEIGHT = 44;
export type CollapsingHeaderProps = PropsWithChildren<{
  title: string;
  scrollY: ScrollState;
  actions?: ReactNode;
  layout?: SharedViewProps["layout"];
  style?: SharedViewProps["style"];
}>;
function interpolate(y: number, inputs: number[], outputs: number[]) {
  if (y <= inputs[0]) return outputs[0];
  for (let i = 1; i < inputs.length; i++)
    if (y <= inputs[i])
      return (
        outputs[i - 1] +
        ((outputs[i] - outputs[i - 1]) * (y - inputs[i - 1])) / (inputs[i] - inputs[i - 1])
      );
  return outputs.at(-1)!;
}
export function CollapsingHeader({
  actions,
  children,
  scrollY,
  style,
  layout,
  title,
}: CollapsingHeaderProps) {
  const insets = useSafeAreaInsets(),
    theme = getMobileSurfaceTheme(useColorScheme()),
    { scheme } = useTheme();
  const reduce = useReducedMotion(),
    y = Math.max(0, useScrollOffset(scrollY)),
    height = insets.top + COMPACT_NAV_HEIGHT;
  return (
    <Pressable
      accessible={false}
      pointerEvents="box-none"
      layout={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        height,
        paddingTop: insets.top,
        ...layout,
      }}
      style={style}
    >
      <View
        isUserInteractionEnabled={false}
        layout={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: height + CHROME_BLUR_BLEED,
        }}
        style={{ opacity: interpolate(y, [0, 16], [0, 1]) }}
      >
        <ProgressiveBlur direction="top" tint={scheme} layout={{ flex: 1 }} />
      </View>
      <Pressable
        accessible={false}
        accessibilityRole="header"
        pointerEvents="none"
        layout={{
          justifyContent: "center",
          left: 20,
          position: "absolute",
          bottom: 0,
          height: COMPACT_NAV_HEIGHT,
        }}
        style={{
          opacity: interpolate(y, [0, 28, 48], [1, 0.35, 0]),
          ...(reduce
            ? {}
            : {
                translateY: interpolate(y, [0, 48], [0, -8]),
                scale: interpolate(y, [0, 48], [1, 0.96]),
              }),
        }}
      >
        <Text
          accessibilityRole="header"
          accessibilityLabel={title}
          allowFontScaling={false}
          numberOfLines={1}
          {...FONT_STYLES.largeTitle}
          color={theme.foreground}
          tracking={-0.45}
        >
          {title}
        </Text>
      </Pressable>
      <Pressable
        accessibilityElementsHidden
        accessible={false}
        pointerEvents="none"
        layout={{
          alignItems: "center",
          justifyContent: "center",
          left: 0,
          right: 0,
          position: "absolute",
          bottom: 0,
          height: COMPACT_NAV_HEIGHT,
        }}
        style={{
          opacity: interpolate(y, [24, 46], [0, 1]),
          ...(reduce ? {} : { translateY: interpolate(y, [24, 46], [3, 0]) }),
        }}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          {...FONT_STYLES.compactTitle}
          color={theme.foreground}
          tracking={-0.25}
        >
          {title}
        </Text>
      </Pressable>
      {actions ? (
        <LiquidGlassContainerView
          spacing={8}
          layout={{
            alignItems: "center",
            flexDirection: "row",
            gap: 8,
            position: "absolute",
            right: 18,
            bottom: 0,
            height: COMPACT_NAV_HEIGHT,
          }}
        >
          {actions}
        </LiquidGlassContainerView>
      ) : null}
      {children}
    </Pressable>
  );
}
