import type { ColorSchemeName } from "nitro-ui-renderer";

const FALLBACK_COLOR_SCHEME = "light";

/**
 * Native-safe sRGB equivalents of the shared web surface roles.
 *
 * Keep platform-native sheet materials native; these values are for Pages-owned
 * canvases, cards, and input fills only.
 */
export const mobileSurfaceThemes = {
  light: {
    destructive: "#fb2c36",
    destructiveForeground: "#be001c",
    info: "#0083e0",
    infoForeground: "#0465af",
    success: "#35c177",
    successForeground: "#00884d",
    matcha: "#a8d480",
    matchaForeground: "#17240c",
    mizu: "#81c7d4",
    mizuForeground: "#196672",
    warning: "#f69e03",
    warningForeground: "#b17000",
    background: "#f7f5f2",
    foreground: "#343434",
    primary: "#2d2d2d",
    primaryForeground: "#fafafa",
    card: "#f9f7f5",
    input: "rgba(0, 0, 0, 0.1)",
    mutedForeground: "#7f7f7f",
    secondary: "#edebe8",
    secondaryForeground: "#343434",
  },
  dark: {
    destructive: "#ff5451",
    destructiveForeground: "#ff726a",
    info: "#0083e0",
    infoForeground: "#51a9ff",
    success: "#35c177",
    successForeground: "#63d18f",
    matcha: "#a8d480",
    matchaForeground: "#17240c",
    mizu: "#81c7d4",
    mizuForeground: "#81c7d4",
    warning: "#f69e03",
    warningForeground: "#ffb24f",
    background: "#161616",
    foreground: "#f5f5f5",
    primary: "#f5f5f5",
    primaryForeground: "#262626",
    card: "#1b1b1b",
    input: "rgba(255, 255, 255, 0.08)",
    mutedForeground: "#818181",
    secondary: "#1f1f1f",
    secondaryForeground: "#f5f5f5",
  },
} as const;

export type MobileSurfaceTheme = (typeof mobileSurfaceThemes)[keyof typeof mobileSurfaceThemes];

export function getMobileSurfaceTheme(colorScheme: ColorSchemeName): MobileSurfaceTheme {
  return mobileSurfaceThemes[colorScheme === "dark" ? "dark" : FALLBACK_COLOR_SCHEME];
}
