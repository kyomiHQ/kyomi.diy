// Localized from HeaderActionButton in the existing collapsing.tsx; geometry/material/semantics unchanged.
// Stock glass mapping: interactive/effect/colorScheme/layout/style (nitro-ui-glass/LiquidGlassView.ts).
import type { ReactNode } from "react";
import { Platform } from "nitro-ui-core";
import { View, useColorScheme, type SharedViewProps } from "nitro-ui-renderer";
import { LiquidGlassView } from "nitro-ui-glass";
import { nativePlatform } from "@lib/platform";
import { Pressable } from "../pressable";
export type HeaderActionButtonProps = {
  icon: ReactNode;
  label: string;
  onPress?: () => void;
  layout?: SharedViewProps["layout"];
  style?: SharedViewProps["style"];
  disabled?: boolean;
};
export function HeaderActionButton({
  disabled = false,
  icon,
  label,
  onPress,
  layout,
  style,
}: HeaderActionButtonProps) {
  const dark = useColorScheme() === "dark";
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      pointerEvents={onPress ? "auto" : "none"}
      hitSlop={6}
      pressedOpacity={0.72}
      onPress={
        onPress
          ? () => {
              if (disabled) return;
              if (Platform.OS === "ios") nativePlatform.haptic("selection");
              onPress();
            }
          : undefined
      }
      layout={{
        alignItems: "center",
        height: 38,
        width: 38,
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        ...layout,
      }}
      style={{ cornerRadius: 19, opacity: disabled ? 0.4 : 1, ...style }}
    >
      <LiquidGlassView
        colorScheme={dark ? "dark" : "light"}
        effect="regular"
        interactive
        isUserInteractionEnabled={false}
        style={{ cornerRadius: 19 }}
        layout={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
      />
      <View
        isUserInteractionEnabled={false}
        layout={{ alignItems: "center", justifyContent: "center" }}
      >
        {icon}
      </View>
    </Pressable>
  );
}
