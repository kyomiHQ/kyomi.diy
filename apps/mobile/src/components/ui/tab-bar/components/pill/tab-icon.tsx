import type { ComponentType } from "react";
import { View } from "nitro-ui-renderer";
import { Pressable } from "../../../pressable";
import { nativePlatform } from "@lib/platform";
import { COLORS } from "../../lib/constants";
import { interpolate } from "../../hooks/use-animation";
import type { PullFeedback } from "../../hooks/use-pill";
type Props = {
  feedback: PullFeedback;
  icon: ComponentType<{ color?: string; focused?: boolean; size?: number }>;
  index: number;
  isActive: boolean;
  onPress: (index: number) => void;
  searchProgress: number;
  width: number;
  height: number;
  centerX: number;
};
export function TabIcon({
  feedback,
  icon: Icon,
  index,
  isActive,
  onPress,
  searchProgress: sp,
  width,
  height,
  centerX,
}: Props) {
  return (
    <Pressable
      accessibilityLabel={
        index === 0 ? "Feeds" : index === 1 ? "Explore articles" : "Choose source"
      }
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      onPressIn={() => feedback.begin(centerX, height / 2)}
      onPressOut={feedback.onPressOut}
      onPress={() => {
        nativePlatform.haptic("light");
        onPress(index);
      }}
      layout={{ width, height: "100%", alignItems: "center", justifyContent: "center" }}
      style={{
        cornerRadius: (height - 8) / 2,
        opacity: index === 0 ? 1 : interpolate(sp, 0, 0.3, 1, 0, false),
        scale: index === 0 ? 1 : interpolate(sp, 0, 0.3, 1, 0.5, false),
      }}
    >
      <View
        isUserInteractionEnabled={false}
        layout={{
          alignItems: "center",
          justifyContent: "center",
          height: height - 8,
          width: "100%",
        }}
      >
        <Icon
          color={isActive ? COLORS.iconActive : COLORS.iconDefault}
          focused={isActive}
          size={index === 2 ? 25 : 28}
        />
      </View>
    </Pressable>
  );
}
