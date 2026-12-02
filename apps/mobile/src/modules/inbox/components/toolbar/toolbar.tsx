import { useEffect, useRef, useState, type ReactNode } from "react";
import { Platform } from "nitro-ui-core";
import { View, useColorScheme, type ViewRef } from "nitro-ui-renderer";
import { Pressable } from "@ui/pressable";
import { nativePlatform } from "@lib/platform";
import { BookmarkIcon, MoreIcon, ShareIcon } from "@/components/icons";
import type { ArticleListItemDto } from "@pages/reader/schemas/article";
import { pagesNativeBrand } from "@pages/ui/native/theme";
import { mobileColors } from "@/theme/colors";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { useArticleActions } from "../../hooks/use-actions";
import { ACTION_ICON_SIZE } from "@modules/articles/lib/layout";
export function ItemToolbar({ item }: { readonly item: ArticleListItemDto }) {
  const { hideArticle, isUpdating, openSource, reportBrokenArticle, shareArticle, toggleSaved } =
    useArticleActions(item);
  const more = useRef<ViewRef | null>(null);
  const menu = useRef<ReturnType<typeof nativePlatform.showMenu> | undefined>(undefined);
  useEffect(() => () => menu.current?.remove(), []);
  const select = (id: string | undefined) => {
    if (id === "source") openSource();
    else if (id === "hide") hideArticle();
    else if (id === "report") reportBrokenArticle();
  };
  const showMoreActions = () => {
    const actions = [
      { id: "source", title: "Open source", icon: "arrow.up.right" },
      { id: "hide", title: "Not interested", destructive: true, icon: "eye.slash" },
      { id: "report", title: "Report broken article", icon: "exclamationmark.bubble" },
    ];
    if (Platform.OS === "ios") {
      if (!more.current) return;
      menu.current?.remove();
      menu.current = nativePlatform.showMenu(more.current, actions, select);
    } else
      void nativePlatform
        .choose("Article actions", "", [...actions, { id: "cancel", title: "Cancel" }])
        .then(select);
  };
  const inactiveColor = mobileColors.mutedIcon;
  return (
    <Pressable
      accessible={false}
      accessibilityRole="toolbar"
      layout={{ flexDirection: "row", alignItems: "center", gap: 4 }}
    >
      <ActionButton
        label={item.isSaved ? "Remove from read later" : "Read later"}
        disabled={isUpdating}
        onPress={toggleSaved}
      >
        <BookmarkIcon
          color={item.isSaved ? pagesNativeBrand.mizu.color : inactiveColor}
          focused={item.isSaved}
          size={ACTION_ICON_SIZE}
        />
      </ActionButton>
      <ActionButton label="Share article" onPress={shareArticle}>
        <ShareIcon color={inactiveColor} size={ACTION_ICON_SIZE} />
      </ActionButton>
      <View ref={more} layout={{ width: 48, height: 48, flexShrink: 0 }}>
        <ActionButton label="More article actions" onPress={showMoreActions}>
          <MoreIcon color={inactiveColor} size={ACTION_ICON_SIZE} />
        </ActionButton>
      </View>
    </Pressable>
  );
}
function ActionButton({
  children,
  disabled,
  label,
  onPress,
}: {
  children: ReactNode;
  disabled?: boolean;
  label: string;
  onPress: () => void;
}) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      layout={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}
      style={{ cornerRadius: 999, background: pressed ? theme.secondary : undefined }}
    >
      {children}
    </Pressable>
  );
}
