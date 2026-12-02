// Appearance override uses "auto" for the system: NitroUIRenderer/Appearance.ts (0.2.1).
import { Appearance } from "nitro-ui-renderer";
import { createAppStorage } from "@lib/storage";

export type ThemeMode = "system" | "light" | "dark";

const THEME_MODE_KEY = "mode";
const appearanceStorage = createAppStorage("appearance");

export function readThemeMode(): ThemeMode {
  const stored = appearanceStorage.getString(THEME_MODE_KEY);
  return stored === "light" || stored === "dark" ? stored : "system";
}

export function saveThemeMode(mode: ThemeMode) {
  appearanceStorage.set(THEME_MODE_KEY, mode);
}

export function applyThemeMode(mode: ThemeMode) {
  Appearance.setColorScheme(mode === "system" ? "auto" : mode);
}

/** Apply the saved mode once at startup, before the first screen renders. */
export function restoreThemeMode() {
  applyThemeMode(readThemeMode());
}
