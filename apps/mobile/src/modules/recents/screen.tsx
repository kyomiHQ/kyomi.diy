import { useCallback, useEffect, useRef } from "react";
import { Platform } from "nitro-ui-core";
import { useSafeAreaInsets } from "nitro-ui-renderer";
import { useScrollState } from "@ui/header/scroll";
import { CollapsingHeader, COMPACT_NAV_HEIGHT } from "@ui/header";
import { ScrollHeaderLayout } from "./components/scroll-layout";
import { RecentList } from "./components/list";
import type { RecentRange } from "./lib/range";
type RecentsScreenProps = {
  readonly range?: RecentRange;
  readonly showHeader?: boolean;
  readonly title?: string;
};
export function RecentsScreen({
  range,
  showHeader = true,
  title = "Inbox",
}: RecentsScreenProps = {}) {
  const insets = useSafeAreaInsets();
  const headerHeight = showHeader ? insets.top + COMPACT_NAV_HEIGHT : 0;
  const contentInsetTop = Platform.OS === "ios" ? headerHeight : 0;
  const scrollY = useScrollState(-contentInsetTop);
  const interacted = useRef(contentInsetTop === 0);
  const headerScrollY = useScrollState(0);
  const updateHeader = useCallback(
    () =>
      headerScrollY.set(
        contentInsetTop > 0 && !interacted.current
          ? 0
          : Math.max(0, scrollY.get() + contentInsetTop),
      ),
    [contentInsetTop, headerScrollY, scrollY],
  );
  useEffect(() => scrollY.subscribe(updateHeader), [scrollY, updateHeader]);
  const handleScrollBeginDrag = useCallback(() => {
    interacted.current = true;
    updateHeader();
  }, [updateHeader]);
  const handleScrollReset = useCallback(() => {
    interacted.current = contentInsetTop === 0;
    headerScrollY.set(0);
  }, [contentInsetTop, headerScrollY]);
  return (
    <ScrollHeaderLayout
      header={showHeader ? <CollapsingHeader scrollY={headerScrollY} title={title} /> : <></>}
      scrollY={headerScrollY}
      title={title}
    >
      {() => (
        <RecentList
          headerHeight={headerHeight}
          onScrollBeginDrag={handleScrollBeginDrag}
          onScrollReset={handleScrollReset}
          range={range}
          scrollY={scrollY}
        />
      )}
    </ScrollHeaderLayout>
  );
}
