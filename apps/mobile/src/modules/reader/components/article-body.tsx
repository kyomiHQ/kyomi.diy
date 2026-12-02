// Custom native view: https://nitro-ui.com/docs/native-modules. Browser components remain unchanged
// except injected apiOrigin; no publisher content is concatenated into executable HTML/JavaScript.
import { useCallback, useMemo, useState } from "react";
import type { SharedViewProps } from "nitro-ui-renderer";
import type { ReaderContent } from "@pages/reader";
import { ReaderHost } from "@pages/mobile-reader";
import { resolveMobileApiUrl } from "@lib/api";
import { READER_DOCUMENT_HTML } from "../../../../.nitro/reader-shell";
import { parseReaderMessage } from "../browser/protocol";
export type ArticleBodyProps = Pick<SharedViewProps, "layout" | "style"> & {
  documentId: string;
  platform: "ios" | "android";
  bottomInset: number;
  colorScheme: "dark" | "light";
  faviconUrls: readonly string[];
  feedTitle: string;
  fontSizePx: number;
  initialProgress?: number;
  onReady?: () => void;
  onReadingProgress?: (sample: { progress: number; completed: boolean }) => void;
  openUrl: (url: string) => void;
  reader: ReaderContent;
  title: string;
};
export default function ArticleBody({
  documentId,
  platform,
  bottomInset,
  colorScheme,
  faviconUrls,
  feedTitle,
  fontSizePx,
  initialProgress,
  onReady,
  onReadingProgress,
  openUrl,
  reader,
  title,
  layout,
  style,
}: ArticleBodyProps) {
  const [generation, setGeneration] = useState(0);
  const documentJson = useMemo(
    () =>
      JSON.stringify({
        kind: "article",
        id: documentId,
        platform,
        apiOrigin: new URL(resolveMobileApiUrl("/api/")).origin,
        faviconUrls,
        feedTitle,
        initialProgress,
        reader,
        title,
      }),
    [documentId, platform, faviconUrls, feedTitle, initialProgress, reader, title],
  );
  const stateJson = useMemo(
    () => JSON.stringify({ bottomInset, colorScheme, fontSizePx }),
    [bottomInset, colorScheme, fontSizePx],
  );
  const onMessage = useCallback(
    (raw: string) => {
      const message = parseReaderMessage(raw, documentId);
      if (!message) return;
      if (message.type === "terminated") setGeneration((value) => value + 1);
      else if (message.type === "ready") onReady?.();
      else if (message.type === "progress")
        onReadingProgress?.({ progress: message.progress, completed: message.completed });
      else if (message.type === "openUrl") openUrl(message.url);
      else if (message.type === "error") console.error("Reader document:", message.message);
    },
    [documentId, onReady, onReadingProgress, openUrl],
  );
  return (
    <ReaderHost
      key={`${documentId}:${generation}`}
      documentHtml={READER_DOCUMENT_HTML}
      documentJson={documentJson}
      stateJson={stateJson}
      scrollEnabled
      isReaderRoot
      onMessage={onMessage}
      layout={{ flex: 1, ...layout }}
      style={style}
    />
  );
}
