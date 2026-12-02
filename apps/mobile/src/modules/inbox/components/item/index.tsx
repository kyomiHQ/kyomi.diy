// Typography/layout mapping: https://nitro-ui.com/docs/components/text and /docs/layout.
import { View, useColorScheme } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import type { ArticleListItemDto } from "@pages/reader/schemas/article";
import { FeedFavicon } from "@modules/articles/components/feed-favicon";
import { continueReadingBadge } from "@modules/articles/lib/continue-reading";
import { feedItemTypography } from "@modules/articles/lib/layout";
import { formatArticleTimestamp } from "@modules/articles/lib/format-timestamp";
import { getFeedSourceLabel } from "@modules/articles/lib/source-label";
import { Badge } from "@ui/badge";
import { ItemToolbar } from "../toolbar/toolbar";
import { FONT_STYLES } from "@/theme/fonts";

export type ItemProps = {
  readonly item: ArticleListItemDto;
  readonly isFirst: boolean;
  readonly onPress: (item: ArticleListItemDto) => void;
  readonly onPressIn: (item: ArticleListItemDto) => void;
};

export function Item({ item, isFirst, onPress, onPressIn }: ItemProps) {
  const { width } = useWindowDimensions();
  const theme = getMobileSurfaceTheme(useColorScheme());
  const separator = useColorScheme() === "dark" ? "rgba(255,255,255,0.056)" : "rgba(0,0,0,0.056)";
  const {
    titleFontSizePx,
    titleLineHeightPx,
    summaryFontSizePx,
    summaryLineHeightPx,
    summaryMaxLines,
    metaFontSizePx,
  } = feedItemTypography;
  const sourceLabel = getFeedSourceLabel(item.link, item.feedTitle);
  const { accessibilityLabel: continueAccessibilityLabel, label: continueLabel } =
    continueReadingBadge(item);
  const continuationBadgeSize = width <= 360 ? "sm" : "lg";

  return (
    <View layout={{ position: "relative" }}>
      {!isFirst && (
        <View
          layout={{ position: "absolute", top: 0, right: 20, left: 20, height: 1 }}
          style={{ background: separator }}
        />
      )}

      <Pressable
        accessibilityRole="button"
        onPress={() => onPress(item)}
        onPressIn={() => onPressIn(item)}
      >
        <View layout={{ gap: 16, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 }}>
          <View
            layout={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <View
              layout={{ minWidth: 0, flex: 1, flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <FeedFavicon
                faviconUrl={item.feedFaviconUrl}
                feedUrl={item.feedUrl ?? item.link}
                siteUrl={item.feedSiteUrl}
                size={22}
                title={item.feedTitle}
              />
              <Text
                layout={{ flex: 1 }}
                color={theme.mutedForeground}
                style={{ opacity: 0.95 }}
                numberOfLines={1}
                {...FONT_STYLES.meta}
                fontSize={metaFontSizePx}
              >
                {sourceLabel}
              </Text>
            </View>
            <Text
              layout={{ flexShrink: 0 }}
              color={theme.mutedForeground}
              style={{ opacity: 0.8 }}
              {...FONT_STYLES.meta}
              fontSize={metaFontSizePx}
            >
              {formatArticleTimestamp(item.publishedAt)}
            </Text>
          </View>

          <Text
            color={theme.foreground}
            numberOfLines={2}
            {...FONT_STYLES.screenTitle}
            fontSize={titleFontSizePx}
            lineHeight={titleLineHeightPx}
          >
            {item.title}
          </Text>
        </View>

        <Text
          layout={{ paddingHorizontal: 20 }}
          color={theme.mutedForeground}
          style={{ opacity: 0.95 }}
          numberOfLines={summaryMaxLines}
          {...FONT_STYLES.body}
          fontSize={summaryFontSizePx}
          lineHeight={summaryLineHeightPx}
        >
          {item.summary || "No summary available."}
        </Text>
      </Pressable>

      <View
        layout={{
          marginTop: 12,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          paddingHorizontal: 20,
          paddingBottom: 16,
        }}
      >
        {continueLabel ? (
          <Badge
            accessibilityLabel={continueAccessibilityLabel ?? continueLabel}
            size={continuationBadgeSize}
            variant="matcha"
          >
            {continueLabel}
          </Badge>
        ) : null}
        <View layout={{ marginLeft: "auto", flexShrink: 0 }}>
          <ItemToolbar item={item} />
        </View>
      </View>
    </View>
  );
}
