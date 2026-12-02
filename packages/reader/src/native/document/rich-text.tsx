/** Native attributed runs, using documented custom views and stock Label font resolution.
 * https://nitro-ui.com/docs/native-modules; nitro-ui-renderer/src/components/Text.tsx (0.2.1).
 */
import { useLayoutEffect, useMemo, useRef } from "react";
import { Label } from "nitro-ui-renderer/hybrids";
import {
  processColor,
  registerView,
  viewPropsSetters,
  type SharedViewProps,
} from "nitro-ui-renderer";
import type { ReaderInline } from "../../core/document";
import { ReaderRichText } from "../specs/ReaderRichText.nitro";
import { useReaderNative } from "./context";
import { renderInlines } from "./inline-runs";
import { emptyRichContent, type RichContent, type ReaderTextStyle } from "./rich-model";
import { isSafeMathSvg } from "../../core/document/math-svg";
import { accessibilityOptions, type AccessibilityProps } from "@pages/ui/native/accessibility";
type NativeProps = SharedViewProps & {
  sources: Label[];
  runsJson: string;
  selectable: boolean;
  fontScale: number;
  maximumFontScale: number;
  numberOfLines: number;
  onAction: (id: string, longPress: boolean) => void;
};
declare module "nitro-ui-renderer" {
  interface ViewDefinitionMap {
    ReaderRichText: { view: ReaderRichText; props: NativeProps };
  }
}
const RichTextHost = registerView("ReaderRichText", () => new ReaderRichText(), {
  ...viewPropsSetters,
  sources: (v, x) => {
    v.sources = x;
  },
  runsJson: (v, x) => {
    v.runsJson = x;
  },
  selectable: (v, x) => {
    v.selectable = x;
  },
  fontScale: (v, x) => {
    v.fontScale = x;
  },
  maximumFontScale: (v, x) => {
    v.maximumFontScale = x;
  },
  numberOfLines: (v, x) => {
    v.numberOfLines = x;
  },
  onAction: (v, x) => {
    v.onAction = x;
  },
});
export type RichTextProps = Omit<SharedViewProps, "children"> &
  AccessibilityProps & {
    children?: string | number | readonly (string | number)[];
    inlines?: readonly ReaderInline[];
    prefix?: string;
    content?: RichContent;
    typography?: ReaderTextStyle;
    selectable?: boolean;
    numberOfLines?: number;
    onPress?: () => void;
    onLongPress?: () => void;
  };
export function RichText({
  children,
  inlines,
  prefix,
  content,
  typography,
  selectable = false,
  numberOfLines = 0,
  onPress,
  onLongPress,
  accessible,
  accessibilityLabel,
  accessibilityRole,
  accessibilityHint,
  accessibilityState,
  accessibilityValue,
  importantForAccessibility,
  accessibilityElementsHidden,
  testID,
  ...props
}: RichTextProps) {
  const native = useReaderNative();
  const { theme, host } = native;
  const ref = useRef<ReaderRichText | null>(null);
  const model = useMemo(() => {
    const value =
      content ??
      (inlines
        ? renderInlines(inlines, { ...native, fontScale: theme.fontScale })
        : emptyRichContent());
    if (!inlines && !content)
      value.runs.push({
        text: Array.isArray(children) ? children.join("") : String(children ?? ""),
      });
    const runs = prefix ? [{ text: prefix }, ...value.runs] : value.runs;
    if (onPress || onLongPress)
      return {
        ...value,
        runs: runs.map((run) => ({ ...run, action: run.action ?? "text" })),
        actions: { ...value.actions, text: { onPress: onPress ?? (() => {}), onLongPress } },
      };
    return { ...value, runs };
  }, [content, inlines, prefix, children, onPress, onLongPress, native, theme.fontScale]);
  const encoded = useMemo(
    () => encodeRichContent(model, typography, native),
    [model, typography, native],
  );
  useLayoutEffect(() => {
    if (ref.current) {
      host.native.configureAccessibility(
        ref.current,
        accessibilityOptions({
          accessible,
          accessibilityLabel,
          accessibilityRole,
          accessibilityHint,
          accessibilityState,
          accessibilityValue,
          importantForAccessibility,
          accessibilityElementsHidden,
          testID,
        }),
      );
      ref.current.refresh();
    }
  });
  return (
    <RichTextHost
      {...props}
      ref={ref}
      {...encoded}
      selectable={selectable}
      fontScale={theme.fontScale}
      maximumFontScale={theme.maxFontSizeMultiplier}
      numberOfLines={numberOfLines}
      onAction={(id, longPress) => {
        const action = model.actions[id];
        if (longPress) action?.onLongPress?.();
        else action?.onPress();
      }}
    />
  );
}

