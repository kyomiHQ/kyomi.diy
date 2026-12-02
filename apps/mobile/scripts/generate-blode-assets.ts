// Extension stage for existing packages/ui/scripts/generate-blode-native.ts output.
// The original generator already reads Blode SVG geometry and produces shared path records;
// this stage emits Nitro's supported static SVG assets from those same records (no new artwork).
import { mkdirSync, writeFileSync } from "node:fs";
import * as icons from "@pages/ui/icons/blode-native";
const output = new URL("../src/components/icons/assets/blode/", import.meta.url);
mkdirSync(output, { recursive: true });
const entries = Object.entries(icons).filter(
  ([, v]) => v && typeof v === "object" && "paths" in v,
) as [string, icons.BlodeNativeIcon][];
const escape = (value: string) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
for (const [name, icon] of entries) {
  const paths = icon.paths
    .map(
      (path) =>
        `<path d="${escape(path.d)}" ${path.stroke ? `fill="none" stroke="#000000" stroke-width="${icons.BLODE_STROKE_WIDTH}"${path.stroke.linecap ? ' stroke-linecap="round"' : ""}${path.stroke.linejoin ? ' stroke-linejoin="round"' : ""}` : `fill="#000000"${path.fillRule ? ' fill-rule="evenodd"' : ""}`}/>`,
    )
    .join("");
  writeFileSync(
    new URL(`${name}.svg`, output),
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="${icon.viewBox}">${paths}</svg>\n`,
  );
}
const source = `// Generated from the existing shared Blode geometry; do not hand-edit assets.\nimport * as icons from "@pages/ui/icons/blode-native";\nimport type { BlodeNativeIcon } from "@pages/ui/icons/blode-native";\n${entries.map(([name]) => `import ${name} from "./${name}.svg";`).join("\n")}\nfunction signature(icon: BlodeNativeIcon) { return JSON.stringify([icon.viewBox,icon.paths.map(p=>[p.d,p.fillRule,p.stroke?.linecap,p.stroke?.linejoin])]); }\nconst assets = new Map([${entries.map(([name]) => `[signature(icons.${name}),${name}] as const`).join(",")}]);\nexport function getBlodeAsset(icon: BlodeNativeIcon) {\n const image=assets.get(signature(icon));\n if(!image) throw new Error("Blode glyph not in the generated Nitro asset map; regenerate the shared icon set.");\n return image;\n}\n`;
writeFileSync(new URL("index.ts", output), source);
console.log(
  JSON.stringify({
    icons: entries.length,
    paths: entries.reduce((n, [, v]) => n + v.paths.length, 0),
    strokeWidth: icons.BLODE_STROKE_WIDTH,
  }),
);
