import { JSDOM, VirtualConsole } from "jsdom";
import { mkdtemp, mkdir, readFile, copyFile, symlink, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type {
  ReaderDocument,
  ReaderSettings,
} from "../../../../apps/mobile/src/modules/reader/browser/document";
import { parseReaderMessage } from "../../../../apps/mobile/src/modules/reader/browser/protocol";
let compiled: Promise<string> | undefined;
/** Run the actual producer in an isolated mobile directory; never write production dist/.nitro. */
function readerHTML() {
  return (compiled ??= (async () => {
    const temporary = await mkdtemp(join(tmpdir(), "pages-reader-browser-fixture-"));
    const mobile = resolve(import.meta.dir, "../../../../apps/mobile");
    try {
      await mkdir(join(temporary, "scripts"));
      await copyFile(
        join(mobile, "scripts/build-reader.ts"),
        join(temporary, "scripts/build-reader.ts"),
      );
      await symlink(join(mobile, "src"), join(temporary, "src"), "dir");
      await symlink(join(mobile, "node_modules"), join(temporary, "node_modules"), "dir");
      await copyFile(join(mobile, "package.json"), join(temporary, "package.json"));
      const process = Bun.spawn([Bun.which("bun")!, join(temporary, "scripts/build-reader.ts")], {
        cwd: temporary,
        env: {},
        stdout: "pipe",
        stderr: "pipe",
      });
      const [status, stdout, stderr] = await Promise.all([
        process.exited,
        new Response(process.stdout).text(),
        new Response(process.stderr).text(),
      ]);
      if (status !== 0) throw new Error(`Reader producer failed (${status}): ${stderr}\n${stdout}`);
      return await readFile(join(temporary, "dist/reader.html"), "utf8");
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
  })());
}
type BridgeWindow = Window & {
  __pagesReaderReceive(kind: "document" | "settings", json: string): void;
};
/** Actual compiled browser document and bridge. Layout observers are inert: these tests assert links/markup, not geometry or WebView policy. */
export function createReaderBrowserPage(openURL: (url: string) => void) {
  let dom: JSDOM | undefined;
  const navigations: string[] = [],
    failures: string[] = [];
  const console = new VirtualConsole();
  console.on("jsdomError", (error) => {
    if (error.message.includes("navigation")) navigations.push(error.message);
    else if (!error.message.includes("Could not parse CSS")) failures.push(error.message);
  });
  return {
    async mount(
      document: ReaderDocument,
      settings: ReaderSettings = { colorScheme: "light", fontSizePx: 17, bottomInset: 0 },
    ) {
      dom = new JSDOM(await readerHTML(), {
        url: "https://reader.pages.invalid/document",
        pretendToBeVisual: true,
        runScripts: "dangerously",
        virtualConsole: console,
        beforeParse(window) {
          Object.assign(window, {
            ResizeObserver: class {
              observe() {}
              unobserve() {}
              disconnect() {}
            },
            matchMedia: () => ({
              matches: false,
              addEventListener() {},
              removeEventListener() {},
              addListener() {},
              removeListener() {},
            }),
            PagesReaderBridge: {
              postMessage(raw: string) {
                const message = parseReaderMessage(raw, document.id);
                if (message?.type === "openUrl") openURL(message.url);
                if (message?.type === "error") failures.push(message.message);
              },
            },
          });
        },
      });
      const window = dom.window as unknown as BridgeWindow;
      const root = dom.window.document.getElementById("root")!;
      async function commit(predicate: () => boolean) {
        for (let attempt = 0; attempt < 100; attempt++) {
          await new Promise((resolve) => dom!.window.setTimeout(resolve, 5));
          if (failures.length) throw new Error(failures.join("\n"));
          if (predicate()) return;
        }
        throw new Error("Reader browser did not commit its document");
      }
      // A real first document proves React mounted before a later intentionally-empty embed is accepted.
      window.__pagesReaderReceive("settings", JSON.stringify(settings));
      window.__pagesReaderReceive(
        "document",
        JSON.stringify({
          kind: "island",
          id: "commit-sentinel",
          islandKind: "html",
          html: "<p>Pages reader commit sentinel 6f4a</p>",
          title: "Control",
        }),
      );
      await commit(() => root.textContent?.includes("Pages reader commit sentinel 6f4a") === true);
      window.__pagesReaderReceive("document", JSON.stringify(document));
      await commit(() => root.textContent?.includes("Pages reader commit sentinel 6f4a") === false);
      await new Promise((resolve) => dom!.window.setTimeout(resolve, 20));
      return root;
    },
    click(target: Element) {
      const event = new dom!.window.MouseEvent("click", { bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    },
    async navigations() {
      await new Promise((resolve) => dom!.window.setTimeout(resolve, 20));
      return [...navigations];
    },
    async cleanup() {
      dom?.window.close();
      dom = undefined;
    },
  };
}
