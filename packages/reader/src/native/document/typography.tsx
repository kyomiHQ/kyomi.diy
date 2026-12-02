import { ReaderFrame } from "./frame";
import { RichText } from "./rich-text";
import type { ReaderBlock } from "../../core/document";
import { useReaderNative } from "./context";

import { useBodyTextStyle } from "./style";

type Block<T extends ReaderBlock["type"]> = Extract<ReaderBlock, { type: T }>;

const HEADING_SCALE = [0, 0, 1.45, 1.28, 1.14, 1.04, 1] as const;

export function HeadingBlock({ block }: { readonly block: Block<"heading"> }) {
  const { theme } = useReaderNative();
  const base = useBodyTextStyle();
  const size = theme.fontSize * (HEADING_SCALE[block.level] ?? 1);
  return (
    <RichText
      accessibilityRole="header"
      selectable
      layout={{ marginTop: theme.blockGap * 0.6 }}
      typography={{
        ...base,
        fontFamily: theme.fonts.heading,
        fontSize: size,
        lineHeight: Math.round(size * 1.25),
      }}
      inlines={block.children}
    ></RichText>
  );
}

export function PullQuoteBlock({ block }: { readonly block: Block<"pullQuote"> }) {
  const { theme } = useReaderNative();
  const base = useBodyTextStyle();
  const size = theme.fontSize * 1.3;
  return (
    <ReaderFrame
      layout={{ gap: 6, paddingVertical: theme.blockGap * 0.8 }}
      style={{ borderColor: theme.colors.border }}
      edges={{ borderBottomWidth: 1, borderTopWidth: 1 }}
    >
      <RichText
        selectable
        typography={{
          ...base,
          fontFamily: theme.fonts.heading,
          fontSize: size,
          fontStyle: "italic",
          lineHeight: Math.round(size * 1.4),
        }}
        inlines={block.children}
      ></RichText>
      {block.attribution?.length ? (
        <RichText
          typography={{ ...base, color: theme.colors.muted, fontSize: theme.fontSize * 0.85 }}
          inlines={block.attribution}
          prefix="— "
        ></RichText>
      ) : null}
    </ReaderFrame>
  );
}

export function DividerBlock() {
  const { theme } = useReaderNative();
  return (
    <ReaderFrame
      importantForAccessibility="no-hide-descendants"
      layout={{
        alignSelf: "center",
        height: 1,
        marginVertical: theme.blockGap * 0.6,
        width: "40%",
      }}
      style={{ background: theme.colors.border }}
    />
  );
}
