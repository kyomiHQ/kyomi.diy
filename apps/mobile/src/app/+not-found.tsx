import { View, useColorScheme } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import { router } from "@lib/navigation";
import { FONT_STYLES } from "@/theme/fonts";
import { mobileColors } from "@/theme/colors";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
export default function NotFoundScreen() {
  const theme = getMobileSurfaceTheme(useColorScheme());
  return (
    <View
      layout={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}
      style={{ background: theme.background }}
    >
      <Text {...FONT_STYLES.screenTitle} color={theme.foreground}>
        This screen doesn't exist.
      </Text>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Go home"
        onPress={() => router.push("/")}
        layout={{ marginTop: 12 }}
      >
        <Text {...FONT_STYLES.bodyMedium} color={mobileColors.matcha}>
          Go home
        </Text>
      </Pressable>
    </View>
  );
}
