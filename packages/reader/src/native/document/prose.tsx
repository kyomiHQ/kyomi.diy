import { useMemo } from "react";
import { keyedByContent } from "../../core/keys";
import type { ReaderSegment } from "./plan";
import { useReaderNative } from "./context";
import { renderInlines } from "./inline-runs";
import { appendRichContent, emptyRichContent } from "./rich-model";
import { RichText } from "./rich-text";
import { useBodyTextStyle } from "./style";
/** One actual native attributed text view preserves selection and copy across paragraphs. */
export function ProseRun({
  blocks,
}: {
  readonly blocks: Extract<ReaderSegment, { kind: "prose" }>["blocks"];
}) {
  const native = useReaderNative();
  const { theme } = native;
  const base = useBodyTextStyle();
  const content = useMemo(() => {
    const out = emptyRichContent();
    for (const { item: block, position: index } of keyedByContent(blocks)) {
      if (index > 0)
        out.runs.push(
          { text: "\n" },
          { text: "\n", style: { fontSize: theme.blockGap, lineHeight: theme.blockGap } },
        );
      appendRichContent(
        out,
        renderInlines(block.children, { ...native, fontScale: theme.fontScale }, `r${index}`),
      );
    }
    return out;
  }, [blocks, native, theme]);
  return <RichText selectable typography={base} content={content} />;
}
