import { Platform as NativeFontPlatform, Platform } from "nitro-ui-core";
import { nativePlatform } from "@lib/platform";
import { RemoteImage } from "@ui/remote-image";
import { useCallback, useMemo, useRef, useState } from "react";
import { View } from "nitro-ui-renderer";
import { Text } from "@ui/text";
import { useWindowDimensions } from "@hooks/use-window-dimensions";
import { useReducedMotion } from "@hooks/use-reduced-motion";
import {
  NativeDocumentBody,
  createReaderNativeTheme,
  type NativeDocumentBodyHandle,
  type NativeReadingSample,
  type ReaderFootnote,
  type ReaderNativeHost,
} from "@pages/reader/native";
import type { ReaderDocument } from "@pages/reader/document";
import { normalizeSafeHttpUrl } from "@pages/reader/core";
import { openExternalLink } from "@/lib/external-link";
import { FONT_FAMILIES, FONT_ASSETS_BY_FAMILY } from "@/theme/fonts";
import { getMobileReaderLayout } from "../lib/layout";
import { readerCanvas } from "../lib/theme";
import { writeReaderPosition } from "../lib/position";
import HtmlIsland from "./html-island";
import { FootnoteSheet } from "./footnote-sheet";
import { ImageViewer, type ImageViewerState } from "./image-viewer";
import { createReaderImageRenderer } from "./reader-image";

const mobileReaderLayout = getMobileReaderLayout(NativeFontPlatform.OS);

type NativeArticleBodyProps = {
  readonly articleId: string;
  readonly bottomInset: number;
  readonly colorScheme: "dark" | "light";
  readonly document: ReaderDocument;
  readonly faviconUrls: readonly string[];
  readonly feedTitle: string;
  /** Body text size in points. */
  readonly fontSizePx: number;
  /** Restore here (0..1) instead of the locally saved row, so a position follows the reader across devices. */
  readonly initialProgress?: number;
  readonly onReadingProgress?: (sample: NativeReadingSample) => void;
  readonly onReady?: () => void;
  readonly title: string;
  readonly topInset: number;
};

function shareUrl(raw: string) {
  const url = normalizeSafeHttpUrl(raw);
  if (!url) return;

  void nativePlatform.share(Platform.OS === "ios" ? { url } : { message: url });
}

