import { useRef, type ReactNode, type RefObject } from "react";
import { View, useColorScheme, useSafeAreaInsets } from "nitro-ui-renderer";
import type { ScrollState } from "@ui/header/scroll";
import { Header, TITLE_CONTENT_HEIGHT } from "@ui/header";
import { BlurTarget, type BlurTargetRef } from "@ui/liquid-glass/blur";
import { HeaderSurface } from "@ui/header/surface";
import { getMobileSurfaceTheme } from "@/theme/surfaces";

type ScrollHeaderLayoutProps = {
  title: string;
  /**
   * Driven by the consuming screen so the material stays synced to whatever
   * scrollable it owns (a plain ScrollView, a LegendList with a top inset, …).
   */
  scrollY: ScrollState;
  /** Total header height including the safe-area inset, for content padding. */
  children: (args: {
    blurTarget: RefObject<BlurTargetRef | null>;
    headerHeight: number;
  }) => ReactNode;
  /** Optional header supplied by the owning screen. */
  header?: ReactNode;
};

/**
 * Shared chrome for a scroll-linked material header: the blur target, the
 * floating HeaderSurface, and the safe-area geometry. The screen owns its
 * scroll model via `scrollY`.
 */
export function ScrollHeaderLayout({ children, header, scrollY, title }: ScrollHeaderLayoutProps) {
  const insets = useSafeAreaInsets();
  const theme = getMobileSurfaceTheme(useColorScheme());
  const headerHeight = insets.top + TITLE_CONTENT_HEIGHT;
  const blurTarget = useRef<BlurTargetRef>(null);

  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <BlurTarget ref={blurTarget} layout={{ flex: 1 }}>
        {children({ blurTarget, headerHeight })}
      </BlurTarget>
      {header ?? (
        <HeaderSurface
          blurTarget={blurTarget}
          scrollY={scrollY}
          layout={{ left: 0, position: "absolute", right: 0, top: 0 }}
        >
          <Header surface="transparent" title={title} />
        </HeaderSurface>
      )}
    </View>
  );
}
