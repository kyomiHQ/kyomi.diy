// Source: existing apps/mobile/src/components/icons/empty-state.tsx + empty-state-scenes/*.
// Authoring sources retain all scene geometry/theme values; serialize standardSVG then rasterize at1x/2x/3x.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { EmptyStateIllustration } from "../assets/empty-state-sources/empty-state";
import { SCENES } from "../assets/empty-state-sources/empty-state-scenes";
const output = new URL("../src/components/icons/assets/empty-state/", import.meta.url);
mkdirSync(output, { recursive: true });
const names = Object.keys(SCENES) as (keyof typeof SCENES)[];
for (const name of names)
  for (const dark of [false, true]) {
    const file = new URL(`${name}-${dark ? "dark" : "light"}.svg`, output);
    const svg = renderToStaticMarkup(
      createElement(EmptyStateIllustration, { scene: name, size: 192, isDarkTheme: dark }),
    );
    writeFileSync(file, svg + "\n");
    for (const scale of [1, 2, 3]) {
      const filename = `${name}-${dark ? "dark" : "light"}${scale === 1 ? "" : `@${scale}x`}.png`;
      const result = spawnSync(
        "magick",
        [
          "-background",
          "none",
          "-density",
          String(96 * scale),
          file.pathname,
          "-depth",
          "8",
          new URL(filename, output).pathname,
        ],
        { encoding: "utf8" },
      );
      if (result.status !== 0) throw new Error(result.stderr);
    }
  }
const index = `// Generated from original scene geometry; edit authoring sources, then regenerate.\n${names.flatMap((name) => ["light", "dark"].map((theme) => `import ${name.replaceAll("-", "_")}_${theme} from "./${name}-${theme}.png";`)).join("\n")}\nexport const EMPTY_STATE_ASSETS = {\n${names.map((name) => ` ${JSON.stringify(name)}: { light: ${name.replaceAll("-", "_")}_light, dark: ${name.replaceAll("-", "_")}_dark },`).join("\n")}\n} as const;\nexport type EmptyStateScene = keyof typeof EMPTY_STATE_ASSETS;\n`;
writeFileSync(new URL("index.ts", output), index);
console.log(
  JSON.stringify({
    scenes: names.length,
    themedAssets: names.length * 2,
    pixels: [192, 384, 576],
    scales: [1, 2, 3],
    source: "original scene JSX, path strings, gradient and theme data",
  }),
);
