// Contracts: Pages article-body.dom.tsx, html-island.dom.tsx, lib/web-policy.ts.
export const READER_ORIGIN = "https://reader.pages.invalid";
export const READER_DOCUMENT = READER_ORIGIN + "/document";
export type ReaderMessage =
  | { type: "ready" }
  | { type: "progress"; progress: number; completed: boolean }
  | { type: "openUrl"; url: string }
  | { type: "height"; height: number }
  | { type: "error"; message: string }
  | { type: "terminated" };
export function parseReaderMessage(raw: string, expectedDocumentId: string): ReaderMessage | null {
  let item: unknown;
  try {
    item = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof item !== "object" || item === null) return null;
  const v = item as Record<string, unknown>;
  // Native startup errors have no document id; content callbacks always do.
  if (v.documentId !== expectedDocumentId && !(v.type === "error" && v.documentId === undefined))
    return null;
  switch (v.type) {
    case "terminated":
      return { type: "terminated" };
    case "ready":
      return { type: "ready" };
    case "progress":
      return typeof v.progress === "number" &&
        Number.isFinite(v.progress) &&
        v.progress >= 0 &&
        v.progress <= 1 &&
        typeof v.completed === "boolean"
        ? { type: "progress", progress: v.progress, completed: v.completed }
        : null;
    case "height":
      return typeof v.height === "number" && Number.isFinite(v.height) && v.height > 0
        ? { type: "height", height: v.height }
        : null;
    case "openUrl": {
      if (typeof v.url !== "string") return null;
      try {
        const url = new URL(v.url);
        return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password
          ? { type: "openUrl", url: v.url }
          : null;
      } catch {
        return null;
      }
    }
    case "error":
      return typeof v.message === "string" ? { type: "error", message: v.message } : null;
    default:
      return null;
  }
}
export function acceptsFrame(main: boolean, origin: string) {
  return main && origin === READER_ORIGIN;
}
export function allowsNavigation(main: boolean, raw: string): boolean {
  try {
    const url = new URL(raw);
    if (!main)
      return (
        (url.protocol === "https:" && url.origin !== READER_ORIGIN) || url.href === "about:blank"
      );
    return url.origin === READER_ORIGIN && url.pathname === "/document" && !url.search;
  } catch {
    return false;
  }
}