export function encodeRichContent(
  model: RichContent,
  typography: ReaderTextStyle | undefined,
  native: ReturnType<typeof useReaderNative>,
) {
  const { host, theme } = native;
  const sources: Label[] = [];
  const indices = new Map<string, number>();
  const runs = model.runs.map((run) => {
    const style = {
      fontFamily: theme.fonts.body,
      fontSize: theme.fontSize,
      color: theme.colors.foreground,
      ...typography,
      ...run.style,
    };
    const identity = JSON.stringify(style);
    let source = indices.get(identity);
    if (source === undefined) {
      source = sources.length;
      indices.set(identity, source);
      const donor = new Label();
      donor.text = "M";
      donor.font = style.fontFamily ? host.resolveFont?.(style.fontFamily) : undefined;
      donor.fontSize = style.fontSize;
      donor.color = processColor(style.color);
      donor.lineHeight = style.lineHeight;
      donor.fontWeight = style.fontWeight === "700" ? "bold" : "regular";
      donor.textAlign =
        style.textAlign === "left"
          ? "start"
          : style.textAlign === "right"
            ? "end"
            : style.textAlign;
      sources.push(donor);
    }
    const attachment = run.attachment
      ? model.attachments.find((item) => item.id === run.attachment?.id)
      : undefined;
    if (attachment && !isSafeMathSvg(attachment.svg))
      throw new Error("Reader rejected unsafe math SVG");
    const svg = attachment?.svg
      .replace(
        /currentColor/g,
        "#" + processColor(theme.colors.foreground).toString(16).padStart(8, "0"),
      )
      .replace(
        /(fill|stroke)="black"/g,
        '$1="#' + processColor(theme.colors.foreground).toString(16).padStart(8, "0") + '"',
      );
    return {
      text: run.text,
      source,
      action: run.action,
      background: style.backgroundColor ? processColor(style.backgroundColor) : undefined,
      decorationColor: style.textDecorationColor
        ? processColor(style.textDecorationColor)
        : undefined,
      underline: style.textDecorationLine === "underline",
      strike: style.textDecorationLine === "line-through",
      italic: style.fontStyle === "italic",
      nativeFont: host.resolveFont?.(style.fontFamily ?? "") ? undefined : style.fontFamily,
      align: style.textAlign,
      accessibilityLabel: run.accessibilityLabel,
      attachment: attachment ? { ...attachment, svg } : undefined,
    };
  });
  return { sources, runsJson: JSON.stringify(runs) };
}

/** Use the same attributed layout for exact gallery/code/MathML-fallback extents. */
function withMeasurement<T>(
  model: RichContent,
  typography: ReaderTextStyle,
  native: ReturnType<typeof useReaderNative>,
  measure: (text: ReaderRichText) => T,
): T {
  const encoded = encodeRichContent(model, typography, native);
  const text = new ReaderRichText();
  try {
    text.sources = encoded.sources;
    text.runsJson = encoded.runsJson;
    text.selectable = false;
    text.fontScale = native.theme.fontScale;
    text.maximumFontScale = native.theme.maxFontSizeMultiplier;
    text.numberOfLines = 0;
    text.refresh();
    return measure(text);
  } finally {
    text.dispose();
  }
}
export function measureRichContent(
  model: RichContent,
  typography: ReaderTextStyle,
  width: number,
  native: ReturnType<typeof useReaderNative>,
): number {
  return withMeasurement(model, typography, native, (text) => text.measureHeight(width));
}
export function measureRichContentWidth(
  model: RichContent,
  typography: ReaderTextStyle,
  native: ReturnType<typeof useReaderNative>,
): number {
  return withMeasurement(model, typography, native, (text) => text.measureWidth());
}
