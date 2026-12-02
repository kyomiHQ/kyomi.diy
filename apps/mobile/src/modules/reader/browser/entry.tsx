// App-owned ReactDOM host reuses the current DOM article/island components and callbacks.
import { useMemo, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import ArticleBody from "../components/article-body.dom";
import HtmlIsland from "../components/html-island.dom";
import type { ReaderBridgeMessage, ReaderDocument, ReaderSettings } from "./document";
declare global {
  interface Window {
    __pagesReaderSend: (event: ReaderBridgeMessage) => void;
    __pagesReaderSnapshot: () => { document?: ReaderDocument; settings?: ReaderSettings };
    __pagesReaderReceive: (kind: "document" | "settings", json: string) => void;
  }
}
const snapshot = () => window.__pagesReaderSnapshot();
const subscribe = (onChange: () => void) => {
  window.addEventListener("pages-reader-state", onChange);
  return () => window.removeEventListener("pages-reader-state", onChange);
};
function ReaderApp() {
  const { document, settings } = useSyncExternalStore(subscribe, snapshot);
  const { onReady, openUrl, onReadingProgress } = useMemo(() => {
    const documentId = document?.id;
    return {
      onReady: () => window.__pagesReaderSend({ type: "ready", documentId }),
      openUrl: (url: string) => window.__pagesReaderSend({ type: "openUrl", url, documentId }),
      onReadingProgress: (sample: { progress: number; completed: boolean }) =>
        window.__pagesReaderSend({ type: "progress", ...sample, documentId }),
    };
  }, [document?.id]);
  if (!document || !settings) return null;
  if (document.kind === "article")
    return (
      <ArticleBody
        key={document.id}
        {...document}
        {...settings}
        onReady={onReady}
        onReadingProgress={onReadingProgress}
        openUrl={openUrl}
      />
    );
  return (
    <HtmlIsland
      key={document.id}
      kind={document.islandKind}
      html={document.html}
      frameUrl={document.frameUrl}
      aspectRatio={document.aspectRatio}
      title={document.title}
      colorScheme={settings.colorScheme}
      fontSizePx={settings.fontSizePx}
      openUrl={openUrl}
    />
  );
}
window.addEventListener("error", () =>
  window.__pagesReaderSend({ type: "error", message: "Reader document could not be rendered" }),
);
window.addEventListener("unhandledrejection", () =>
  window.__pagesReaderSend({ type: "error", message: "Reader content could not be rendered" }),
);
const root = document.getElementById("root");
if (!root) throw new Error("Reader root is missing");
createRoot(root).render(<ReaderApp />);
