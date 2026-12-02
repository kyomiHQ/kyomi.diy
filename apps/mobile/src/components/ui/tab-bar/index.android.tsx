import { useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, useSafeAreaInsets, type TextInputRef } from "nitro-ui-renderer";
import { Pressable } from "../pressable";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { useKeyboard } from "@hooks/use-keyboard";
import { CloseSearchButton, SearchButton } from "./components/search";
import { TabBarPill } from "./components/pill";
import { useAnimation } from "./hooks/use-animation";
import { usePill } from "./hooks/use-pill";
import { useSearch } from "./hooks/use-search";
import { calculateTabBarMetrics } from "./lib/geometry";
import type { TabBarProps } from "./lib/types";
/** Android retains its existing custom pill/search/pull surface; iOS uses the native SwiftUI port. */
export function TabBar({
  navigation,
  onSearchQueryChange,
  onSearchSubmit,
  onTabChange,
  state,
}: TabBarProps) {
  const insets = useSafeAreaInsets(),
    { height: keyboardHeight } = useKeyboard(),
    { width } = useWindowDimensions();
  const metrics = useMemo(() => calculateTabBarMetrics(width, "android"), [width]);
  const bottomPadding = Math.max(insets.bottom, metrics.TAB_BAR_BOTTOM_PADDING),
    bottomInset = keyboardHeight > 0 ? metrics.TAB_BAR_BOTTOM_PADDING : bottomPadding;
  const [searchQuery, setSearchQuery] = useState(""),
    input = useRef<TextInputRef | null>(null);
  const {
    activeTab,
    isSearchActive,
    pillLayout,
    pillStyle,
    searchProgress,
    setActiveTab,
    toggleSearch,
  } = useAnimation(state?.index === 1 ? 1 : 0, metrics.PILL_WIDTH, metrics.TAB_BAR_GAP);
  useEffect(() => {
    if (!isSearchActive) {
      input.current?.blur();
      void Keyboard.dismiss();
      return;
    }
    const frame = requestAnimationFrame(() => input.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [isSearchActive]);
  useEffect(() => {
    if (state && state.index !== activeTab && state.index < 2) setActiveTab(state.index);
  }, [state, activeTab, setActiveTab]);
  function handleTabPress(index: number) {
    if (index > 1) return;
    setActiveTab(index);
    onTabChange?.(index);
    if (state && navigation) {
      const route = state.routes[index];
      if (route) {
        const event = navigation.emit({
          canPreventDefault: true,
          target: route.key,
          type: "tabPress",
        });
        if (state.index !== index && !event.defaultPrevented)
          navigation.navigate(route.name, route.params);
      }
    }
  }
  function query(value: string) {
    setSearchQuery(value);
    onSearchQueryChange?.(value);
  }
  const pill = usePill(metrics.PILL_WIDTH, metrics.PILL_HEIGHT),
    search = useSearch(toggleSearch, metrics.SEARCH_BUTTON_SIZE, metrics.PILL_HEIGHT),
    close = useSearch(toggleSearch, metrics.SEARCH_BUTTON_SIZE, metrics.PILL_HEIGHT, false);
  return (
    <Pressable
      accessible={false}
      pointerEvents="box-none"
      layout={{
        alignItems: "flex-end",
        position: "absolute",
        bottom: keyboardHeight,
        paddingBottom: bottomInset,
        left: 0,
        right: 0,
        paddingHorizontal: metrics.TAB_BAR_HORIZONTAL_PADDING,
        flexDirection: "row",
        justifyContent: "center",
      }}
    >
      <TabBarPill
        activeTab={activeTab}
        onTabPress={handleTabPress}
        feedback={pill}
        searchProgress={searchProgress}
        metrics={metrics}
        pillLayout={pillLayout}
        pillStyle={pillStyle}
      />
      <SearchButton
        feedback={search}
        inputRef={input}
        isSearchActive={isSearchActive}
        onQueryChange={query}
        onQuerySubmit={onSearchSubmit}
        searchProgress={searchProgress}
        value={searchQuery}
        metrics={metrics}
      />
      <CloseSearchButton feedback={close} searchProgress={searchProgress} metrics={metrics} />
    </Pressable>
  );
}
export default TabBar;
export type { TabBarProps };
