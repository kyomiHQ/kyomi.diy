import { Sanitizer } from "neosanitize";
import { isTrustedKatexStyle } from "../web/document/katex-html";
import {
  ARTICLE_HTML_ALLOWED_ATTR,
  ARTICLE_HTML_ALLOWED_TAGS,
  ARTICLE_HTML_TAG_ATTRS,
} from "../sanitization/article-policy";

// WebView Markdown includes compiler-generated KaTeX layout. Keep its span styles and
// drawing primitives. Styles must pass the same strict property/value policy as trusted math.
const policy = Sanitizer.builder()
  .allow([...ARTICLE_HTML_ALLOWED_TAGS])
  .allow("*", ARTICLE_HTML_ALLOWED_ATTR)
  .allow("span", ["style"])
  .allow("svg", ["xmlns", "width", "height", "viewBox", "preserveAspectRatio"])
  .allow("path", ["d"])
  .allow("line", ["x1", "y1", "x2", "y2", "stroke-width"])
  .transformAttribute(({ name, value }) =>
    name === "style" && !isTrustedKatexStyle(value) ? null : undefined,
  );
for (const [tag, attributes] of Object.entries(ARTICLE_HTML_TAG_ATTRS)) {
  policy.allow(tag, attributes);
}
const sanitizer = policy.build();

/** Parse untrusted HTML before embedding it; regex deletion can create new executable markup. */
export function stripDangerousMarkupForWebViewFragment(html: string): string {
  return sanitizer.sanitize(html);
}
