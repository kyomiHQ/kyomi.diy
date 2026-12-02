// List data source/recycling/refresh API: https://nitro-ui.com/docs/components/list
// Scroll events are the app-owned native observer: stock List has no onScroll/ref prop.
import {
  List as NativeList,
  View,
  createListDataSource,
  useSafeAreaInsets,
  type ListItem,
  type ListRenderers,
  type ViewRef,
} from "nitro-ui-renderer";
import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { nativePlatform } from "@lib/platform";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { router } from "@lib/navigation";
import { COMPACT_NAV_HEIGHT } from "@ui/header";
import type { ScrollState } from "@ui/header/scroll";
import type { InboxFilter } from "../../model";
import { getTabBarOcclusionHeight } from "@ui/tab-bar/lib/styles";
import { useTabBarMinimizeScroll } from "@ui/tab-bar/hooks/use-minimize";
import { type ArticleScope, useArticles } from "@modules/inbox/hooks/use-articles";
import type { ArticleListItemDto } from "@pages/reader/schemas/article";
import { useEmptyPage } from "@modules/inbox/hooks/use-empty-page";
import { usePullToRefresh } from "@modules/inbox/hooks/use-pull-to-refresh";
import { prefetchReaderArticle } from "@modules/articles/lib/requests";
import { Item } from "../item";
import { ESTIMATED_ROW_SIZE, ListSkeleton } from "./skeleton";
const NEAR_END_THRESHOLD = 0.5;
type Rows = {
  article: { article: ArticleListItemDto; first: boolean };
  header: ReactElement;
  empty: ReactElement;
};
type ListProps = {
  ListEmptyComponent: ReactElement;
  ListHeaderComponent?: ReactElement | null;
  filter: InboxFilter;
  scope: ArticleScope;
  scrollY: ScrollState;
  topContentInset?: number;
};
export function List({
  ListEmptyComponent,
  ListHeaderComponent,
  filter,
  scope,
  scrollY,
  topContentInset = 0,
}: ListProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const bottom = getTabBarOcclusionHeight(insets);
  const headerHeight = insets.top + COMPACT_NAV_HEIGHT;
  const contentTopInset = Math.max(0, topContentInset - headerHeight);
  const emptyMinimumHeight = Math.max(0, height - headerHeight - contentTopInset - bottom);
  const {
    items,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
    isError,
    pageCount,
  } = useArticles(scope);
  const pullToRefresh = usePullToRefresh(refetch);
  const visibleItems = useMemo(
    () =>
      filter === "unread"
        ? items.filter((item) => !item.isRead)
        : filter === "saved"
          ? items.filter((item) => item.isSaved)
          : items,
    [items, filter],
  );
  const onScroll = useTabBarMinimizeScroll(scrollY);
  const host = useRef<ViewRef | null>(null);
  const pendingPage = useRef(false);
  const source = useMemo(
    () =>
      createListDataSource<Rows>({
        isContentEqualByType: {
          article: (a, b) => a.data.article === b.data.article && a.data.first === b.data.first,
          header: (a, b) => a.data === b.data,
          empty: (a, b) => a.data === b.data,
        },
      }),
    [],
  );
  useEmptyPage(visibleItems.length, {
    hasNextPage,
    isLoading,
    isFetchingNextPage,
    isRefetching,
    isError,
    pageCount,
    fetchNextPage,
  });
  useEffect(() => {
    const rows: ListItem<Rows>[] = [];
    if (ListHeaderComponent)
      rows.push({ type: "header", key: "header", data: ListHeaderComponent });
    if (visibleItems.length === 0)
      rows.push({ type: "empty", key: "empty", data: ListEmptyComponent });
    else
      visibleItems.forEach((article, index) =>
        rows.push({ type: "article", key: article.id, data: { article, first: index === 0 } }),
      );
    source.replaceData(rows);
  }, [source, visibleItems, ListHeaderComponent, ListEmptyComponent]);
  useEffect(() => {
    if (isLoading || !host.current) return;
    nativePlatform.configureScroll(host.current, {
      insetAdjustment: "never",
      indicatorInsets: { top: 0, bottom },
    });
    const subscription = nativePlatform.observeScroll(host.current, (event) => {
      onScroll(event);
      if (
        event.maxY - event.y <= event.viewportHeight * NEAR_END_THRESHOLD &&
        hasNextPage &&
        !isFetchingNextPage &&
        !isRefetching &&
        !pendingPage.current
      ) {
        pendingPage.current = true;
        void fetchNextPage({ cancelRefetch: false }).finally(() => {
          pendingPage.current = false;
        });
      }
    });
    return () => subscription.remove();
  }, [isLoading, onScroll, hasNextPage, isFetchingNextPage, isRefetching, fetchNextPage, bottom]);
  const renderers = useMemo<ListRenderers<Rows>>(
    () => ({
      header: ({ item }) => item.data,
      empty: ({ item }) => <View layout={{ minHeight: emptyMinimumHeight }}>{item.data}</View>,
      article: ({ item }) => (
        <Item
          isFirst={item.data.first}
          item={item.data.article}
          onPress={(article) =>
            router.push({
              pathname: "/(protected)/(tabs)/(inbox)/[article]",
              params: { article: article.id },
            })
          }
          onPressIn={(article) => prefetchReaderArticle(article.id)}
        />
      ),
    }),
    [emptyMinimumHeight],
  );
  if (isLoading)
    return (
      <ListSkeleton
        ListHeaderComponent={ListHeaderComponent}
        tabBarOcclusionHeight={bottom}
        topContentInset={topContentInset}
      />
    );
  return (
    <View ref={host} layout={{ flex: 1, marginTop: headerHeight, overflow: "visible" }}>
      <NativeList
        dataSource={source}
        renderers={renderers}
        estimatedItemSize={ESTIMATED_ROW_SIZE}
        contentPadding={{ top: contentTopInset, bottom }}
        refreshControl={pullToRefresh}
        layout={{ flex: 1, overflow: "visible" }}
      />
    </View>
  );
}
