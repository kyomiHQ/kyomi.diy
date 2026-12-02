import { useEffect } from "react";
import { View, type SharedViewProps } from "nitro-ui-renderer";
import { Pressable } from "../../../pressable";
import { InboxIcon, RecentsIcon, SwitcherIcon } from "../../../../icons";
import { interpolate, useScalarMotion } from "../../hooks/use-animation";
import type { PullFeedback } from "../../hooks/use-pill";
import { COLORS, SPRING_BOUNCY } from "../../lib/constants";
import { liquidGlassTransform, type TabBarMetrics } from "../../lib/geometry";
import { GlassMaterial } from "./glass-material";
import { GlowOverlay } from "./glow-overlay";
import { TabIcon } from "./tab-icon";
const ICONS = [InboxIcon, RecentsIcon, SwitcherIcon],
  KEYS = ["inbox", "recents", "sources"];
type Props = {
  activeTab: number;
  onTabPress: (index: number) => void;
  feedback: PullFeedback;
  searchProgress: number;
  metrics: TabBarMetrics;
  pillLayout: SharedViewProps["layout"];
  pillStyle: SharedViewProps["style"];
};
export function TabBarPill({
  activeTab,
  onTabPress,
  feedback,
  searchProgress: sp,
  metrics: m,
  pillLayout,
  pillStyle,
}: Props) {
  const offset = (index: number) =>
    m.ICON_PADDING + (index < 2 ? index * m.REGULAR_TAB_WIDTH : 2 * m.REGULAR_TAB_WIDTH);
  const indicatorX = useScalarMotion(offset(activeTab)),
    indicatorWidth = useScalarMotion(m.TAB_WIDTHS[activeTab] ?? m.REGULAR_TAB_WIDTH);
  useEffect(() => {
    indicatorX.spring(offset(activeTab), SPRING_BOUNCY);
    indicatorWidth.spring(m.TAB_WIDTHS[activeTab] ?? m.REGULAR_TAB_WIDTH, SPRING_BOUNCY);
  }, [activeTab, m.REGULAR_TAB_WIDTH]);
  const hidden = sp > 0.05;
  return (
    <Pressable
      accessible={false}
      pointerEvents="box-none"
      onDrag={feedback.onDrag}
      dragMinDistance={10}
      style={liquidGlassTransform(
        feedback.pressed,
        feedback.overflowX,
        feedback.overflowY,
        m.PILL_WIDTH / 2,
        m.PILL_HEIGHT / 2,
      )}
    >
      <View
        layout={{ height: m.PILL_HEIGHT, overflow: "hidden", ...pillLayout }}
        style={{ cornerRadius: m.PILL_BORDER_RADIUS, ...pillStyle }}
      >
        <GlassMaterial layout={{ alignSelf: "stretch", flex: 1, minWidth: 0 }}>
          <View
            layout={{
              alignItems: "center",
              flexDirection: "row",
              height: m.PILL_HEIGHT,
              paddingHorizontal: m.ICON_PADDING,
              paddingVertical: 4,
              position: "relative",
            }}
          >
            <View
              isUserInteractionEnabled={false}
              layout={{
                position: "absolute",
                left: 0,
                top: 4,
                height: m.TAB_ITEM_HEIGHT,
                width: indicatorWidth.value,
              }}
              style={{
                background: COLORS.surfaceHover,
                cornerRadius: m.TAB_ITEM_RADIUS,
                opacity: hidden ? interpolate(sp, 0.05, 0.25, 1, 0) : 1,
                translateX: indicatorX.value,
                scale: hidden ? interpolate(sp, 0.05, 0.25, 1, 0.8) : 1,
              }}
            />
            {ICONS.map((Icon, index) => (
              <TabIcon
                key={KEYS[index]}
                feedback={feedback}
                icon={Icon}
                index={index}
                isActive={activeTab === index}
                onPress={onTabPress}
                searchProgress={sp}
                width={m.TAB_WIDTHS[index]}
                height={m.PILL_HEIGHT}
                centerX={m.TAB_CENTER_XS[index]}
              />
            ))}
          </View>
        </GlassMaterial>
        <GlowOverlay feedback={feedback} size={200} />
      </View>
    </Pressable>
  );
}
