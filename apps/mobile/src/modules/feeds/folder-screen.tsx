// Native List renderer/data keys: https://nitro-ui.com/docs/components/list.
import { useEffect, useMemo } from "react";
import {
  List,
  View,
  useColorScheme,
  useSafeAreaInsets,
  createListDataSource,
  type ListItem,
  type ListRenderers,
} from "nitro-ui-renderer";
import { Stack } from "@lib/navigation";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { EmptyStateView } from "@modules/inbox/components/empty-states";
import { FeedRow, FeedRowSkeleton } from "./components/feed-row";
import { useFolderFeeds } from "./hooks/use-folder-feeds";
import type { SubscribedFeed } from "./lib/api";
const SKELETON_TITLE_WIDTHS = ["52%", "38%", "64%", "44%", "58%", "34%"] as const;
type Rows = { feed: SubscribedFeed; skeleton: `${number}%`; empty: null };
export function FolderScreen({ folderId }: { readonly folderId: string }) {
  const { feeds, folder, isLoading, move, otherFolders, unfollow } = useFolderFeeds(folderId);
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const theme = getMobileSurfaceTheme(useColorScheme());
  const topContentInset = insets.top + 44;
  const source = useMemo(
    () =>
      createListDataSource<Rows>({
        isContentEqualByType: {
          feed: (a, b) => a.data === b.data,
          skeleton: (a, b) => a.data === b.data,
          empty: () => true,
        },
      }),
    [],
  );
  useEffect(() => {
    const rows: ListItem<Rows>[] = feeds.length
      ? feeds.map((feed) => ({ type: "feed", key: feed.feedId, data: feed }))
      : isLoading
        ? SKELETON_TITLE_WIDTHS.map((width, index) => ({
            type: "skeleton",
            key: String(index),
            data: width,
          }))
        : [{ type: "empty", key: "empty", data: null }];
    source.replaceData(rows);
  }, [source, feeds, isLoading]);
  const renderers = useMemo<ListRenderers<Rows>>(
    () => ({
      feed: ({ item }) => (
        <FeedRow
          feed={item.data}
          onMove={(folderId) => move({ feedId: item.data.feedId, folderId })}
          onUnfollow={() => unfollow(item.data.feedId)}
          otherFolders={otherFolders}
        />
      ),
      skeleton: ({ item }) => <FeedRowSkeleton titleWidth={item.data} />,
      empty: () => (
        <EmptyStateView height={height} topContentInset={topContentInset} variant="folder-empty" />
      ),
    }),
    [height, topContentInset, move, unfollow, otherFolders],
  );
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <Stack.Screen options={{ title: folder?.name ?? "Folder" }} />
      <List
        dataSource={source}
        renderers={renderers}
        estimatedItemSize={56}
        contentPadding={{ top: insets.top, bottom: insets.bottom + 16 }}
      />
    </View>
  );
}
