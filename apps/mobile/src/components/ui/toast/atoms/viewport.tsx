// Native view/image/glass prop mappings: nitro-ui.com/docs/components/image, /docs/layout,
// nitro-ui-glass/src/{LiquidGlassView,LiquidGlassContainerView}.ts. Existingengine/lifecycle unchanged.
import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { Platform } from "nitro-ui-core";
import {
  View,
  Image,
  useColorScheme,
  useSafeAreaInsets,
  type SharedViewProps,
} from "nitro-ui-renderer";
import { ImageLoader } from "nitro-ui-renderer/hybrids";
import { LiquidGlassView, LiquidGlassContainerView, isLiquidGlassSupported } from "nitro-ui-glass";
import { Text } from "../../text";
import { Pressable } from "../../pressable";
import { ActivityIndicator } from "../../activity-indicator";
import { nativePlatform } from "@lib/platform";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { mobileColors } from "@/theme/colors";
import { FONT_ASSETS_BY_FAMILY, FONT_FAMILIES, FONT_STYLES } from "@/theme/fonts";
import { engine, hapticForToast, type RenderToast } from "../lib/manager";
import type { Toast } from "../lib/model";
import type { ToastColor } from "../lib/style";
import type { ToastPosition, ToastSemantic } from "../lib/types";
import { decodeBase64 } from "@lib/base64";
const POSITIONS: readonly ToastPosition[] = [
  "topCenter",
  "topLeading",
  "topTrailing",
  "center",
  "bottomCenter",
  "bottomLeading",
  "bottomTrailing",
];
const DEFAULT_ICON: Record<ToastSemantic, string> = {
  error: "xmark.circle.fill",
  info: "info.circle.fill",
  none: "bubble.left.fill",
  success: "checkmark.circle.fill",
  warning: "exclamationmark.triangle.fill",
};
const DEFAULT_TINT: Record<ToastSemantic, string> = {
  error: mobileColors.systemError,
  info: "#0a84ff",
  none: "#8e8e93",
  success: "#30d158",
  warning: "#ff9f0a",
};
type ToastViewportProps = {
  readonly bottomInset?: number;
  readonly defaultPosition?: ToastPosition;
};
export function ToastViewport({ bottomInset = 0, defaultPosition }: ToastViewportProps) {
  const insets = useSafeAreaInsets(),
    snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  useEffect(() => {
    void engine.setDefaults({
      ...(defaultPosition ? { defaultPosition } : null),
      safeArea: { bottom: Math.max(insets.bottom, bottomInset), top: insets.top },
    });
  }, [bottomInset, defaultPosition, insets.bottom, insets.top]);
  return (
    <Pressable
      accessible={false}
      pointerEvents="box-none"
      layout={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
    >
      {POSITIONS.map((position) => {
        const toasts = snapshot.filter((item) => item.toast.position === position);
        return toasts.length ? (
          <ToastStack key={position} position={position} toasts={toasts} />
        ) : null;
      })}
    </Pressable>
  );
}
function ToastStack({
  position,
  toasts,
}: {
  position: ToastPosition;
  toasts: readonly RenderToast[];
}) {
  const insets = useSafeAreaInsets(),
    config = engine.currentConfig,
    isTop = position.startsWith("top"),
    isBottom = position.startsWith("bottom");
  const offset = isTop
    ? Math.max(insets.top, config.safeArea.top ?? 0) + 12
    : isBottom
      ? Math.max(insets.bottom, config.safeArea.bottom ?? 0) + 12
      : 0;
  const align = position.endsWith("Leading")
    ? "flex-start"
    : position.endsWith("Trailing")
      ? "flex-end"
      : "center";
  return (
    <Pressable
      accessible={false}
      pointerEvents="box-none"
      layout={{
        position: "absolute",
        left: 0,
        right: 0,
        paddingHorizontal: 16,
        alignItems: align,
        ...(isTop
          ? { top: offset, justifyContent: "flex-start" }
          : isBottom
            ? { bottom: offset, justifyContent: "flex-end" }
            : { top: 0, bottom: 0, justifyContent: "center" }),
      }}
    >
      {toasts.map((item) => (
        <ToastCard item={item} key={item.id} />
      ))}
    </Pressable>
  );
}
function ToastCard({ item }: { item: RenderToast }) {
  const { toast } = item,
    dark = useColorScheme() === "dark",
    { width } = useWindowDimensions(),
    semantic = toast.semantic ?? "none";
  const multiline = Boolean(toast.title) || toast.message.length > 64,
    radius = toast.style?.cornerRadius ?? (multiline ? 22 : 99);
  const background = resolveColor(toast.style?.background, dark) ?? (dark ? "#242424" : "#fafafa");
  const foreground = resolveColor(toast.style?.foreground, dark) ?? (dark ? "#f5f5f5" : "#1a1a1a");
  const tint = resolveColor(toast.style?.tint, dark) ?? DEFAULT_TINT[semantic],
    effect = toast.style?.glass === "none" ? "none" : "regular",
    glass = shouldUseGlass(toast);
  const maxWidth = multiline ? Math.min(440, width - 40) : Math.min(340, width - 32);
  useEffect(() => {
    triggerToastHaptic(toast);
  }, [toast]);
  const content = (
    <ToastCardContent
      foreground={foreground}
      isDark={dark}
      item={item}
      multiline={multiline}
      tint={tint}
      layout={{
        paddingHorizontal: 16,
        paddingVertical: 11,
        ...(glass
          ? {}
          : {
              maxWidth,
              borderWidth:
                (Math.round(0.4 * nativePlatform.getDisplayScale()) || 1) /
                nativePlatform.getDisplayScale(),
            }),
      }}
      style={{
        cornerRadius: radius,
        ...(glass ? {} : { background, borderColor: "rgba(255,255,255,.16)" }),
      }}
    />
  );
  return (
    <View layout={{ marginBottom: 10, maxWidth: "100%" }}>
      {glass ? (
        <LiquidGlassContainerView spacing={0} layout={{ maxWidth: "100%" }}>
          <LiquidGlassView effect={effect} layout={{ maxWidth }} style={{ cornerRadius: radius }}>
            {content}
          </LiquidGlassView>
        </LiquidGlassContainerView>
      ) : (
        content
      )}
    </View>
  );
}
type ToastCardContentProps = {
  foreground: string;
  isDark: boolean;
  item: RenderToast;
  multiline: boolean;
  tint: string;
} & SharedViewProps;
function ToastCardContent({
  foreground,
  isDark,
  item,
  multiline,
  tint,
  ...props
}: ToastCardContentProps) {
  const { toast } = item;
  return (
    <Pressable
      {...props}
      accessibilityLabel={
        toast.semanticsLabel ?? [toast.title, toast.message].filter(Boolean).join(", ")
      }
      accessibilityRole="alert"
      onPress={() => engine.tap(item.id)}
    >
      <View layout={{ alignItems: "center", flexDirection: "row", gap: 12 }}>
        <Leading toast={toast} tint={tint} />
        <View layout={{ flexShrink: 1, minWidth: 0 }}>
          {toast.title ? (
            <Text
              {...FONT_STYLES.bodyMedium}
              font={FONT_ASSETS_BY_FAMILY[FONT_FAMILIES.inter.bold]}
              fontWeight="bold"
              numberOfLines={toast.titleMaxLines ?? 1}
              color={foreground}
            >
              {toast.title}
            </Text>
          ) : null}
          <Text
            {...FONT_STYLES.bodyMediumMedium}
            color={foreground}
            numberOfLines={toast.maxLines ?? (multiline ? 2 : 1)}
          >
            {toast.message}
          </Text>
          {toast.progress !== undefined && toast.progressStyle !== "circular" ? (
            <View
              layout={{ height: 3, marginTop: 8, overflow: "hidden", width: 160 }}
              style={{ background: "rgba(127,127,127,.24)", cornerRadius: 99 }}
            >
              <View
                layout={{
                  height: "100%",
                  width: `${Math.max(0, Math.min(1, toast.progress)) * 100}%`,
                }}
                style={{ background: tint, cornerRadius: 99 }}
              />
            </View>
          ) : null}
        </View>
        {toast.action ? (
          <Pressable
            accessibilityLabel={toast.action.label}
            accessibilityRole="button"
            disabled={item.actionLoading}
            onPress={() => engine.triggerAction(item.id, item.actionId)}
            pressedOpacity={0.65}
            layout={{
              minHeight: 32,
              paddingHorizontal: 12,
              alignItems: "center",
              justifyContent: "center",
            }}
            style={{
              cornerRadius: 99,
              background: resolveColor(toast.action.color, isDark) ?? tint,
            }}
          >
            {item.actionLoading ? (
              <ActivityIndicator color="#fff" size={20} />
            ) : (
              <Text
                {...FONT_STYLES.bodySmall}
                font={FONT_ASSETS_BY_FAMILY[FONT_FAMILIES.inter.bold]}
                fontWeight="bold"
                color="#fff"
              >
                {toast.action.label}
              </Text>
            )}
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}
function shouldUseGlass(toast: Toast): boolean {
  return Platform.OS === "ios" && isLiquidGlassSupported && toast.style?.glass !== "solid";
}
function triggerToastHaptic(toast: Toast): void {
  const kind = hapticForToast(toast);
  if (Platform.OS !== "ios" || kind === "none") return;
  nativePlatform.haptic(
    kind === "success" || kind === "error" || kind === "warning" ? kind : "selection",
  );
}
function Leading({ toast, tint }: { toast: Toast; tint: string }) {
  if (toast.loading)
    return <ActivityIndicator color={tint} size={20} layout={{ height: 22, width: 22 }} />;
  if (toast.leadingImage) return <ToastAvatar base64={toast.leadingImage} />;
  return (
    <Text {...FONT_STYLES.otp} color={tint} textAlign="center" layout={{ height: 26, width: 26 }}>
      {iconGlyph(toast.icon ?? DEFAULT_ICON[toast.semantic ?? "none"])}
    </Text>
  );
}
function ToastAvatar({ base64 }: { base64: string }) {
  const loader = useMemo(() => new ImageLoader(async () => decodeBase64(base64)), [base64]);
  return <Image image={loader} layout={{ height: 26, width: 26 }} style={{ cornerRadius: 13 }} />;
}
function iconGlyph(name: string): string {
  if (name.includes("checkmark")) return "✓";
  if (name.includes("xmark")) return "×";
  if (name.includes("warning") || name.includes("exclamation")) return "!";
  if (name.includes("info")) return "i";
  return "•";
}
function resolveColor(color: ToastColor | undefined, dark: boolean): string | undefined {
  if (!color) return undefined;
  const value = dark ? color.dark : color.light;
  return `#${(value >>> 0).toString(16).padStart(8, "0")}`;
}
