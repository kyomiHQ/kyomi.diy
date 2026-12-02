import { ReaderFrame } from "./frame";
import { View } from "nitro-ui-renderer";
import { Pressable } from "@pages/ui/native/pressable";
import { RichText } from "./rich-text";
import { useState, type ComponentType, type ReactNode } from "react";
import type { ReaderBlock } from "../../core/document";
import { useReaderNative } from "./context";
import { keyedByContent } from "../../core/keys";
import { CodeBlockView } from "./code";
import { Checkbox, Disclosure } from "./icons";
import { EmbedBlockView, LinkCardBlock } from "./embed";

import { HtmlBlock, MathBlock } from "./islands";
import { FigureBlock, GalleryBlock, MediaFileBlock } from "./media";
import { imageAspectRatio, useBodyTextStyle } from "./style";
import { DividerBlock, HeadingBlock, PullQuoteBlock } from "./typography";
import { inlinesToText } from "./text";
import { TableBlock } from "./table";
import { ProseRun } from "./prose";
import type { ReaderSegment } from "./plan";

type Block<T extends ReaderBlock["type"]> = Extract<ReaderBlock, { type: T }>;

function marker(ordered: boolean, start: number | undefined, index: number): string {
  return ordered ? `${(start ?? 1) + index}.` : "•";
}

function ListBlock({ block }: { readonly block: Block<"list"> }) {
  const { theme } = useReaderNative();
  const base = useBodyTextStyle();
  const widest = marker(block.ordered, block.start, Math.max(0, block.items.length - 1)).length;
  const markerWidth = Math.max(18, widest * theme.fontSize * 0.62 + 6);
  return (
    <ReaderFrame accessibilityRole="list" layout={{ gap: theme.blockGap * 0.4 }}>
      {keyedByContent(block.items).map(({ item, key, position: index }) => {
        const task = item.checked !== null;
        return (
          <View key={key} layout={{ flexDirection: "row" }}>
            {task ? (
              <ReaderFrame
                accessibilityLabel={item.checked ? "Done" : "To do"}
                accessible
                layout={{
                  alignItems: "center",
                  height: base.lineHeight,
                  justifyContent: "center",
                  width: markerWidth,
                }}
              >
                <Checkbox
                  background={theme.colors.background}
                  checked={Boolean(item.checked)}
                  color={item.checked ? theme.colors.foreground : theme.colors.muted}
                  size={Math.round(theme.fontSize * 0.8)}
                />
              </ReaderFrame>
            ) : (
              <RichText
                importantForAccessibility="no-hide-descendants"
                layout={{ width: markerWidth, paddingRight: 8 }}
                typography={{ ...base, textAlign: "right" }}
              >
                {marker(block.ordered, block.start, index)}
              </RichText>
            )}
            <View layout={{ flex: 1, gap: theme.blockGap * 0.4 }}>
              <Blocks blocks={item.children} compact />
            </View>
          </View>
        );
      })}
    </ReaderFrame>
  );
}

function QuoteBlock({ block }: { readonly block: Block<"quote"> }) {
  const { theme, host } = useReaderNative();
  const base = useBodyTextStyle();
  return (
    <ReaderFrame
      layout={{ gap: theme.blockGap * 0.6, paddingLeft: 14 }}
      edges={{ borderLeftColor: theme.colors.quoteRule, borderLeftWidth: 3 }}
    >
      <Blocks blocks={block.children} muted />
      {block.attribution?.length ? (
        <RichText
          accessibilityRole={block.citeUrl ? "link" : undefined}
          onPress={block.citeUrl ? () => host.openUrl(block.citeUrl as string) : undefined}
          typography={{ ...base, color: theme.colors.muted, fontSize: theme.fontSize * 0.85 }}
          inlines={block.attribution}
          prefix="— "
        ></RichText>
      ) : null}
    </ReaderFrame>
  );
}

function CalloutBlock({ block }: { readonly block: Block<"callout"> }) {
  const { theme } = useReaderNative();
  const base = useBodyTextStyle();
  const title = block.title?.length ? block.title : null;
  const fallbackTitle = block.variant[0]!.toUpperCase() + block.variant.slice(1);
  return (
    <ReaderFrame
      accessible={false}
      layout={{ gap: theme.blockGap * 0.5, padding: 14 }}
      style={{ background: theme.colors.callout[block.variant], cornerRadius: 10 }}
    >
      <RichText
        accessibilityRole="header"
        typography={{ ...base, fontFamily: theme.fonts.strong, fontSize: theme.fontSize * 0.9 }}
        inlines={title ?? undefined}
      >
        {fallbackTitle}
      </RichText>
      <Blocks blocks={block.children} />
    </ReaderFrame>
  );
}

