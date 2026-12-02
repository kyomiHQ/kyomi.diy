// Native safe-area/layout/text mapping: nitro-ui.com/docs/layout, /docs/components/text.
import type { PropsWithChildren } from "react";
import { View, useSafeAreaInsets, useColorScheme, type ViewProps } from "nitro-ui-renderer";
import { Text } from "../text";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
export const HEADER_CONTENT_HEIGHT = 48;
export const TITLE_CONTENT_HEIGHT = 60;
export type HeaderSurface = "default" | "transparent";
type HeaderProps = PropsWithChildren<{
  surface?: HeaderSurface;
  title?: string;
  layout?: ViewProps["layout"];
  style?: ViewProps["style"];
}>;
export function Header({ children, style, layout, surface = "default", title }: HeaderProps) {
  const insets = useSafeAreaInsets(),
    theme = getMobileSurfaceTheme(useColorScheme());
  return (
    <View
      layout={{
        height: insets.top + (title ? TITLE_CONTENT_HEIGHT : HEADER_CONTENT_HEIGHT),
        ...layout,
      }}
      style={{ ...(surface === "default" ? { background: theme.background } : {}), ...style }}
    >
      <View layout={{ height: insets.top }} />
      {title ? (
        <View
          isUserInteractionEnabled={false}
          layout={{
            justifyContent: "center",
            paddingHorizontal: 20,
            paddingBottom: 4,
            height: TITLE_CONTENT_HEIGHT,
          }}
        >
          <Text
            accessibilityRole="header"
            allowFontScaling={false}
            numberOfLines={1}
            {...FONT_STYLES.navigationTitle}
            color={theme.foreground}
            tracking={-0.4}
          >
            {title}
          </Text>
        </View>
      ) : (
        children
      )}
    </View>
  );
}
export {
  CollapsingHeader,
  HeaderActionButton,
  COLLAPSE_DISTANCE,
  COMPACT_NAV_HEIGHT,
  EXPANDED_TITLE_HEIGHT,
  type CollapsingHeaderProps,
  type HeaderActionButtonProps,
} from "./collapsing";
