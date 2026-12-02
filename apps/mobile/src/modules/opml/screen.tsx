// ScrollViewContent + typography args: https://nitro-ui.com/docs/components/scroll-view and /docs/components/text.
import { router } from "@lib/navigation";
import { ScrollView, ScrollViewContent, useColorScheme, View } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { Pressable } from "@ui/pressable";
// App-owned native spinner retains the existing indeterminate loading state.
import { ActivityIndicator } from "@ui/activity-indicator";
import { EmptyStateIcon } from "@/components/icons/empty-state";
import { EMPTY_STATES } from "@modules/inbox/components/empty-states";
import { SettingsDetailToolbar } from "@modules/settings/components/detail-toolbar";
import { FONT_STYLES } from "@/theme/fonts";
import { getMobileSurfaceTheme } from "@/theme/surfaces";
import { useOpmlImport } from "./hooks/use-import";
import type { OpmlImportSummary } from "./lib/api";

const MAX_FAILURES_SHOWN = 5;

export function ImportOpmlScreen() {
  const theme = getMobileSurfaceTheme(useColorScheme());
  const { errorMessage, importState, phase, reset, start } = useOpmlImport();
  const summary = importState?.summary;

  return (
    <>
      <ScrollView layout={{ flex: 1 }} style={{ background: theme.background }}>
        <ScrollViewContent
          layout={{
            flexGrow: 1,
            gap: 20,
            justifyContent: "center",
            paddingBottom: 96,
            paddingHorizontal: 32,
          }}
        >
          {phase === "idle" ? (
            <>
              <View layout={{ alignItems: "center" }}>
                <EmptyStateIcon scene="import-opml" size={176} />
              </View>
              {/* Keep the existing intentional line breaks. */}
              <Text
                {...FONT_STYLES.bodyMediumMedium}
                color={theme.mutedForeground}
                textAlign="center"
              >
                {EMPTY_STATES["import-opml"].description}
              </Text>
              <PrimaryButton label="Choose File" onPress={start} />
            </>
          ) : null}

          {phase === "starting" ? (
            <Centered theme={theme} title="Uploading" detail="Sending your file…" busy />
          ) : null}

          {phase === "running" ? <Running summary={summary} theme={theme} /> : null}

          {phase === "done" && summary ? (
            <Finished onAnother={reset} summary={summary} theme={theme} title="Import complete" />
          ) : null}

          {phase === "stopped" ? (
            <Centered
              detail={importState?.message ?? "The import stopped before it finished."}
              theme={theme}
              title="Import stopped"
            >
              <PrimaryButton label="Try Again" onPress={reset} />
            </Centered>
          ) : null}

          {phase === "error" ? (
            <Centered
              detail={errorMessage ?? "Something went wrong. Try again."}
              theme={theme}
              title="Couldn’t import"
            >
              <PrimaryButton label="Try Again" onPress={reset} />
            </Centered>
          ) : null}
        </ScrollViewContent>
      </ScrollView>
      <SettingsDetailToolbar title="Import OPML" />
    </>
  );
}

type Theme = ReturnType<typeof getMobileSurfaceTheme>;

function Centered({
  busy,
  children,
  detail,
  theme,
  title,
}: {
  readonly busy?: boolean;
  readonly children?: React.ReactNode;
  readonly detail: string;
  readonly theme: Theme;
  readonly title: string;
}) {
  return (
    <View layout={{ alignItems: "center", gap: 12 }}>
      {busy ? <ActivityIndicator color={theme.mutedForeground} size={20} /> : null}
      <Text {...FONT_STYLES.sectionTitle} color={theme.foreground} textAlign="center">
        {title}
      </Text>
      <Text {...FONT_STYLES.bodyMedium} color={theme.mutedForeground} textAlign="center">
        {detail}
      </Text>
      {children ? <View layout={{ marginTop: 8 }}>{children}</View> : null}
    </View>
  );
}

