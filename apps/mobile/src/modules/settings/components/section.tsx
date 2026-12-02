// Text typography and View layout mapping: https://nitro-ui.com/docs/components/text
import type { PropsWithChildren } from "react";
import { Text, View, useColorScheme } from "nitro-ui-renderer";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";

type SettingsSectionProps = PropsWithChildren<{ description?: string; header: string }>;
export function SettingsSection({ children, description, header }: SettingsSectionProps) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  return (
    <View layout={{ gap: 12 }}>
      <View layout={{ gap: 4, paddingHorizontal: 20 }}>
        <Text {...FONT_STYLES.compactTitle} color={theme.foreground}>
          {header}
        </Text>
        {description ? (
          <Text {...FONT_STYLES.bodyMediumMedium} color={theme.mutedForeground}>
            {description}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}
