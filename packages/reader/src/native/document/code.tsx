import { useEffect, useRef, useState, useMemo } from "react";
import { View, ScrollView, ScrollViewContent, type ViewRef } from "nitro-ui-renderer";
import { Pressable } from "@pages/ui/native/pressable";
import type { ReaderBlock } from "../../core/document";
import { useReaderNative } from "./context";
import { CheckIcon, CopyIcon } from "./icons";
import { resolveCodeLines } from "./style";
import { emptyRichContent } from "./rich-model";
import { RichText, measureRichContentWidth } from "./rich-text";
import { ReaderMotion } from "../specs/ReaderMotion.nitro";
type CodeBlock = Extract<ReaderBlock, { type: "code" }>;
const COPIED_MS = 1500,
  SWAP_MS = 300,
  SWAP_SCALE = 0.25;
function CopyButton({ value }: { readonly value: string }) {
  const { theme, host } = useReaderNative();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const copy = useRef<ViewRef | null>(null),
    check = useRef<ViewRef | null>(null);
  const motion = useMemo(() => new ReaderMotion(), []);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const duration = theme.reduceMotion ? 150 : SWAP_MS;
    const a = copy.current
      ? motion.animate(
          copy.current,
          copied ? 0 : 1,
          theme.reduceMotion ? 1 : copied ? SWAP_SCALE : 1,
          duration,
        )
      : undefined;
    const b = check.current
      ? motion.animate(
          check.current,
          copied ? 1 : 0,
          theme.reduceMotion ? 1 : copied ? 1 : SWAP_SCALE,
          duration,
        )
      : undefined;
    return () => {
      a?.remove();
      b?.remove();
    };
  }, [copied, theme.reduceMotion, motion]);
  const copyText = host.copyText;
  if (!copyText) return null;
  const color = copied ? theme.colors.foreground : theme.colors.muted;
  const layer = {
    alignItems: "center",
    height: 28,
    justifyContent: "center",
    position: "absolute",
    width: 28,
  } as const;
  return (
    <Pressable
      accessibilityLabel={copied ? "Copied" : "Copy code"}
      accessibilityRole="button"
      hitSlop={14}
      pressedOpacity={theme.reduceMotion ? 1 : 0.5}
      onPress={() => {
        void Promise.resolve(copyText(value)).then(() => {
          setCopied(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), COPIED_MS);
        });
      }}
      layout={{ alignItems: "center", height: 28, justifyContent: "center", width: 28 }}
    >
      <View ref={copy} layout={layer}>
        <CopyIcon color={color} size={16} />
      </View>
      <View
        ref={check}
        layout={layer}
        style={{ opacity: 0, scale: theme.reduceMotion ? 1 : SWAP_SCALE }}
      >
        <CheckIcon color={color} size={16} />
      </View>
    </Pressable>
  );
}
export function CodeBlockView({ block }: { readonly block: CodeBlock }) {
  const native = useReaderNative();
  const { theme, host } = native;
  const fontSize = theme.fontSize * 0.82;
  const lines = resolveCodeLines(block, theme.scheme);
  const header = block.filename ?? block.label;
  const content = useMemo(() => {
    const out = emptyRichContent();
    lines.forEach((line, index) => {
      for (const token of line.tokens)
        out.runs.push({
          text: token.text,
          style: {
            ...(line.emphasized ? { backgroundColor: theme.colors.highlight } : {}),
            ...token.style,
          },
        });
      if (index < lines.length - 1)
        out.runs.push({
          text: "\n",
          style: line.emphasized ? { backgroundColor: theme.colors.highlight } : undefined,
        });
    });
    return out;
  }, [lines, theme.colors.highlight]);
  const typography = {
    color: theme.colors.foreground,
    fontFamily: theme.fonts.mono,
    fontSize,
    lineHeight: fontSize * 1.55,
  };
  const width = useMemo(
    () => measureRichContentWidth(content, typography, native) + 24,
    [content, typography, native],
  );
  return (
    <View
      layout={{ borderWidth: 1, overflow: "hidden" }}
      style={{
        background: theme.colors.codeBackground,
        borderColor: theme.colors.border,
        cornerRadius: 10,
      }}
    >
      {header || host.copyText ? (
        <View
          layout={{
            alignItems: "center",
            flexDirection: "row",
            justifyContent: "space-between",
            paddingHorizontal: 12,
            paddingTop: 6,
          }}
        >
          {header ? (
            <RichText
              accessibilityRole="header"
              numberOfLines={1}
              layout={{ flex: 1 }}
              typography={{
                color: theme.colors.muted,
                fontFamily: theme.fonts.sans,
                fontSize: theme.fontSize * 0.8125,
              }}
            >
              {header}
            </RichText>
          ) : (
            <View layout={{ flex: 1 }} />
          )}
          <CopyButton value={block.value} />
        </View>
      ) : null}
      <ScrollView layout={{ flex: 0 }} showsHorizontalScrollIndicator={false}>
        <ScrollViewContent layout={{ width, padding: 12, flexDirection: "row" }}>
          <RichText
            accessibilityLabel={`${block.label} code`}
            selectable
            typography={typography}
            content={content}
          />
        </ScrollViewContent>
      </ScrollView>
    </View>
  );
}
