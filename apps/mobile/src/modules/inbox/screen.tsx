import { router } from "@lib/navigation";
import { nativePlatform } from "@lib/platform";
import { useEffect, useRef, useState } from "react";
import { Platform } from "nitro-ui-core";
import { View, useColorScheme, useSafeAreaInsets, type ViewRef } from "nitro-ui-renderer";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { useScrollState } from "@ui/header/scroll";
import { Text } from "@ui/text";
import { Badge } from "@ui/badge";
import { SymbolView } from "@ui/symbol";
import { IconMenuView, type IconMenuItem } from "../../../modules/tab-bar";
import { toTabBarIcon } from "@/components/ui/tab-bar/lib/icon";
import {
  BookmarkNativeIcon,
  CircleDashedNativeIcon,
  LayoutAlignBottomNativeIcon,
} from "@pages/ui/icons/blode-native";
import { FilterIcon } from "@/components/icons/filter";
import { CollapsingHeader, HeaderActionButton, COMPACT_NAV_HEIGHT } from "@ui/header";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { FONT_STYLES } from "@/theme/fonts";
import type { InboxFilter } from "./model";
import { EmptyStateView, type EmptyStateVariant } from "./components/empty-states";
import { List } from "./components/list";
import type { ArticleScope } from "./hooks/use-articles";
import { useSubscribedFeeds } from "./hooks/use-feeds";
const FILTER_MENU: readonly (Pick<IconMenuItem, "icon" | "title"> & { id: InboxFilter })[] = [
  { icon: toTabBarIcon(LayoutAlignBottomNativeIcon), id: "all", title: "All" },
  { icon: toTabBarIcon(CircleDashedNativeIcon), id: "unread", title: "Unread" },
  { icon: toTabBarIcon(BookmarkNativeIcon), id: "saved", title: "Saved" },
];
type HeaderActionsProps = {
  filter: InboxFilter;
  onFilterChange: (filter: InboxFilter) => void;
  foreground: string;
};
function IosHeaderActions({ filter, onFilterChange, foreground }: HeaderActionsProps) {
  return (
    <>
      <IconMenuView
        accessibilityLabel="Sources and filters"
        symbol="line.3.horizontal.decrease"
        items={FILTER_MENU.map((item) => ({ ...item, checked: filter === item.id }))}
        onSelect={({ nativeEvent }: { nativeEvent: { id: string } }) => {
          const id = nativeEvent.id;
          if (id === "all" || id === "unread" || id === "saved") onFilterChange(id);
        }}
        layout={{ width: 38, height: 38 }}
        tintColor={foreground}
      />
      <HeaderActionButton
        label="Settings"
        onPress={() => router.push("/(protected)/settings")}
        icon={
          <SymbolView
            accessibilityElementsHidden
            name={{ android: "settings", ios: "gearshape", web: "settings" }}
            size={18}
            tintColor={foreground}
            weight="regular"
          />
        }
      />
    </>
  );
}
function AndroidHeaderActions({ filter, onFilterChange, foreground }: HeaderActionsProps) {
  const trigger = useRef<ViewRef | null>(null);
  const menu = useRef<ReturnType<typeof nativePlatform.showMenu> | undefined>(undefined);
  useEffect(() => () => menu.current?.remove(), []);
  const showFilters = () => {
    if (!trigger.current) return;
    menu.current?.remove();
    menu.current = nativePlatform.showMenu(
      trigger.current,
      FILTER_MENU.map((item) => ({ id: item.id, title: item.title, checked: filter === item.id })),
      (id) => {
        if (id === "all" || id === "unread" || id === "saved") onFilterChange(id);
      },
    );
  };
  return (
    <>
      <View ref={trigger} layout={{ width: 38, height: 38 }}>
        <HeaderActionButton
          icon={<FilterIcon color={foreground} size={18} />}
          label="Filters"
          onPress={showFilters}
        />
      </View>
      <HeaderActionButton
        icon={
          <SymbolView
            accessibilityElementsHidden
            name={{ android: "settings", ios: "gearshape", web: "settings" }}
            size={18}
            tintColor={foreground}
            weight="regular"
          />
        }
        label="Settings"
        onPress={() => router.push("/(protected)/settings")}
      />
    </>
  );
}
function emptyVariant(
  hasNoSubscribedFeeds: boolean,
  scope: ArticleScope,
  filter: InboxFilter,
): EmptyStateVariant {
  if (hasNoSubscribedFeeds) return "sources-none";
  if (filter === "saved") return "saved";
  if (filter === "unread") return "unread-caught-up";
  return scope === "explore" ? "all-feeds" : "my-feed";
}
function ExploreHint() {
  const theme = getMobileSurfaceTheme(useColorScheme());
  return (
    <View
      layout={{
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        gap: 4,
      }}
    >
      <Text {...FONT_STYLES.bodyMediumMedium} color={theme.mutedForeground} textAlign="center">
        Add a new feed or check out
      </Text>
      <Badge size="default" style={{ translateY: 3 }} variant="secondary">
        Explore
      </Badge>
      <Text {...FONT_STYLES.bodyMediumMedium} color={theme.mutedForeground} textAlign="center">
        to get started.
      </Text>
    </View>
  );
}
export function InboxScreen({
  scope = "subscribed",
  title,
}: {
  scope?: ArticleScope;
  title?: string;
}) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollY = useScrollState(0);
  const topContentInset = insets.top + COMPACT_NAV_HEIGHT + 14;
  const subscribedFeeds = useSubscribedFeeds(scope === "subscribed");
  const screenTitle = title ?? (scope === "explore" ? "Explore" : "My Feeds");
  const hasNoSubscribedFeeds =
    scope === "subscribed" &&
    !subscribedFeeds.isLoading &&
    !subscribedFeeds.isError &&
    subscribedFeeds.count === 0;
  const [filter, setFilter] = useState<InboxFilter>("all");
  const headerActions =
    Platform.OS === "ios" ? (
      <IosHeaderActions filter={filter} foreground={theme.foreground} onFilterChange={setFilter} />
    ) : (
      <AndroidHeaderActions
        filter={filter}
        foreground={theme.foreground}
        onFilterChange={setFilter}
      />
    );
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <List
        filter={filter}
        ListEmptyComponent={
          <EmptyStateView
            description={hasNoSubscribedFeeds ? <ExploreHint /> : undefined}
            height={height}
            topContentInset={topContentInset}
            variant={emptyVariant(hasNoSubscribedFeeds, scope, filter)}
          />
        }
        scope={scope}
        scrollY={scrollY}
        topContentInset={topContentInset}
      />
      <CollapsingHeader actions={headerActions} scrollY={scrollY} title={screenTitle} />
    </View>
  );
}
