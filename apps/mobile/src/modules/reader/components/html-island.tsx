// App-owned bridge retains the existing ReaderNativeHost.renderIsland contract and body sizing.
import { useCallback, useId, useMemo, useState } from "react";
import { ReaderHost } from "@pages/mobile-reader";
import { READER_DOCUMENT_HTML } from "../../../../.nitro/reader-shell";
import { parseReaderMessage } from "../browser/protocol";
export type HtmlIslandProps = {
  kind: "html" | "math" | "embed";
  html?: string;
  frameUrl?: string;
  aspectRatio?: number;
  colorScheme: "dark" | "light";
  fontSizePx: number;
  title: string;
  openUrl: (url: string) => void;
};
export default function HtmlIsland({
  kind,
  html,
  frameUrl,
  aspectRatio,
  colorScheme,
  fontSizePx,
  title,
  openUrl,
}: HtmlIslandProps) {
  const componentId = useId();
  const contentJson = JSON.stringify({
    kind: "island",
    islandKind: kind,
    html,
    frameUrl,
    aspectRatio,
    title,
  });
  // A recycled block can replace its content while retaining this React component. Keep a new
  // document identity for that content, but leave theme/font updates on the independent channel.
  const [identity, setIdentity] = useState({ contentJson, version: 0 });
  if (identity.contentJson !== contentJson)
    setIdentity({ contentJson, version: identity.version + 1 });
  const documentId = `${componentId}:${identity.version}`;
  const documentJson = useMemo(
    () => JSON.stringify({ ...JSON.parse(contentJson), id: documentId }),
    [contentJson, documentId],
  );
  const stateJson = useMemo(
    () => JSON.stringify({ colorScheme, fontSizePx, bottomInset: 0 }),
    [colorScheme, fontSizePx],
  );
  const [height, setHeight] = useState(1);
  const [generation, setGeneration] = useState(0);
  const onMessage = useCallback(
    (raw: string) => {
      const message = parseReaderMessage(raw, documentId);
      if (!message) return;
      if (message.type === "height") setHeight(message.height);
      else if (message.type === "openUrl") openUrl(message.url);
      else if (message.type === "terminated") setGeneration((value) => value + 1);
      else if (message.type === "error") console.error("Reader island:", message.message);
    },
    [documentId, openUrl],
  );
  return (
    <ReaderHost
      key={`${documentId}:${generation}`}
      documentHtml={READER_DOCUMENT_HTML}
      documentJson={documentJson}
      stateJson={stateJson}
      scrollEnabled={false}
      isReaderRoot={false}
      onMessage={onMessage}
      layout={{ width: "100%", height }}
    />
  );
}