function DetailsBlock({ block }: { readonly block: Block<"details"> }) {
  const { theme } = useReaderNative();
  const base = useBodyTextStyle();
  const [toggled, setToggled] = useState(false);
  const open = block.open !== toggled;
  return (
    <View
      layout={{ borderWidth: 1, overflow: "hidden" }}
      style={{ borderColor: theme.colors.border, cornerRadius: 10 }}
    >
      <Pressable
        accessibilityLabel={inlinesToText(block.summary)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setToggled((value) => !value)}
        layout={{ flexDirection: "row", gap: 8, padding: 12 }}
      >
        <View layout={{ height: base.lineHeight, justifyContent: "center" }}>
          <Disclosure
            color={theme.colors.muted}
            open={open}
            size={Math.round(theme.fontSize * 0.8)}
          />
        </View>
        <RichText
          layout={{ flex: 1 }}
          typography={{ ...base, fontFamily: theme.fonts.strong }}
          inlines={block.summary}
        ></RichText>
      </Pressable>
      {open ? (
        <View layout={{ gap: theme.blockGap * 0.6, paddingBottom: 12, paddingHorizontal: 12 }}>
          <Blocks blocks={block.children} />
        </View>
      ) : null}
    </View>
  );
}

function DefinitionListBlock({ block }: { readonly block: Block<"definitionList"> }) {
  const { theme } = useReaderNative();
  const base = useBodyTextStyle();
  return (
    <View layout={{ gap: theme.blockGap * 0.6 }}>
      {keyedByContent(block.items).map(({ item, key }) => (
        <View key={key} layout={{ gap: 4 }}>
          {item.terms.map((term, termIndex) => (
            <RichText
              key={termIndex}
              selectable
              typography={{ ...base, fontFamily: theme.fonts.strong }}
              inlines={term}
            ></RichText>
          ))}
          {item.definitions.map((definition, definitionIndex) => (
            <View key={definitionIndex} layout={{ gap: theme.blockGap * 0.4, paddingLeft: 16 }}>
              <Blocks blocks={definition} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function MediaTextBlock({ block }: { readonly block: Block<"mediaText"> }) {
  const { theme, host } = useReaderNative();
  const stacked = theme.columnWidth < 480;
  const mediaWidth = stacked ? theme.columnWidth : Math.round(theme.columnWidth * 0.4);
  const media = host.renderImage?.({
    image: block.image,
    aspectRatio: imageAspectRatio(block.image),
    accessibilityLabel: block.image.alt || undefined,
    radius: 6,
    fit: "cover",
    onPress: host.openImage ? () => host.openImage?.(block.image, undefined) : undefined,
  });
  const text = (
    <View layout={{ flex: 1, gap: theme.blockGap * 0.6 }}>
      <Blocks blocks={block.children} />
    </View>
  );
  const image = media ? <View layout={{ width: mediaWidth }}>{media}</View> : null;
  return (
    <View layout={{ flexDirection: stacked ? "column" : "row", gap: 14 }}>
      {block.mediaPosition === "start" || stacked ? image : null}
      {text}
      {block.mediaPosition === "end" && !stacked ? image : null}
    </View>
  );
}

function TableView({ block }: { readonly block: Block<"table"> }) {
  return (
    <TableBlock block={block} renderBlocks={(children) => <Blocks blocks={children} compact />} />
  );
}

function ParagraphBlock({ block }: { readonly block: Block<"paragraph"> }) {
  return <ProseRun blocks={[block]} />;
}

type BlockViews = {
  readonly [K in ReaderBlock["type"]]: ComponentType<{ readonly block: Block<K> }>;
};

const BLOCK_VIEWS: BlockViews = {
  paragraph: ParagraphBlock,
  heading: HeadingBlock,
  list: ListBlock,
  quote: QuoteBlock,
  pullQuote: PullQuoteBlock,
  divider: DividerBlock,
  code: CodeBlockView,
  math: MathBlock,
  table: TableView,
  figure: FigureBlock,
  gallery: GalleryBlock,
  video: MediaFileBlock,
  audio: MediaFileBlock,
  embed: EmbedBlockView,
  linkCard: LinkCardBlock,
  callout: CalloutBlock,
  details: DetailsBlock,
  definitionList: DefinitionListBlock,
  mediaText: MediaTextBlock,
  html: HtmlBlock,
};

export function BlockView({ block }: { readonly block: ReaderBlock }): ReactNode {
  // `BlockViews` pairs each type with its component; TypeScript cannot correlate the lookup with
  // `block` across the union, so the entry is widened to the union here.
  const Component = BLOCK_VIEWS[block.type] as ComponentType<{ readonly block: ReaderBlock }>;
  return <Component block={block} />;
}

/** Nested blocks (list items, quotes, callouts, cells). Consecutive paragraphs still share a `Text`. */
export function Blocks({
  blocks,
  compact = false,
  muted = false,
}: {
  readonly blocks: readonly ReaderBlock[];
  readonly compact?: boolean;
  readonly muted?: boolean;
}) {
  const { theme } = useReaderNative();
  const gap = compact ? theme.blockGap * 0.4 : theme.blockGap * 0.7;
  const groups: ReaderBlock[][] = [];
  for (const block of blocks) {
    const last = groups[groups.length - 1];
    if (block.type === "paragraph" && last?.[0]?.type === "paragraph") last.push(block);
    else groups.push([block]);
  }
  return (
    <View layout={{ gap }} style={{ opacity: muted ? 0.82 : 1 }}>
      {keyedByContent(groups).map(({ item: group, key }) =>
        group[0]!.type === "paragraph" ? (
          <ProseRun
            blocks={group as Extract<ReaderSegment, { kind: "prose" }>["blocks"]}
            key={key}
          />
        ) : (
          <BlockView block={group[0]!} key={key} />
        ),
      )}
    </View>
  );
}
