import type { RefObject } from "react";
import { Keyboard, View, type TextInputRef } from "nitro-ui-renderer";
import { NativeTextInput } from "@ui/input";
import { Pressable } from "../../../pressable";
import { CloseIcon, SearchIcon } from "../../../../icons";
import { FONT_STYLES } from "@/theme/fonts";
import { COLORS } from "../../lib/constants";
import { liquidGlassTransform, type TabBarMetrics } from "../../lib/geometry";
import { interpolate } from "../../hooks/use-animation";
import type { PullFeedback } from "../../hooks/use-pill";
import { GlassMaterial } from "../pill/glass-material";
import { GlowOverlay } from "../pill/glow-overlay";
type SearchButtonProps = {
  feedback: PullFeedback;
  inputRef: RefObject<TextInputRef | null>;
  isSearchActive: boolean;
  onQueryChange?: (query: string) => void;
  onQuerySubmit?: (query: string) => void;
  searchProgress: number;
  value?: string;
  metrics: TabBarMetrics;
};
export function SearchButton({
  feedback,
  inputRef,
  isSearchActive,
  onQueryChange,
  onQuerySubmit,
  searchProgress: sp,
  value,
  metrics: m,
}: SearchButtonProps) {
  const height = interpolate(sp, 0, 1, m.PILL_HEIGHT, m.SEARCH_ACTIVE_HEIGHT),
    radius = interpolate(sp, 0, 1, m.SEARCH_BAR_RADIUS, m.SEARCH_ACTIVE_RADIUS);
  return (
    <View
      layout={{
        flexShrink: 0,
        marginLeft: "auto",
        width: interpolate(sp, 0, 1, m.SEARCH_BUTTON_SIZE, m.SEARCH_BAR_WIDTH, false),
      }}
    >
      <Pressable
        accessible={!isSearchActive}
        accessibilityLabel="Search feeds or articles"
        accessibilityRole="button"
        onPressIn={feedback.onPressIn}
        onPressOut={feedback.onPressOut}
        onPress={feedback.onPress}
        onDrag={feedback.onDrag}
        dragMinDistance={10}
        style={liquidGlassTransform(
          feedback.pressed,
          feedback.overflowX,
          feedback.overflowY,
          m.SEARCH_BUTTON_SIZE / 2,
          m.PILL_HEIGHT / 2,
        )}
      >
        <View
          layout={{ overflow: "hidden", width: "100%", height }}
          style={{ cornerRadius: radius }}
        >
          <GlassMaterial
            borderRadius={m.SEARCH_BAR_RADIUS}
            layout={{ justifyContent: "center", width: "100%", height }}
          >
            <View
              isUserInteractionEnabled={false}
              layout={{
                position: "absolute",
                left: interpolate(
                  sp,
                  0,
                  1,
                  (m.SEARCH_BUTTON_SIZE - m.SEARCH_ICON_SIZE) / 2,
                  14,
                  false,
                ),
                top: (height - m.SEARCH_ICON_SIZE) / 2,
              }}
            >
              <SearchIcon color={COLORS.iconDefault} size={m.SEARCH_ICON_SIZE} />
            </View>
            <View
              isUserInteractionEnabled={isSearchActive}
              layout={{ flex: 1, marginLeft: 42, marginRight: 14 }}
              style={{ opacity: interpolate(sp, 0.4, 0.8, 0, 1, false) }}
            >
              <NativeTextInput
                ref={inputRef}
                kind="search"
                accessibilityLabel="Search feeds or articles"
                clearButtonMode="while-editing"
                defaultValue={value}
                onTextChanged={(change) => onQueryChange?.(change.text)}
                onSubmit={() => {
                  onQuerySubmit?.(inputRef.current?.text ?? value ?? "");
                  void Keyboard.dismiss();
                }}
                placeholder="Search feeds or articles…"
                placeholderColor={COLORS.textSecondary}
                selectionColor={COLORS.accentGreen}
                font={FONT_STYLES.bodyMedium.font}
                fontSize={FONT_STYLES.bodyMedium.fontSize}
                lineHeight={FONT_STYLES.bodyMedium.lineHeight}
                color={COLORS.textPrimary}
                layout={{ height: "100%" }}
              />
            </View>
          </GlassMaterial>
          <GlowOverlay feedback={feedback} size={120} />
        </View>
      </Pressable>
    </View>
  );
}
export function CloseSearchButton({
  feedback,
  searchProgress: sp,
  metrics: m,
}: {
  feedback: PullFeedback;
  searchProgress: number;
  metrics: TabBarMetrics;
}) {
  const height = interpolate(sp, 0, 1, m.PILL_HEIGHT, m.SEARCH_ACTIVE_HEIGHT);
  return (
    <View
      layout={{ overflow: "hidden", width: interpolate(sp, 0, 0.5, 0, m.SEARCH_ACTIVE_HEIGHT) }}
      style={{
        translateX: interpolate(sp, 0.3, 0.8, 20, 0),
        scale: interpolate(sp, 0.3, 0.8, 0.5, 1),
      }}
    >
      <Pressable
        accessibilityLabel="Close search"
        accessibilityRole="button"
        onPressIn={feedback.onPressIn}
        onPressOut={feedback.onPressOut}
        onPress={feedback.onPress}
        layout={{ height, width: height, overflow: "hidden", borderWidth: 1 }}
        style={{
          background: COLORS.surfaceHover,
          borderColor: COLORS.border,
          cornerRadius: height / 2,
          ...liquidGlassTransform(
            feedback.pressed,
            feedback.overflowX,
            feedback.overflowY,
            m.CLOSE_BUTTON_SIZE / 2,
            m.CLOSE_BUTTON_SIZE / 2,
          ),
        }}
      >
        <GlassMaterial borderRadius={m.SEARCH_ACTIVE_RADIUS} layout={{ flex: 1 }}>
          <View
            isUserInteractionEnabled={false}
            layout={{ alignItems: "center", flex: 1, justifyContent: "center" }}
          >
            <CloseIcon color={COLORS.iconDefault} size={m.SEARCH_ICON_SIZE} />
          </View>
        </GlassMaterial>
        <GlowOverlay feedback={feedback} size={120} />
      </Pressable>
    </View>
  );
}
