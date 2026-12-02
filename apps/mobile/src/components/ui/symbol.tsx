// iOS: same public UIImage(systemName:) configuration as expo-symbols/ios/SymbolView.swift.
// Android: same installed MaterialSymbols_400Regular font/codepoints as expo-symbols/src/SymbolView.tsx.
import { useLayoutEffect, useRef } from "react";
import { Platform } from "nitro-ui-core";
import {
  registerView,
  viewPropsSetters,
  processColor,
  type SharedViewProps,
  type ColorValue,
} from "nitro-ui-renderer";
import { PagesSymbolView } from "@pages/mobile-platform";
import materialSymbols from "@expo-google-fonts/material-symbols/400Regular/MaterialSymbols_400Regular.ttf";
import { nativePlatform } from "@lib/platform";
import { Text } from "./text";
import { accessibilityOptions, type AccessibilityProps } from "./accessibility";
type HostProps = SharedViewProps & { name: string; weight: string; color?: number };
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    PagesSymbolView: { view: PagesSymbolView; props: HostProps };
  }
}
const SymbolHost = registerView("PagesSymbolView", () => new PagesSymbolView(), {
  ...viewPropsSetters,
  name: (view, value) => {
    view.name = value;
  },
  weight: (view, value) => {
    view.weight = value;
  },
  color: (view, value) => {
    view.color = value;
  },
});
const androidCodepoints = {
  check: 58826,
  chevron_left: 58827,
  filter_list: 57682,
  chevron_right: 58828,
  close: 58829,
  settings: 59576,
} as const;
export type SymbolViewProps = SharedViewProps &
  AccessibilityProps & {
    name: string | { ios?: string; android?: keyof typeof androidCodepoints; web?: string };
    size?: number;
    tintColor?: ColorValue;
    weight?:
      | "ultraLight"
      | "thin"
      | "light"
      | "regular"
      | "medium"
      | "semibold"
      | "bold"
      | "heavy"
      | "black";
  };
export function SymbolView({
  name,
  size = 24,
  tintColor,
  weight = "regular",
  layout,
  style,
  ...accessibility
}: SymbolViewProps) {
  const ref = useRef<PagesSymbolView | null>(null);
  useLayoutEffect(() => {
    if (ref.current)
      nativePlatform.configureAccessibility(ref.current, accessibilityOptions(accessibility));
  });
  if (Platform.OS === "android") {
    const androidName = typeof name === "object" ? name.android : undefined;
    // The original expo-symbols Android implementation renders its fallback for an iOS-only string.
    return (
      <Text
        {...accessibility}
        font={materialSymbols}
        fontSize={size}
        lineHeight={size}
        color={tintColor}
        layout={{ width: size, height: size, ...layout }}
        style={style}
      >
        {androidName ? String.fromCodePoint(androidCodepoints[androidName]) : ""}
      </Text>
    );
  }
  return (
    <SymbolHost
      ref={ref}
      name={typeof name === "string" ? name : (name.ios ?? "")}
      weight={weight}
      color={tintColor == null ? undefined : processColor(tintColor)}
      isUserInteractionEnabled={false}
      layout={{ width: size, height: size, ...layout }}
      style={style}
    />
  );
}
