// Self-contained browser reader; require matching app-local React and ReactDOM versions.
import { READER_BOOTSTRAP } from "../src/modules/reader/browser/bootstrap";
import { FONT_FAMILIES } from "../src/theme/font-tokens";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
const mobile = resolve(import.meta.dir, "..");
const repo = resolve(mobile, "../..");
const readerPackage = mobile;
const reactRoot = dirname(Bun.resolveSync("react/package.json", readerPackage));
const reactDOMRoot = dirname(Bun.resolveSync("react-dom/package.json", readerPackage));
const reactVersion = JSON.parse(await readFile(reactRoot + "/package.json", "utf8")).version;
const domVersion = JSON.parse(await readFile(reactDOMRoot + "/package.json", "utf8")).version;
if (reactVersion !== domVersion)
  throw new Error(`Reader browser React/ReactDOM must match: ${reactVersion} versus ${domVersion}`);
const root = mobile;
const browser = root + "/src/modules/reader/browser";
const result = await Bun.build({
  entrypoints: [browser + "/entry.tsx"],
  target: "browser",
  format: "iife",
  splitting: false,
  minify: true,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [
    {
      name: "reader-boundaries",
      setup(build) {
        build.onResolve(
          { filter: /^(react-native(?:\/|$)|expo(?:\/|$|-)|@expo\/|nitro-core|nitro-ui-)/ },
          (args) => {
            throw new Error("Native dependency in reader browser graph: " + args.path);
          },
        );
        build.onResolve({ filter: /^react-dom(?:\/.*)?$/ }, (args) => ({
          path: join(
            reactDOMRoot,
            args.path === "react-dom" ? "index.js" : args.path.slice(10) + ".js",
          ),
        }));
        build.onResolve({ filter: /^react(?:\/.*)?$/ }, (args) => ({
          path: join(reactRoot, args.path === "react" ? "index.js" : args.path.slice(6) + ".js"),
        }));
        build.onResolve({ filter: /^@\// }, (args) => {
          const rel = args.path.slice(2);
          const base = root + "/src/" + rel;
          for (const ext of ["", ".ts", ".tsx"])
            if (existsSync(base + ext)) return { path: base + ext };
          throw new Error("Browser graph cannot import native app boundary: " + args.path);
        });
        build.onResolve({ filter: /^@pages\// }, (args) => ({
          path: Bun.resolveSync(args.path, mobile),
        }));
      },
    },
  ],
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
let js = "",
  css = "";
const assets = [];
for (const out of result.outputs) {
  if (out.type.includes("javascript")) js += await out.text();
  else if (out.type.includes("css")) css += await out.text();
  else assets.push({ path: out.path, type: out.type });
}
if (assets.length) throw new Error("Unexpected external reader assets: " + JSON.stringify(assets));
if (!js || !css) throw new Error("Missing self-contained JS/CSS");
const fonts = [
  [FONT_FAMILIES.inter.regular, "@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf", 400],
  [FONT_FAMILIES.inter.semibold, "@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf", 600],
  [
    FONT_FAMILIES.newsreader.regular,
    "@expo-google-fonts/newsreader/400Regular/Newsreader_400Regular.ttf",
    400,
  ],
  [
    FONT_FAMILIES.jetbrainsMono.regular,
    "@expo-google-fonts/jetbrains-mono/400Regular/JetBrainsMono_400Regular.ttf",
    400,
  ],
] as const;
for (const [family, path, weight] of fonts) {
  const data = await readFile(Bun.resolveSync(path, mobile));
  css += `@font-face{font-family:${JSON.stringify(family)};font-weight:${weight};font-style:normal;font-display:swap;src:url(data:font/ttf;base64,${data.toString("base64")}) format('truetype')}`;
}
css += "html,body,#root{margin:0;width:100%;min-width:0}";
// No state/article payload is interpolated into HTML. Both channels arrive through quoted native JS.
// A nonce marks only our compiled script; source sanitization and native main-frame/origin checks
// remain the security boundary against imported article markup and embedded frame bridge messages.
const nonce = "pages-reader-app";
const csp = `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src https: http: data: blob:; media-src https: http: blob:; font-src data:; frame-src https:; connect-src https: http:; base-uri 'none'; form-action 'none'`;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=5"><meta http-equiv="Content-Security-Policy" content="${csp}"><style>${css.replaceAll("</style", "<\\/style")}</style></head><body><div id="root"></div><script nonce="${nonce}">${READER_BOOTSTRAP.replaceAll("</script", "<\\/script")}\n${js.replaceAll("</script", "<\\/script")}</script></body></html>`;
await mkdir(root + "/dist", { recursive: true });
await writeFile(root + "/dist/reader.html", html);
await mkdir(root + "/.nitro", { recursive: true });
await writeFile(
  root + "/.nitro/reader-shell.ts",
  "// Generated self-contained reader shell. Rebuild after DOM/CSS/font changes.\nexport const READER_DOCUMENT_HTML=" +
    JSON.stringify(html) +
    ";\n",
);
await writeFile(
  root + "/dist/build-report.json",
  JSON.stringify(
    {
      react: reactVersion,
      reactDOM: domVersion,
      bytes: Buffer.byteLength(html),
      jsBytes: Buffer.byteLength(js),
      cssBytes: Buffer.byteLength(css),
      externalAssets: assets,
      htmlSha256: new Bun.CryptoHasher("sha256").update(html).digest("hex"),
    },
    null,
    2,
  ) + "\n",
);
console.log(await Bun.file(root + "/dist/build-report.json").text());
