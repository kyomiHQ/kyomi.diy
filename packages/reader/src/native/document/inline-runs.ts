// Localized from the existing inline.tsx; same chip spacing, nesting, link/footnote and math rules.
import type { ReaderInline } from "../../core/document";
import type { ReaderNativeContextValue } from "./context";
import { inlinesToText, safeExternalUrl, shiftScript } from "./text";
import { fitMathLayout, layoutMathSvg, mathmlToPlainText, texToUnicode } from "./tex";
import {
  appendRichContent,
  emptyRichContent,
  type ReaderTextStyle,
  type RichContent,
} from "./rich-model";
type InlineContext = Pick<ReaderNativeContextValue, "theme" | "host" | "footnotes"> & {
  ambient?: { strong: boolean; emphasis: boolean };
  fontScale: number;
  style?: ReaderTextStyle;
  action?: string;
};
const QUOTE_OPEN = "“",
  QUOTE_CLOSE = "”",
  NO_BREAK_SPACE = "\u00A0",
  BREAK_POINT = "\u200B",
  CODE_PAD = " ";
function plainText(children: readonly ReaderInline[]): string | null {
  let out = "";
  for (const child of children) {
    if (child.type !== "text") return null;
    out += child.value;
  }
  return out;
}
function text(value: string, ctx: InlineContext): RichContent {
  return {
    runs: [{ text: value, style: ctx.style, action: ctx.action }],
    actions: {},
    attachments: [],
  };
}
function chip(
  value: string,
  ctx: InlineContext,
  _key: string,
  face: Pick<ReaderTextStyle, "fontFamily" | "fontSize">,
): RichContent {
  const trimmed = value.trim();
  if (trimmed === "") return text(value, ctx);
  const out = emptyRichContent(),
    words = trimmed.split(/ +/);
  words.forEach((word, index) => {
    if (index > 0) appendRichContent(out, text(BREAK_POINT, ctx));
    const tint = {
      ...ctx.style,
      backgroundColor: ctx.theme.colors.codeBackground,
      fontSize: face.fontSize,
    };
    if (index === 0) appendRichContent(out, text(CODE_PAD, { ...ctx, style: tint }));
    appendRichContent(out, text(word, { ...ctx, style: { ...tint, fontFamily: face.fontFamily } }));
    appendRichContent(
      out,
      text(index === words.length - 1 ? CODE_PAD : NO_BREAK_SPACE, { ...ctx, style: tint }),
    );
  });
  return out;
}
function formatStyle(
  format: Extract<ReaderInline, { type: "format" }>["format"],
  next: { strong: boolean; emphasis: boolean },
  theme: InlineContext["theme"],
): ReaderTextStyle {
  switch (format) {
    case "strong":
      return {
        fontFamily: next.emphasis ? theme.fonts.strongItalic : theme.fonts.strong,
        fontWeight: theme.fonts.strong === "System" ? "700" : "normal",
      };
    case "emphasis":
    case "cite":
      return theme.fonts.italic === "System"
        ? { fontStyle: "italic" }
        : { fontFamily: next.strong ? theme.fonts.strongItalic : theme.fonts.italic };
    case "underline":
    case "insert":
      return { textDecorationLine: "underline" };
    case "strike":
      return { textDecorationLine: "line-through" };
    case "highlight":
      return { backgroundColor: theme.colors.highlight };
    case "small":
      return { fontSize: theme.fontSize * 0.85 };
    case "keyboard":
      return {
        backgroundColor: theme.colors.codeBackground,
        fontFamily: theme.fonts.mono,
        fontSize: theme.fontSize * 0.86,
      };
    case "subscript":
    case "superscript":
      return { fontSize: theme.fontSize * 0.75 };
    default:
      return {};
  }
}
function format(
  node: Extract<ReaderInline, { type: "format" }>,
  ctx: InlineContext,
  key: string,
): RichContent {
  const previous = ctx.ambient ?? { strong: false, emphasis: false };
  const ambient = {
    strong: previous.strong || node.format === "strong",
    emphasis: previous.emphasis || node.format === "emphasis" || node.format === "cite",
  };
  if (node.format === "keyboard") {
    const plain = plainText(node.children);
    if (plain !== null)
      return chip(plain, ctx, key, {
        fontFamily: ctx.theme.fonts.mono,
        fontSize: ctx.theme.fontSize * 0.86,
      });
  }
  if (node.format === "subscript" || node.format === "superscript") {
    const plain = plainText(node.children);
    const shifted =
      plain === null ? null : shiftScript(plain, node.format === "subscript" ? "sub" : "super");
    if (shifted !== null) return text(shifted, ctx);
  }
  const children = renderInlines(
    node.children,
    { ...ctx, ambient, style: { ...ctx.style, ...formatStyle(node.format, ambient, ctx.theme) } },
    key,
  );
  if (node.format === "quote") {
    const out = text(QUOTE_OPEN, ctx);
    appendRichContent(out, children);
    appendRichContent(out, text(QUOTE_CLOSE, ctx));
    return out;
  }
  return children;
}
function footnote(
  node: Extract<ReaderInline, { type: "footnoteRef" }>,
  ctx: InlineContext,
  key: string,
): RichContent {
  const out = text(shiftScript(node.label, "super") ?? `[${node.label}]`, {
    ...ctx,
    action: key,
    style: {
      ...ctx.style,
      color: ctx.theme.colors.muted,
      fontFamily: ctx.theme.fonts.strong,
      fontSize: ctx.theme.fontSize * 0.78,
    },
  });
  out.runs[0].accessibilityLabel = `Footnote ${node.label}`;
  out.actions[key] = {
    onPress: () => {
      const note = ctx.footnotes[node.id];
      if (note) ctx.host.openFootnote?.(note);
      else ctx.host.scrollToAnchor?.(node.id);
    },
  };
  return out;
}
function link(
  node: Extract<ReaderInline, { type: "link" }>,
  ctx: InlineContext,
  key: string,
): RichContent {
  const href = node.href;
  const out = renderInlines(
    node.children,
    {
      ...ctx,
      action: key,
      style: {
        ...ctx.style,
        color: ctx.theme.colors.link,
        textDecorationLine: "underline",
        textDecorationColor: ctx.theme.colors.quoteRule,
      },
    },
    key,
  );
  out.actions[key] = {
    onPress: () => {
      if (href.startsWith("#")) {
        const id = href.slice(1),
          note = ctx.footnotes[id];
        if (note) ctx.host.openFootnote?.(note);
        else ctx.host.scrollToAnchor?.(id);
        return;
      }
      const safe = safeExternalUrl(href);
      if (safe) ctx.host.openUrl(safe);
    },
    onLongPress: () => {
      const safe = href.startsWith("#") ? null : safeExternalUrl(href);
      if (safe) ctx.host.shareUrl?.(safe);
    },
  };
  return out;
}
function math(
  node: Extract<ReaderInline, { type: "math" }>,
  ctx: InlineContext,
  key: string,
): RichContent {
  const { theme } = ctx;
  const scale = Number.isFinite(ctx.fontScale) && ctx.fontScale > 0 ? ctx.fontScale : 1;
  const layout =
    node.svg === undefined
      ? null
      : layoutMathSvg(
          node.svg,
          theme.fontSize * Math.min(scale, theme.maxFontSizeMultiplier),
          theme.colors.foreground,
        );
  if (layout) {
    const fit = fitMathLayout(layout, theme.columnWidth),
      label = node.tex ?? "Math";
    const out = emptyRichContent();
    out.runs.push({
      text: "\uFFFC",
      style: ctx.style,
      action: ctx.action,
      accessibilityLabel: label,
      attachment: {
        id: key,
        width: fit.layout.width,
        height: fit.layout.height,
        descent: fit.layout.descent,
      },
    });
    // Keep original compiler SVG (validator checks it again in the browser); size/colour are separate.
    out.attachments.push({
      id: key,
      svg: node.svg!,
      width: fit.layout.width,
      height: fit.layout.height,
      descent: fit.layout.descent,
      label,
      action: ctx.action,
      scroll: fit.scroll,
      naturalWidth: fit.scroll ? fit.natural.width : fit.layout.width,
      naturalHeight: fit.scroll ? fit.natural.height : fit.layout.height,
    });
    return out;
  }
  if (node.tex === undefined)
    return text(
      (node.mathml === undefined ? null : mathmlToPlainText(node.mathml)) ?? "[formula]",
      { ...ctx, style: { ...ctx.style, fontFamily: theme.fonts.italic } },
    );
  const unicode = texToUnicode(node.tex);
  return unicode !== null
    ? text(unicode, { ...ctx, style: { ...ctx.style, fontFamily: theme.fonts.italic } })
    : text(node.tex, {
        ...ctx,
        style: { ...ctx.style, fontFamily: theme.fonts.mono, fontSize: theme.fontSize * 0.9 },
      });
}
function nodeContent(node: ReaderInline, ctx: InlineContext, key: string): RichContent {
  switch (node.type) {
    case "text":
      return text(node.value, ctx);
    case "break":
      return text("\n", ctx);
    case "code":
      return chip(node.value, ctx, key, {
        fontFamily: ctx.theme.fonts.mono,
        fontSize: ctx.theme.fontSize * 0.88,
      });
    case "math":
      return math(node, ctx, key);
    case "image":
      return text(node.image.alt, ctx);
    case "abbr":
      return renderInlines(node.children, ctx, key);
    case "footnoteRef":
      return footnote(node, ctx, key);
    case "link":
      return link(node, ctx, key);
    case "format":
      return format(node, ctx, key);
  }
}
export function renderInlines(
  inlines: readonly ReaderInline[],
  ctx: InlineContext,
  keyPrefix = "i",
): RichContent {
  const out = emptyRichContent();
  inlines.forEach((node, index) =>
    appendRichContent(out, nodeContent(node, ctx, `${keyPrefix}.${index}`)),
  );
  return out;
}
export { inlinesToText };
