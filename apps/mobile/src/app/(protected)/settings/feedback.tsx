import { useColorScheme, View } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { SettingsDetailToolbar } from "@modules/settings/components/detail-toolbar";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";

export default function FeedbackRoute() {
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
          Feedback
        </Text>
        <Text {...FONT_STYLES.bodyLarge} color={theme.mutedForeground} textAlign="center">
          Send feedback or report an issue with the app.
        </Text>
      </View>
      <SettingsDetailToolbar title="Feedback" />
    </>
  );
}
