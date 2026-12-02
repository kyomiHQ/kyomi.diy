import { ReaderFrame } from "./frame";
import { ScrollView, ScrollViewContent } from "nitro-ui-renderer";
import { RichText, measureRichContentWidth } from "./rich-text";
import type { ReaderBlock } from "../../core/document";
import { useReaderNative } from "./context";
import { mathmlToPlainText } from "./tex";

type Block<T extends ReaderBlock["type"]> = Extract<ReaderBlock, { type: T }>;

export function MathBlock({ block }: { readonly block: Block<"math"> }) {
  const native = useReaderNative();
  const { host, theme } = native;
  const html = block.rendered ?? block.mathml;
  const label = block.tex ?? "Equation";
  const island = html ? host.renderIsland?.({ kind: "math", html, title: label }) : null;
  if (island) return <ReaderFrame accessibilityLabel={label}>{island}</ReaderFrame>;
  // Without a WebView island, show the TeX source; MathML-only equations show flat text or a
  // placeholder (a flattened fraction or script would read as a different formula).
  const source =
    block.tex ??
    (block.mathml === undefined ? null : mathmlToPlainText(block.mathml)) ??
    "[equation]";
  const typography = {
    color: theme.colors.foreground,
    fontFamily: theme.fonts.mono,
    fontSize: theme.fontSize * 0.9,
  };
  const width = measureRichContentWidth(
    { runs: [{ text: source }], actions: {}, attachments: [] },
    typography,
    native,
  );
  return (
    <ScrollView layout={{ flex: 0 }} showsHorizontalScrollIndicator={false}>
      <ScrollViewContent layout={{ width, flexDirection: "row" }}>
        <RichText accessibilityLabel={label} selectable typography={typography}>
          {source}
        </RichText>
      </ScrollViewContent>
    </ScrollView>
  );
}

export function HtmlBlock({ block }: { readonly block: Block<"html"> }) {
  const { host } = useReaderNative();
  return (
    <>{host.renderIsland?.({ kind: "html", html: block.html, title: block.reason }) ?? null}</>
  );
}
