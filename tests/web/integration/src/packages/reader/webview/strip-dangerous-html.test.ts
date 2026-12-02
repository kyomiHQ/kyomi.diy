import { describe, expect, test } from "vitest";
import { stripDangerousMarkupForWebViewFragment } from "@pages/reader/webview";

describe("stripDangerousMarkupForWebViewFragment", () => {
  test("removes script tags", () => {
    const html = "<p>x</p><script>evil()</script><p>y</p>";
    expect(stripDangerousMarkupForWebViewFragment(html)).not.toContain("<script");
    expect(stripDangerousMarkupForWebViewFragment(html)).toContain("<p>x</p>");
    expect(stripDangerousMarkupForWebViewFragment(html)).toContain("<p>y</p>");
  });

  test("strips inline event handlers", () => {
    const html = '<img src="x" onerror="evil()">';
    const out = stripDangerousMarkupForWebViewFragment(html);
    expect(out).not.toContain("onerror");
  });
});

test.each([
  '<img o onfoo="x"nerror="evil()" src="https://example.com/a">',
  '<img onerror="evil()" ononerror="evil()"error="evil()" src="https://example.com/x">',
  "<script>evil()</script ><p>safe</p>",
  "<svg><foreignObject><script>evil()</script></foreignObject></svg>",
  '<a href="java&#x73;cript:evil()">link</a>',
  '<span style="background:url(javascript:evil())">safe</span>',
])("rejects parser-level bypass %s", (html) => {
  const output = stripDangerousMarkupForWebViewFragment(html);
  expect(output).not.toMatch(/onerror|ononerror|<script|foreignObject|javascript:/i);
});

test.each([
  "position:fixed;top:0;left:0;width:100%;height:100%;opacity:0",
  "background-image:url(https://evil.example/track)",
  String.raw`background-image:u\72l(https://evil.example/track)`,
  "position:absolute;top:0;left:0",
  "opacity:0",
])("drops non-math span style %s", (style) => {
  expect(stripDangerousMarkupForWebViewFragment(`<span style="${style}">read</span>`)).toBe(
    "<span>read</span>",
  );
});

test("keeps the bounded KaTeX length/relative-position declarations", () => {
  const html = '<span style="position:relative;height:1.5em;top:-0.2em;">x</span>';
  const output = stripDangerousMarkupForWebViewFragment(html);
  expect(output).toBe('<span style="position: relative; height: 1.5em; top: -0.2em">x</span>');
  expect(stripDangerousMarkupForWebViewFragment(output)).toBe(output);
});
