// Typed rows/recycling/content padding: https://nitro-ui.com/docs/components/list.
import { useEffect, useMemo, type ReactNode } from "react";
import {
  List as NativeList,
  View,
  createListDataSource,
  useColorScheme,
  useSafeAreaInsets,
  type ListItem,
  type ListRenderers,
} from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import { router } from "@lib/navigation";
// Native glyph view preserves the existing platform symbol and weight.
import { SymbolView } from "@ui/symbol";
import { BlodeIcon } from "@/components/icons/blode";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { SETTINGS_GROUPS } from "../lib/items";
import { AppearanceSection } from "./appearance";
import { SettingsSection } from "./section";
export const ROW_ICON_SIZE = 20;
type SettingsListProps = { readonly footer?: ReactNode; readonly lastGroupAction?: ReactNode };
type SettingsGroup = (typeof SETTINGS_GROUPS)[number];
type Rows = { appearance: null; group: { group: SettingsGroup; index: number }; footer: ReactNode };
function GroupCard({
  group,
  isLast,
  lastGroupAction,
}: {
  group: SettingsGroup;
  isLast: boolean;
  lastGroupAction?: ReactNode;
}) {
  const colorScheme = useColorScheme();
  const theme = getMobileSurfaceTheme(colorScheme);
  const separator = colorScheme === "dark" ? "rgba(255,255,255,0.056)" : "rgba(0,0,0,0.056)";
  return (
    <View layout={{ overflow: "hidden" }} style={{ cornerRadius: 24, background: theme.card }}>
      {group.map((item, index) => (
        <View key={item.id}>
          {index > 0 ? (
            <View layout={{ marginLeft: 52, height: 1 }} style={{ background: separator }} />
          ) : null}
          <Pressable
            accessibilityLabel={item.label}
            accessibilityRole="button"
            pressedOpacity={0.7}
            onPress={() => router.push(item.route)}
          >
            <View
              layout={{
                minHeight: 52,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingHorizontal: 20,
                paddingVertical: 12,
              }}
            >
              <BlodeIcon
                color={theme.foreground}
                icon={item.icon}
                size={ROW_ICON_SIZE}
                style={{ translateY: -1 }}
              />
              <Text {...FONT_STYLES.body} color={theme.foreground} layout={{ flex: 1 }}>
                {item.label}
              </Text>
              <SymbolView
                accessibilityElementsHidden
                name={{ android: "chevron_right", ios: "chevron.forward", web: "chevron_right" }}
                size={16}
                tintColor={theme.mutedForeground}
                weight="regular"
              />
            </View>
          </Pressable>
        </View>
      ))}
      {isLast && lastGroupAction ? (
        <View>
          <View layout={{ marginLeft: 52, height: 1 }} style={{ background: separator }} />
          {lastGroupAction}
        </View>
      ) : null}
    </View>
  );
}
export function List({ footer, lastGroupAction }: SettingsListProps) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  const insets = useSafeAreaInsets();
  const source = useMemo(() => createListDataSource<Rows>(), []);
  useEffect(() => {
    const rows: ListItem<Rows>[] = [
      { type: "appearance", key: "appearance", data: null },
      ...SETTINGS_GROUPS.map((group, index) => ({
        type: "group" as const,
        key: group[0].id,
        data: { group, index },
      })),
    ];
    if (footer) rows.push({ type: "footer", key: "footer", data: footer });
    source.replaceData(rows);
  }, [source, footer]);
  const renderers = useMemo<ListRenderers<Rows>>(
    () => ({
      appearance: () => (
        <View layout={{ marginBottom: 12 }}>
          <AppearanceSection />
        </View>
      ),
      footer: ({ item }) => item.data,
      group: ({ item }) => {
        const { group, index } = item.data;
        const card = (
          <GroupCard
            group={group}
            isLast={index === SETTINGS_GROUPS.length - 1}
            lastGroupAction={lastGroupAction}
          />
        );
        return (
          <View layout={{ marginBottom: 12 }}>
            {index === 0 ? (
              <SettingsSection description="Manage your account and billing" header="Account">
                {card}
              </SettingsSection>
            ) : index === 1 ? (
              <SettingsSection description="Customize your app experience" header="Preferences">
                {card}
              </SettingsSection>
            ) : (
              card
            )}
          </View>
        );
      },
    }),
    [lastGroupAction],
  );
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <NativeList
        dataSource={source}
        renderers={renderers}
        contentPadding={{ top: insets.top + 16, bottom: insets.bottom + 24, left: 16, right: 16 }}
      />
    </View>
  );
}
