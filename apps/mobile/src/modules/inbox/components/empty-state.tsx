// Layout/Text args mapped from https://nitro-ui.com/docs/layout and /docs/components/text.
import type { ReactNode } from "react";
import { Text, View, useColorScheme, useSafeAreaInsets } from "nitro-ui-renderer";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { getTabBarOcclusionHeight } from "@ui/tab-bar/lib/styles";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";

const EMPTY_HORIZONTAL_INSET_RATIO = 22 / 390;
type EmptyStateProps = {
  asset: ReactNode;
  description: ReactNode;
  header: string;
  height: number;
  topContentInset: number;
};
export function EmptyState({
  asset,
  description,
  header,
  height,
  topContentInset,
}: EmptyStateProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = getMobileSurfaceTheme(useColorScheme());
  const horizontalInset = width * EMPTY_HORIZONTAL_INSET_RATIO;
  const contentWidth = Math.max(0, width - horizontalInset * 2);
  const availableHeight = Math.max(0, height - topContentInset - getTabBarOcclusionHeight(insets));
  return (
    <View
      layout={{
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        height: availableHeight,
        paddingHorizontal: horizontalInset,
      }}
    >
      {asset}
      <View layout={{ alignItems: "center", gap: 8, width: contentWidth }}>
        <Text
          {...FONT_STYLES.screenTitle}
          color={theme.foreground}
          textAlign="center"
          numberOfLines={1}
        >
          {header}
        </Text>
        {typeof description === "string" || typeof description === "number" ? (
          <Text {...FONT_STYLES.bodyMediumMedium} color={theme.mutedForeground} textAlign="center">
            {String(description)}
          </Text>
        ) : (
          description
        )}
      </View>
    </View>
  );
}
