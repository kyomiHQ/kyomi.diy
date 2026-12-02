import { View } from "nitro-ui-renderer";
import { Pressable } from "@ui/pressable";
import { Text } from "@ui/text";
// Native spinner and selectable Text retain the existing pending/error behavior.
import { ActivityIndicator } from "@ui/activity-indicator";
import { List, ROW_ICON_SIZE } from "./components/list";
import { SettingsScreenLayout } from "./components/screen-layout";
import { useLogout } from "./hooks/use-logout";
import { mobileColors } from "@/theme/colors";
import { FONT_STYLES } from "@/theme/fonts";

export function SettingsScreen() {
  const { confirmLogout, errorMessage, isLoggingOut } = useLogout();

  return (
    <SettingsScreenLayout>
      <List
        footer={
          errorMessage ? (
            <Text selectable {...FONT_STYLES.error} color={mobileColors.systemError}>
              {errorMessage}
            </Text>
          ) : null
        }
        lastGroupAction={
          <Pressable
            accessibilityLabel={isLoggingOut ? "Logging out" : "Log out"}
            accessibilityRole="button"
            accessibilityState={{ disabled: isLoggingOut }}
            pressedOpacity={0.7}
            disabled={isLoggingOut}
            onPress={confirmLogout}
            style={{ opacity: isLoggingOut ? 0.72 : 1 }}
          >
            <View
              layout={{
                minHeight: 52,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingHorizontal: 20,
                paddingVertical: 12,
              }}
            >
              {/* No icon, but its slot, so the label lines up with the rows above. */}
              <View layout={{ height: ROW_ICON_SIZE, width: ROW_ICON_SIZE }} />
              {isLoggingOut ? (
                <ActivityIndicator color={mobileColors.destructive} size={20} />
              ) : (
                <Text {...FONT_STYLES.body} color={mobileColors.destructive}>
                  Log out
                </Text>
              )}
            </View>
          </Pressable>
        }
      />
    </SettingsScreenLayout>
  );
}
