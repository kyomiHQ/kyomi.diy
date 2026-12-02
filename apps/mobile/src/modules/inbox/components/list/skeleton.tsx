import { type ReactElement } from "react";
import { useColorScheme, View } from "nitro-ui-renderer";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { Skeleton } from "@ui/skeleton";
import { feedItemTypography } from "@modules/articles/lib/layout";

export const ESTIMATED_ROW_SIZE = 252;
const MIN_SKELETON_ROWS = 3;
const MAX_SKELETON_ROWS = 12;
const TITLE_LINE_WIDTHS = ["100%", "70%"] as const;
const SUMMARY_LINE_WIDTHS = ["100%", "100%"] as const;

type ListSkeletonProps = {
  ListHeaderComponent?: ReactElement | null;
  tabBarOcclusionHeight: number;
  topContentInset: number;
};

/** Placeholder rows shown while the first page loads, shared by the React Native and native lists. */
export function ListSkeleton({
  ListHeaderComponent,
  tabBarOcclusionHeight,
  topContentInset,
}: ListSkeletonProps) {
  const { height } = useWindowDimensions();
  const dark = useColorScheme() === "dark";
  // Existing --border8% multiplied by the border/70 utility; paint alpha only.
  const separator = dark ? "rgba(255,255,255,0.056)" : "rgba(0,0,0,0.056)";

  const { titleLineHeightPx, summaryLineHeightPx, metaFontSizePx } = feedItemTypography;
  const rowCount = height
    ? Math.max(
        MIN_SKELETON_ROWS,
        Math.min(MAX_SKELETON_ROWS, Math.ceil(height / ESTIMATED_ROW_SIZE) + 1),
      )
    : 6;

  return (
    <View layout={{ paddingBottom: tabBarOcclusionHeight, paddingTop: topContentInset }}>
      {ListHeaderComponent}
      <Skeleton.Repeat count={rowCount}>
        {(index) => (
          <View layout={{ position: "relative" }}>
            {index > 0 ? (
              <View
                layout={{ position: "absolute", top: 0, right: 20, left: 20, height: 1 }}
                style={{ background: separator }}
              />
            ) : null}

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
                  layout={{
                    minWidth: 0,
                    flex: 1,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  {/* A squircle like the favicon it stands in for. */}
                  <Skeleton height={22} radius={5.5} width={22} />
                  <Skeleton height={Math.max(13, metaFontSizePx)} radius={4} width={112} />
                </View>
                <Skeleton height={Math.max(13, metaFontSizePx)} radius={4} width={64} />
              </View>
              <Skeleton.Lines lineHeight={titleLineHeightPx} widths={TITLE_LINE_WIDTHS} />
            </View>

            <View layout={{ paddingHorizontal: 20 }}>
              <Skeleton.Lines lineHeight={summaryLineHeightPx} widths={SUMMARY_LINE_WIDTHS} />
            </View>

            <View
              layout={{
                marginTop: 12,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingHorizontal: 20,
                paddingBottom: 16,
              }}
            >
              <Skeleton height={20} radius="round" width={64} />
              <Skeleton height={20} radius="round" width={96} />
            </View>
          </View>
        )}
      </Skeleton.Repeat>
    </View>
  );
}
