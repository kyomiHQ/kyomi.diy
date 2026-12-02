import { ScrollView, ScrollViewContent, View } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
import type { ReaderFootnote, ReaderNativeContextValue } from "@pages/reader/native";
import { Blocks, ReaderNativeProvider } from "@pages/reader/native";
import { ReaderModal } from "./reader-modal";
export function FootnoteSheet({
  context,
  footnote,
  onClose,
}: {
  readonly context: ReaderNativeContextValue;
  readonly footnote: ReaderFootnote | null;
  readonly onClose: () => void;
}) {
  const { theme } = context;
  return (
    <ReaderModal
      visible={footnote !== null}
      mode="footnote"
      background={theme.colors.background}
      onClose={onClose}
    >
      <View layout={{ flex: 1 }} style={{ background: theme.colors.background }}>
        <View
          layout={{
            alignItems: "center",
            flexDirection: "row",
            justifyContent: "space-between",
            padding: 16,
          }}
        >
          <Text
            accessibilityRole="header"
            font={context.host.resolveFont?.(theme.fonts.strong)}
            fontSize={theme.fontSize}
            color={theme.colors.foreground}
          >
            {footnote ? `Footnote ${footnote.label}` : ""}
          </Text>
          <Pressable
            accessibilityLabel="Close footnote"
            accessibilityRole="button"
            hitSlop={8}
            onPress={onClose}
            layout={{ minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" }}
          >
            <Text color={theme.colors.muted} fontSize={18}>
              ✕
            </Text>
          </Pressable>
        </View>
        <ScrollView>
          <ScrollViewContent layout={{ paddingBottom: 32, paddingHorizontal: 20 }}>
            {footnote ? (
              <ReaderNativeProvider value={context}>
                <Blocks blocks={footnote.children} />
              </ReaderNativeProvider>
            ) : null}
          </ScrollViewContent>
        </ScrollView>
      </View>
    </ReaderModal>
  );
}
