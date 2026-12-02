// Same sizes/palette as original Badge; native.css tokens converted with checked OKLCH-to-sRGB script.
import { useColorScheme, type SharedViewProps } from "nitro-ui-renderer";
import { Text, type TextProps } from "./text";
import { Pressable } from "./pressable";
import type { AccessibilityProps } from "./accessibility";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
export type BadgeVariant =
  | "default"
  | "destructive"
  | "error"
  | "info"
  | "matcha"
  | "mizu"
  | "outline"
  | "secondary"
  | "success"
  | "warning";
export type BadgeSize = "default" | "lg" | "sm" | "xs";
const SIZE = {
  default: { height: 26, minWidth: 26, paddingHorizontal: 6 },
  lg: { height: 30, minWidth: 30, paddingHorizontal: 8 },
  sm: { height: 22, minWidth: 28, paddingHorizontal: 8 },
  xs: { height: 14, minWidth: 24, paddingHorizontal: 6 },
};
const TEXT = {
  default: FONT_STYLES.badgeDefault,
  lg: FONT_STYLES.badgeLarge,
  sm: FONT_STYLES.badgeSmall,
  xs: FONT_STYLES.badgeExtraSmall,
};
export type BadgeProps = Omit<SharedViewProps, "children"> &
  AccessibilityProps & {
    children: TextProps["children"];
    size?: BadgeSize;
    variant?: BadgeVariant;
    textColor?: TextProps["color"];
  };
const alpha = (hex: string, a: number) =>
  `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
export function Badge({
  accessibilityLabel,
  children,
  size = "default",
  variant = "default",
  layout,
  style,
  textColor,
  ...props
}: BadgeProps) {
  const dark = useColorScheme() === "dark",
    t = getMobileSurfaceTheme(dark ? "dark" : "light");
  const soft = dark ? 0.16 : 0.08;
  const palettes: Record<
    BadgeVariant,
    { background: string; color: string; borderColor?: string }
  > = {
    default: { background: t.primary, color: t.primaryForeground },
    destructive: { background: t.destructive, color: "#fff" },
    error: { background: alpha(t.destructive, soft), color: t.destructiveForeground },
    info: { background: alpha(t.info, soft), color: t.infoForeground },
    matcha: { background: alpha(t.matcha, soft), color: dark ? t.matcha : t.matchaForeground },
    mizu: { background: alpha(t.mizu, soft), color: t.mizuForeground },
    outline: {
      background: dark ? "rgba(255,255,255,.0256)" : t.background,
      color: t.foreground,
      borderColor: t.input,
    },
    secondary: {
      background: dark ? "rgba(255,255,255,.04)" : "rgba(0,0,0,.04)",
      color: t.secondaryForeground,
    },
    success: { background: alpha(t.success, soft), color: t.successForeground },
    warning: { background: alpha(t.warning, soft), color: t.warningForeground },
  };
  const palette = palettes[variant];
  return (
    <Pressable
      {...props}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      layout={{
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        borderWidth: 1,
        ...SIZE[size],
        ...layout,
      }}
      style={{
        cornerRadius: 999,
        background: palette.background,
        borderColor: palette.borderColor ?? "transparent",
        ...style,
      }}
    >
      <Text {...TEXT[size]} color={textColor ?? palette.color}>
        {children}
      </Text>
    </Pressable>
  );
}
