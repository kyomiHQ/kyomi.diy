// Preserve existing preview geometry as bundled SVGs: https://nitro-ui.com/docs/components/image.
// generate-previews.cjs extracts the original ThemePreview function and serializes all three modes.
import { useEffect, useState } from "react";
import { Image, useColorScheme, View } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
// Native glyph view preserves the existing platform symbol and weight.
import { SymbolView } from "@ui/symbol";
import { FONT_STYLES } from "@/theme/fonts";
import { applyThemeMode, readThemeMode, saveThemeMode, type ThemeMode } from "@/theme/mode";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { SettingsSection } from "./section";
import systemPreview from "./assets/theme-system.svg";
import lightPreview from "./assets/theme-light.svg";
import darkPreview from "./assets/theme-dark.svg";
const PREVIEWS = { system: systemPreview, light: lightPreview, dark: darkPreview };
const THEME_OPTIONS = [
  { description: "Use device settings", label: "System", mode: "system" },
  { description: "Always use light mode.", label: "Light", mode: "light" },
  { description: "Always use dark mode.", label: "Dark", mode: "dark" },
] as const;
export function AppearanceSection() {
  const colorScheme = useColorScheme();
  const theme = getMobileSurfaceTheme(colorScheme === "dark" ? "dark" : "light");
  const [mode, setMode] = useState<ThemeMode>(() => readThemeMode());
  useEffect(() => {
    applyThemeMode(mode);
  }, [mode]);
  return (
    <SettingsSection description="Customize how the app looks" header="Appearance">
      <View layout={{ gap: 12 }}>
        {THEME_OPTIONS.map((option) => {
          const isSelected = option.mode === mode;
          return (
            <Pressable
              key={option.mode}
              accessibilityLabel={`${option.label}: ${option.description}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                saveThemeMode(option.mode);
                setMode(option.mode);
              }}
              pressedOpacity={0.78}
              style={{ background: theme.card, cornerCurve: "continuous", cornerRadius: 24 }}
            >
              <View
                layout={{
                  minHeight: 96,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 16,
                  padding: 12,
                }}
              >
                <View
                  layout={{ width: 72, aspectRatio: 88 / 70, overflow: "hidden" }}
                  style={{ cornerRadius: 8 }}
                >
                  <Image
                    image={PREVIEWS[option.mode]}
                    resizeMode="contain"
                    layout={{ width: "100%", height: "100%" }}
                  />
                </View>
                <View layout={{ minWidth: 0, flex: 1, gap: 4 }}>
                  <Text {...FONT_STYLES.compactTitle} color={theme.foreground}>
                    {option.label}
                  </Text>
                  <Text {...FONT_STYLES.bodyMedium} color={theme.mutedForeground}>
                    {option.description}
                  </Text>
                </View>
                {isSelected ? (
                  <SymbolView
                    accessibilityElementsHidden
                    name={{ android: "check", ios: "checkmark", web: "check" }}
                    size={20}
                    tintColor={theme.foreground}
                    weight="semibold"
                  />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </SettingsSection>
  );
}
