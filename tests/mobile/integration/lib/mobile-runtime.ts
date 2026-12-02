import { createRequire } from "node:module";
import { resolve } from "node:path";
// Run mobile hooks using the same installed React, DOM test renderer and query context as the app.
// Shared web/reader fixtures retain their own workspace runtime; no fake hooks or native rendering.
const requireMobile = createRequire(
  resolve(import.meta.dir, "../../../../apps/mobile/package.json"),
);
export const { act, createElement, useMemo } = requireMobile("react") as typeof import("react");
export const { createRoot } = requireMobile(
  "react-dom/client",
) as typeof import("react-dom/client");
export const { renderToStaticMarkup } = requireMobile(
  "react-dom/server",
) as typeof import("react-dom/server");
// Match the app's ESM entry as well as its peer instance; CJS has a separate React context.
export const { QueryClientProvider } = (await import(
  requireMobile.resolve("@tanstack/react-query").replace(/\.cjs$/, ".js")
)) as typeof import("@tanstack/react-query");
