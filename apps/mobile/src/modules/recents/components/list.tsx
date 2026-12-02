// https://nitro-ui.com/docs/components/list — stable source, typed recycling pools, explicit padding.
// Scroll/reset/drag callbacks use the app-owned native observer because List has no onScroll/ref API.
import {
  List,
  View,
  createListDataSource,
  useColorScheme,
  useSafeAreaInsets,
  type ListItem,
  type ListRenderers,
  type ViewRef,
} from "nitro-ui-renderer";
import { Platform } from "nitro-ui-core";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { router, useFocusEffect } from "@lib/navigation";
import { nativePlatform } from "@lib/platform";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import type { ScrollState } from "@ui/header/scroll";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { getTabBarOcclusionHeight } from "@ui/tab-bar/lib/styles";
import {
  useOptionalTabBarMinimize,
  useTabBarMinimizeNativeScroll,
} from "@ui/tab-bar/hooks/use-minimize";
import { FeedFavicon } from "@modules/articles/components/feed-favicon";
import { feedItemTypography } from "@modules/articles/lib/layout";
import { formatArticleTimestamp } from "@modules/articles/lib/format-timestamp";
import { FONT_STYLES } from "@/theme/fonts";
import { getFeedSourceLabel } from "@modules/articles/lib/source-label";
import type { RecentArticle } from "../lib/history";
import { getRecentHistoryInitialOffset } from "../lib/scroll-position";
import { filterRecentArticles, type RecentRange } from "../lib/range";
import { useRecentArticles } from "../lib/store";
import { RecentHistoryEmptyState } from "./empty-state";
const ESTIMATED_ROW_SIZE = 116;
type Rows = { article: { article: RecentArticle; first: boolean }; empty: null };
type RecentListProps = {
  headerHeight: number;
  onScrollBeginDrag: () => void;
  onScrollReset: () => void;
  range?: RecentRange;
  scrollY: ScrollState;
};
export function RecentList({
  headerHeight,
  onScrollBeginDrag,
  onScrollReset,
  range = "all",
  scrollY,
}: RecentListProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const allArticles = useRecentArticles();
  const articles = useMemo(() => filterRecentArticles(allArticles, range), [allArticles, range]);
  const isIOS = Platform.OS === "ios";
  const insetsAutomatically = isIOS && headerHeight === 0;
  const bottomReserve = headerHeight === 0 ? insets.bottom : getTabBarOcclusionHeight(insets);
  const paddingTop = insetsAutomatically ? insets.top : headerHeight;
  const initialScrollOffset = getRecentHistoryInitialOffset(headerHeight, isIOS);
  const host = useRef<ViewRef | null>(null);
  const dragging = useRef(false);
  const resetTabBarMinimize = useOptionalTabBarMinimize()?.reset;
  // Native Nitro List uses padding rather than RN contentInset. Preserve the original logical
  // negative resting offset consumed by header/minimize code while raw native offset rests at zero.
  const onScroll = useTabBarMinimizeNativeScroll(scrollY, { offset: initialScrollOffset });
  const source = useMemo(
    () =>
      createListDataSource<Rows>({
        isContentEqualByType: {
          article: (a, b) => a.data.article === b.data.article && a.data.first === b.data.first,
          empty: () => true,
        },
      }),
    [],
  );
  useEffect(() => {
    const rows: ListItem<Rows>[] = articles.length
      ? articles.map((article, index) => ({
          type: "article",
          key: article.id,
          data: { article, first: index === 0 },
        }))
      : [
          {
            type: "empty",
            key: "empty",
            data: null,
            height: Math.max(0, height - paddingTop - bottomReserve),
          },
        ];
    source.replaceData(rows);
  }, [source, articles, height, paddingTop, bottomReserve]);
  useEffect(() => {
    if (!host.current) return;
    nativePlatform.configureScroll(host.current, {
      insetAdjustment: "never",
      indicatorInsets: { top: headerHeight, bottom: bottomReserve },
    });
    const subscription = nativePlatform.observeScroll(host.current, (event) => {
      if (event.dragging && !dragging.current) onScrollBeginDrag();
      dragging.current = event.dragging;
      onScroll(event);
    });
    return () => subscription.remove();
  }, [onScroll, onScrollBeginDrag, headerHeight, bottomReserve]);
  useFocusEffect(
    useCallback(() => {
      onScrollReset();
      resetTabBarMinimize?.();
      if (insetsAutomatically) return;
      scrollY.set(initialScrollOffset);
      if (host.current) nativePlatform.scrollTo(host.current, 0, false);
    }, [initialScrollOffset, insetsAutomatically, onScrollReset, resetTabBarMinimize, scrollY]),
  );
  const renderers = useMemo<ListRenderers<Rows>>(
    () => ({
      article: ({ item }) => (
        <RecentHistoryItem article={item.data.article} isFirst={item.data.first} />
      ),
      empty: () => <RecentHistoryEmptyState />,
    }),
    [],
  );
  return (
    <View ref={host} layout={{ flex: 1 }}>
      <List
        dataSource={source}
        renderers={renderers}
        estimatedItemSize={ESTIMATED_ROW_SIZE}
        contentPadding={{ top: paddingTop, bottom: bottomReserve }}
      />
    </View>
  );
}
function RecentHistoryItem({ article, isFirst }: { article: RecentArticle; isFirst: boolean }) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  const separator = useColorScheme() === "dark" ? "rgba(255,255,255,0.056)" : "rgba(0,0,0,0.056)";
  const { metaFontSizePx, titleFontSizePx, titleLineHeightPx } = feedItemTypography;
  const sourceLabel = getFeedSourceLabel(article.link, article.feedTitle);
  const viewedLabel = `Viewed ${formatArticleTimestamp(article.viewedAt)}`;
  return (
    <View layout={{ position: "relative" }}>
      {!isFirst ? (
        <View
          layout={{ position: "absolute", top: 0, right: 20, left: 20, height: 1 }}
          style={{ background: separator }}
        />
      ) : null}
      <Pressable
        accessibilityLabel={`${article.title}. ${viewedLabel}`}
        accessibilityRole="button"
        pressedOpacity={0.7}
        onPress={() =>
          router.push({
            pathname: "/(protected)/(tabs)/(inbox)/[article]",
            params: { article: article.id },
          })
        }
      >
        <View layout={{ gap: 12, paddingHorizontal: 20, paddingVertical: 20 }}>
          <View layout={{ minWidth: 0, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <FeedFavicon
              faviconUrl={article.feedFaviconUrl}
              feedUrl={article.feedUrl ?? article.link}
              siteUrl={article.feedSiteUrl}
              size={22}
              title={article.feedTitle}
            />
            <Text
              {...FONT_STYLES.meta}
              fontSize={metaFontSizePx}
              color={theme.mutedForeground}
              style={{ opacity: 0.95 }}
              layout={{ minWidth: 0, flex: 1 }}
              numberOfLines={1}
            >
              {sourceLabel}
            </Text>
          </View>
          <Text
            {...FONT_STYLES.screenTitle}
            fontSize={titleFontSizePx}
            lineHeight={titleLineHeightPx}
            color={theme.foreground}
            numberOfLines={2}
          >
            {article.title}
          </Text>
          <Text
            {...FONT_STYLES.meta}
            fontSize={metaFontSizePx}
            color={theme.mutedForeground}
            style={{ opacity: 0.8 }}
          >
            {viewedLabel}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}
