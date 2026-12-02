import { useEffect, useRef } from "react";
import { View, useColorScheme } from "nitro-ui-renderer";
import type { PagesInteractionView } from "@pages/mobile-platform";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import { nativePlatform } from "@lib/platform";
import { DotGridIcon } from "@/components/icons";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { FeedFavicon } from "@modules/articles/components/feed-favicon";
import { Skeleton } from "@ui/skeleton";
import type { Folder, SubscribedFeed } from "../lib/api";
const REMOVE_ACTION = "remove",
  UNFOLLOW_ACTION = "unfollow",
  MOVE_PREFIX = "move:";
type FeedRowProps = {
  readonly feed: SubscribedFeed;
  readonly otherFolders: readonly Folder[];
  readonly onMove: (folderId: string | null) => void;
  readonly onUnfollow: () => void;
};
export function FeedRow({ feed, onMove, onUnfollow, otherFolders }: FeedRowProps) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  const title = feed.customTitle ?? feed.title;
  const trigger = useRef<PagesInteractionView | null>(null);
  const menu = useRef<ReturnType<typeof nativePlatform.showMenu> | undefined>(undefined);
  useEffect(() => () => menu.current?.remove(), []);
  const showMenu = () => {
    if (!trigger.current) return;
    menu.current?.remove();
    menu.current = nativePlatform.showMenu(
      trigger.current,
      [
        { id: REMOVE_ACTION, icon: "folder.badge.minus", title: "Remove from folder" },
        {
          id: "move",
          icon: "folder",
          title: "Move to…",
          disabled: otherFolders.length === 0,
          children: otherFolders.map((folder) => ({
            id: `${MOVE_PREFIX}${folder.id}`,
            title: folder.name,
          })),
        },
        { id: UNFOLLOW_ACTION, icon: "minus.circle", title: "Unfollow", destructive: true },
      ],
      (event) => {
        if (event === REMOVE_ACTION) onMove(null);
        else if (event === UNFOLLOW_ACTION) onUnfollow();
        else if (event.startsWith(MOVE_PREFIX)) onMove(event.slice(MOVE_PREFIX.length));
      },
    );
  };
  return (
    <View
      layout={{
        minHeight: 56,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 8,
      }}
    >
      <FeedFavicon
        faviconUrl={feed.faviconUrl}
        feedUrl={feed.url}
        siteUrl={feed.link}
        size={32}
        title={title}
      />
      <Text
        {...FONT_STYLES.bodyMediumMedium}
        color={theme.foreground}
        numberOfLines={1}
        layout={{ minWidth: 0, flex: 1 }}
      >
        {title}
      </Text>
      <Pressable
        ref={trigger}
        accessibilityLabel={`Actions for ${title}`}
        accessibilityRole="button"
        onPress={showMenu}
        layout={{ width: 38, height: 38, alignItems: "center", justifyContent: "center" }}
      >
        <DotGridIcon size={18} />
      </Pressable>
    </View>
  );
}
export function FeedRowSkeleton({ titleWidth }: { readonly titleWidth: `${number}%` }) {
  return (
    <View
      layout={{
        minHeight: 56,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 8,
      }}
    >
      <Skeleton height={32} radius={8} width={32} />
      <View layout={{ minWidth: 0, flex: 1 }}>
        <Skeleton height={16} radius={4} width={titleWidth} />
      </View>
      <Skeleton height={38} radius="round" width={38} />
    </View>
  );
}
