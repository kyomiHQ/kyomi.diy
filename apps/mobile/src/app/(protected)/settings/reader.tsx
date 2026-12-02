import { useColorScheme, View } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { SettingsDetailToolbar } from "@modules/settings/components/detail-toolbar";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";

export default function ReaderRoute() {
  const theme = getMobileSurfaceTheme(useColorScheme());

  return (
    <>
      <View
        layout={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          paddingHorizontal: 32,
        }}
        style={{ background: theme.background }}
      >
        <Text {...FONT_STYLES.sectionTitle} color={theme.foreground} textAlign="center">
          Reader
        </Text>
        <Text {...FONT_STYLES.bodyLarge} color={theme.mutedForeground} textAlign="center">
          Customize typography, layout, and reading behavior.
        </Text>
      </View>
      <SettingsDetailToolbar title="Reader" />
    </>
  );
}
