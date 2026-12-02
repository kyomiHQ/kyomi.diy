import type { ReaderContent } from "@pages/reader";
export type ArticleDocument = {
  kind: "article";
  id: string;
  platform: "ios" | "android";
  apiOrigin: string;
  faviconUrls: readonly string[];
  feedTitle: string;
  title: string;
  initialProgress?: number;
  reader: ReaderContent;
};
export type IslandDocument = {
  kind: "island";
  id: string;
  islandKind: "html" | "math" | "embed";
  html?: string;
  frameUrl?: string;
  aspectRatio?: number;
  title: string;
};
export type ReaderDocument = ArticleDocument | IslandDocument;
export type ReaderSettings = {
  colorScheme: "dark" | "light";
  fontSizePx: number;
  bottomInset: number;
};
export type ReaderBridgeMessage = { documentId?: string } & (
  | { type: "ready" }
  | { type: "progress"; progress: number; completed: boolean }
  | { type: "openUrl"; url: string }
  | { type: "height"; height: number }
  | { type: "error"; message: string }
);
