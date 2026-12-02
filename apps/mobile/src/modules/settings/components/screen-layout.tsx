// View layout/paint mapping: https://nitro-ui.com/docs/components/view
import type { PropsWithChildren } from "react";
import { View, useColorScheme } from "nitro-ui-renderer";
import { getMobileSurfaceTheme } from "@/theme/surfaces";

/** Background boundary; the native settings list owns scrolling. */
export function SettingsScreenLayout({ children }: PropsWithChildren) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      {children}
    </View>
  );
}
