/** Review the retained SVG authoring sources without a native runtime. */
import { createElement } from "react";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { EmptyStateIllustration } from "../assets/empty-state-sources/empty-state";
const [outDir = "empty-state-gallery", ...only] = process.argv.slice(2);
const { EMPTY_STATES } = await import("../src/modules/inbox/components/empty-state-content");

const names = (Object.keys(EMPTY_STATES) as (keyof typeof EMPTY_STATES)[]).filter(
  (name) => only.length === 0 || only.includes(name),
);

let cardCount = 0;

function card(name: keyof typeof EMPTY_STATES, mode: "dark" | "light") {
  cardCount += 1;
  // useId repeats across separate renders, and duplicate gradient ids resolve to the first in the page.
  const art = renderToStaticMarkup(
    createElement(EmptyStateIllustration, { scene: name, size: 176, isDarkTheme: mode === "dark" }),
  ).replace(
    /((?:empty-state|drive)-(?:back|front|stroke|face|bevel|lip)-[A-Za-z0-9_]+)/g,
    `$1-${cardCount}`,
  );
  const { header, description } = EMPTY_STATES[name];
  const dark = mode === "dark";
  return `<div class="card ${mode}"><div class="art">${art}</div><h3>${header}</h3><p>${description.replaceAll("\n", "<br>")}</p><code>${name}</code></div>`;
}

const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#888;font-family:-apple-system,Helvetica,Arial,sans-serif;padding:24px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;width:1328px}
.pair{display:grid;grid-template-columns:1fr 1fr}
.card{height:330px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;position:relative}
.card.light{background:#fff;color:#000}.card.dark{background:#0a0a0a;color:#fff}
.art{margin-bottom:20px;line-height:0}
h3{margin:0 0 8px;font-size:22px;font-weight:700;letter-spacing:-.01em}
p{margin:0;font-size:15px;line-height:20px;text-align:center;color:#8a8a8a}
code{position:absolute;left:10px;bottom:8px;font-size:10px;color:#8a8a8a}
</style><div class="grid">${names
  .map((name) => `<div class="pair">${card(name, "light")}${card(name, "dark")}</div>`)
  .join("")}</div>`;

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "index.html"), html);
console.log(`${names.length} scenes -> ${join(outDir, "index.html")}`);
