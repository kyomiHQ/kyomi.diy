import { router, Stack } from "@lib/navigation";
import { View } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { FONT_STYLES } from "@/theme/fonts";
import { useTheme } from "@ui/liquid-glass/hooks/use-theme";
import { SettingsScreen } from "@modules/settings/screen";

const TOOLBAR_TITLE_WIDTH = 200;
const TOOLBAR_TITLE_HEIGHT = 36;

export default function SettingsRoute() {
  const { colors } = useTheme();

  return (
    <>
      <SettingsScreen />
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.View hidesSharedBackground>
          <View
            layout={{
              height: TOOLBAR_TITLE_HEIGHT,
              justifyContent: "center",
              width: TOOLBAR_TITLE_WIDTH,
            }}
          >
            <Text {...FONT_STYLES.toolbarTitle} color={colors.foreground} tracking={-0.3}>
              Settings
            </Text>
          </View>
        </Stack.Toolbar.View>
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="Close settings"
          icon="xmark"
          onPress={() => router.dismiss()}
          tintColor={colors.foreground}
        />
      </Stack.Toolbar>
    </>
  );
}
