// Typography/layout: https://nitro-ui.com/docs/layout and /docs/components/text
import { Text, View, useColorScheme } from "nitro-ui-renderer";
import { EmptyStateIcon } from "@/components/icons/empty-state";
import { EMPTY_STATES } from "@modules/inbox/components/empty-states";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";

export function RecentHistoryEmptyState() {
  const theme = getMobileSurfaceTheme(useColorScheme());
  return (
    <View
      layout={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        paddingBottom: 96,
        paddingHorizontal: 32,
      }}
    >
      <EmptyStateIcon scene="recents" size={176} />
      <Text {...FONT_STYLES.bodyMediumMedium} color={theme.mutedForeground} textAlign="center">
        {EMPTY_STATES.recents.description}
      </Text>
    </View>
  );
}