export function NativeArticleBody({
  articleId,
  bottomInset,
  colorScheme,
  document,
  faviconUrls,
  feedTitle,
  fontSizePx,
  initialProgress,
  onReadingProgress,
  onReady,
  title,
  topInset,
}: NativeArticleBodyProps) {
  const { width, fontScale } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const listRef = useRef<NativeDocumentBodyHandle>(null);
  const [viewer, setViewer] = useState<ImageViewerState | null>(null);
  const [footnote, setFootnote] = useState<ReaderFootnote | null>(null);
  const inset = mobileReaderLayout.contentInsetPx;

  const theme = useMemo(
    () =>
      createReaderNativeTheme({
        availableWidth: width - inset * 2,
        colors: { background: readerCanvas[colorScheme] },
        blockGap: mobileReaderLayout.body.blockGapPx,
        fontSize: fontSizePx,
        fontScale,
        fonts: {
          body: FONT_FAMILIES.newsreader.regular,
          heading: FONT_FAMILIES.newsreader.semibold,
          italic: FONT_FAMILIES.newsreader.italic,
          strongItalic: FONT_FAMILIES.newsreader.boldItalic,
          mono: FONT_FAMILIES.jetbrainsMono.regular,
          sans: FONT_FAMILIES.inter.medium,
          strong: FONT_FAMILIES.newsreader.bold,
        },
        inset,
        lineHeight: mobileReaderLayout.body.lineHeight,
        reduceMotion,
        scheme: colorScheme,
      }),
    [colorScheme, fontSizePx, fontScale, inset, reduceMotion, width],
  );

  const host = useMemo<ReaderNativeHost>(
    () => ({
      native: nativePlatform,
      resolveFont: (family) => FONT_ASSETS_BY_FAMILY[family as keyof typeof FONT_ASSETS_BY_FAMILY],
      openFootnote: setFootnote,
      openImage: (image, caption) => setViewer({ caption, image }),
      copyText: async (text) => {
        nativePlatform.copyText(text);
      },
      openUrl: openExternalLink,
      renderImage: createReaderImageRenderer({
        background: theme.colors.codeBackground,
        reduceMotion,
      }),
      renderIsland: (island) => (
        <HtmlIsland
          aspectRatio={island.kind === "embed" ? island.aspectRatio : undefined}
          colorScheme={colorScheme}
          fontSizePx={fontSizePx}
          frameUrl={island.kind === "embed" ? island.frameUrl : undefined}
          html={island.kind === "embed" ? undefined : island.html}
          kind={island.kind}
          openUrl={openExternalLink}
          title={island.title}
        />
      ),
      shareUrl,
    }),
    [colorScheme, fontSizePx, reduceMotion, theme.colors.codeBackground],
  );

  const sheetContext = useMemo(
    () => ({
      footnotes: Object.fromEntries(document.footnotes.map((item) => [item.id, item])),
      host: { ...host, openFootnote: undefined },
      theme,
    }),
    [document.footnotes, host, theme],
  );

  const closeFootnote = useCallback(() => setFootnote(null), []);
  const closeViewer = useCallback(() => setViewer(null), []);
  const onScrollIndexChange = useCallback(
    (index: number) => writeReaderPosition(articleId, index),
    [articleId],
  );

  const faviconUrl = faviconUrls[0];
  const header = (
    <View
      layout={{
        alignSelf: "center",
        marginBottom: mobileReaderLayout.headerBottomMarginPx,
        paddingTop: topInset + inset,
        width: theme.columnWidth,
      }}
    >
      <View
        layout={{
          alignItems: "center",
          flexDirection: "row",
          gap: 8,
          marginBottom: mobileReaderLayout.source.marginBottomPx,
        }}
      >
        {faviconUrl ? (
          <RemoteImage
            url={faviconUrl}
            accessible={false}
            resizeMode="contain"
            layout={{ height: 20, width: 20 }}
            style={{ cornerRadius: 3 }}
          />
        ) : null}
        <Text
          maxFontSizeMultiplier={theme.maxFontSizeMultiplier}
          color={theme.colors.muted}
          font={FONT_ASSETS_BY_FAMILY[FONT_FAMILIES.inter.semibold]}
          fontSize={mobileReaderLayout.source.fontSizePx}
          tracking={0.14}
        >
          {feedTitle}
        </Text>
      </View>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.6}
        selectable
        color={theme.colors.foreground}
        font={FONT_ASSETS_BY_FAMILY[FONT_FAMILIES.inter.semibold]}
        fontSize={mobileReaderLayout.title.minFontSizePx + 4}
        tracking={-0.012 * (mobileReaderLayout.title.minFontSizePx + 4)}
        lineHeight={Math.round(
          (mobileReaderLayout.title.minFontSizePx + 4) * mobileReaderLayout.title.lineHeight,
        )}
      >
        {title}
      </Text>
    </View>
  );

  return (
    <View style={{ background: readerCanvas[colorScheme] }} layout={{ flex: 1 }}>
      <NativeDocumentBody
        // A new article or recompiled document remounts the body, so block-local state (open
        // details, gallery page) never carries over by position.
        key={`${articleId}:${document.compiler.version}`}
        ref={listRef}
        bottomInset={bottomInset}
        document={document}
        header={header}
        host={host}
        initialProgress={initialProgress}
        inset={inset}
        onFirstContentLayout={onReady}
        onReadingProgress={onReadingProgress}
        onScrollIndexChange={onScrollIndexChange}
        theme={theme}
      />
      <FootnoteSheet context={sheetContext} footnote={footnote} onClose={closeFootnote} />
      <ImageViewer onClose={closeViewer} state={viewer} />
    </View>
  );
}
