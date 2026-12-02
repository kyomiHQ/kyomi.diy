import { normalizeSanitizedArticleRoot, sanitizeArticleHtmlFragment } from "../../sanitization";

/** Same article HTML policy as the API sanitizer; runs in the browser. */
export function sanitizeReaderArticleHtml(dirty: string): string {
  if (typeof document === "undefined") {
    throw new Error(
      "@pages/reader: sanitizeReaderArticleHtml requires a browser DOM. " +
        "Use `@pages/reader/web` from client components (or a Vitest jsdom environment).",
    );
  }
  const tpl = document.createElement("template");
  tpl.innerHTML = sanitizeArticleHtmlFragment(dirty);
  normalizeSanitizedArticleRoot(tpl.content);
  return tpl.innerHTML;
}