function Running({
  summary,
  theme,
}: {
  readonly summary: OpmlImportSummary | undefined;
  readonly theme: Theme;
}) {
  const total = summary?.totalUrls ?? 0;
  const done = summary?.completed ?? 0;
  const fraction = total > 0 ? Math.min(1, done / total) : 0;

  return (
    <View layout={{ gap: 16 }}>
      <Text {...FONT_STYLES.sectionTitle} color={theme.foreground} textAlign="center">
        Importing feeds
      </Text>
      <Pressable
        accessible
        accessibilityLabel="Import progress"
        accessibilityValue={{ max: 100, min: 0, now: Math.round(fraction * 100) }}
        layout={{ height: 6, overflow: "hidden" }}
        style={{ background: theme.input, cornerRadius: 99 }}
      >
        <View
          layout={{ height: "100%", width: `${fraction * 100}%` }}
          style={{ background: theme.foreground, cornerRadius: 99 }}
        />
      </Pressable>
      <Text {...FONT_STYLES.bodyMedium} color={theme.mutedForeground} textAlign="center">
        {total > 0 ? `${done} of ${total} feeds` : "Reading your file…"}
      </Text>
    </View>
  );
}

function Finished({
  onAnother,
  summary,
  theme,
  title,
}: {
  readonly onAnother: () => void;
  readonly summary: OpmlImportSummary;
  readonly theme: Theme;
  readonly title: string;
}) {
  const rows: readonly (readonly [string, number])[] = [
    ["Added", summary.subscribed],
    ["Already followed", summary.alreadySubscribed],
    ["Couldn’t be added", summary.failed],
  ];

  return (
    <View layout={{ gap: 20 }}>
      <Text {...FONT_STYLES.sectionTitle} color={theme.foreground} textAlign="center">
        {title}
      </Text>
      <View layout={{ gap: 8 }}>
        {rows.map(([label, count]) => (
          <View layout={{ flexDirection: "row", justifyContent: "space-between" }} key={label}>
            <Text {...FONT_STYLES.bodyMedium} color={theme.mutedForeground}>
              {label}
            </Text>
            <Text {...FONT_STYLES.bodyMedium} color={theme.foreground} tabularNumbers>
              {count}
            </Text>
          </View>
        ))}
      </View>
      {summary.failures.length > 0 ? (
        <View layout={{ gap: 8 }}>
          {summary.failures.slice(0, MAX_FAILURES_SHOWN).map((failure) => (
            <View key={failure.url}>
              <Text numberOfLines={1} {...FONT_STYLES.bodySmall} color={theme.foreground}>
                {failure.url}
              </Text>
              <Text
                numberOfLines={2}
                {...FONT_STYLES.bodyMediumMedium}
                color={theme.mutedForeground}
              >
                {failure.message}
              </Text>
            </View>
          ))}
          {summary.failures.length > MAX_FAILURES_SHOWN ? (
            <Text {...FONT_STYLES.bodyMediumMedium} color={theme.mutedForeground}>
              {`and ${summary.failures.length - MAX_FAILURES_SHOWN} more`}
            </Text>
          ) : null}
        </View>
      ) : null}
      <View layout={{ alignItems: "center", gap: 12 }}>
        <PrimaryButton label="Done" onPress={() => router.back()} />
        <Pressable
          accessibilityRole="button"
          layout={{ minHeight: 44, justifyContent: "center" }}
          onPress={onAnother}
        >
          <Text {...FONT_STYLES.button} color={theme.mutedForeground}>
            Import Another
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function PrimaryButton({
  label,
  onPress,
}: {
  readonly label: string;
  readonly onPress: () => void;
}) {
  const theme = getMobileSurfaceTheme(useColorScheme());
  return (
    <Pressable
      accessibilityRole="button"
      layout={{
        minHeight: 48,
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "center",
        paddingHorizontal: 32,
      }}
      style={{ background: theme.primary, cornerRadius: 999 }}
      pressedOpacity={0.7}
      onPress={onPress}
    >
      <Text {...FONT_STYLES.button} color={theme.primaryForeground}>
        {label}
      </Text>
    </Pressable>
  );
}
