// Localized Expo Router57 getNavigateAction/findDivergentState contract for this fixed app route tree.
// No path discovery/runtime routing framework: these are the existing route wrappers only.
export type Href = string | { pathname: string; params?: Record<string, unknown> };
export interface RouteNode {
  name: string;
  params?: Record<string, unknown>;
}
export interface NavigationSnapshot {
  key: string;
  type: string;
  index: number;
  routes: readonly {
    key: string;
    name: string;
    params?: Record<string, unknown>;
    state?: NavigationSnapshot;
  }[];
  routeNames?: readonly string[];
}
export interface RouteAction {
  type: string;
  target: string;
  payload: { name: string; params?: Record<string, unknown> };
}
const settings = new Set([
  "recents",
  "import-opml",
  "billing",
  "personalization",
  "reader",
  "advanced",
  "feedback",
]);
function decode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
export function resolveRoute(href: Href, authenticated: boolean): RouteNode[] {
  const raw = typeof href === "string" ? href : href.pathname;
  const [address, hash] = raw.split("#");
  const [path, query = ""] = address!.split("?");
  const params: Record<string, unknown> = hash === undefined ? {} : { "#": decode(hash) };
  for (const piece of query.split("&")) {
    if (!piece) continue;
    const at = piece.indexOf("=");
    params[decode((at < 0 ? piece : piece.slice(0, at)).replace(/\+/g, " "))] = decode(
      (at < 0 ? "" : piece.slice(at + 1)).replace(/\+/g, " "),
    );
  }
  if (typeof href !== "string") Object.assign(params, href.params);
  const parts = path
    .split("/")
    .filter(Boolean)
    .filter((part) => !["(protected)", "(tabs)"].includes(part));
  if (parts.length === 0)
    return authenticated
      ? [{ name: "HomeTabs" }, { name: "(inbox)" }, { name: "index" }]
      : [{ name: "Init" }];
  if (parts.length === 2 && parts[0] === "(auth)" && parts[1] === "email")
    return [{ name: "Email" }];
  if (parts[0] === "settings" && parts.length <= 2) {
    const leaf = parts[1] ?? "index";
    if (leaf === "index" || settings.has(leaf))
      return [{ name: "SettingsModal" }, { name: leaf, params }];
  }
  if (parts.length === 2 && parts[0] === "folders" && parts[1])
    return [
      {
        name: "Folder",
        params: { ...params, folder: parts[1] === "[folder]" ? params.folder : decode(parts[1]) },
      },
    ];
  if (parts.length === 1 && parts[0] === "explore")
    return [{ name: "HomeTabs" }, { name: "explore" }, { name: "index", params }];
  if (parts.length <= 2 && parts[0] === "(inbox)") {
    if (parts[1] && parts[1] !== "index")
      return [
        { name: "HomeTabs" },
        { name: "(inbox)" },
        {
          name: "[article]",
          params: {
            ...params,
            article: parts[1] === "[article]" ? params.article : decode(parts[1]),
          },
        },
      ];
    return [{ name: "HomeTabs" }, { name: "(inbox)" }, { name: "index", params }];
  }
  if (parts.length === 1 && !parts[0]!.startsWith("("))
    return [
      { name: "HomeTabs" },
      { name: "(inbox)" },
      { name: "[article]", params: { ...params, article: decode(parts[0]!) } },
    ];
  return [{ name: "NotFound", params: { path: raw } }];
}
// Localized getPayloadFromStateRoute: keep Expo's parent/child param merge, including dynamic IDs.
function nestedPayload(
  routes: RouteNode[],
  index: number,
): { name: string; params: Record<string, unknown> } {
  const root: { screen?: string; params: Record<string, unknown> } = { params: {} };
  let payload: Record<string, any> = root,
    params = payload.params;
  for (const route of routes.slice(index)) {
    Object.assign(params, { ...payload.params, ...route.params });
    payload.screen = route.name;
    payload.params = { ...params };
    delete payload.params.screen;
    payload = payload.params;
    params = payload;
  }
  return { name: root.screen!, params: root.params };
}
/** Same deepest divergent navigator policy as existing Expo router.push, including tab NAVIGATE. */
export function planPush(state: NavigationSnapshot, route: RouteNode[]): RouteAction {
  let target = state,
    index = 0;
  while (index < route.length - 1) {
    const current = target.routes[target.index];
    if (!current || current.name !== route[index]!.name || !current.state) break;
    target = current.state;
    index++;
  }
  return {
    type: target.type === "stack" ? "PUSH" : "NAVIGATE",
    target: target.key,
    payload: nestedPayload(route, index),
  };
}
export function activeStates(root: NavigationSnapshot): NavigationSnapshot[] {
  const result = [root];
  let state = root;
  while (state.routes[state.index]?.state) {
    state = state.routes[state.index]!.state!;
    result.push(state);
  }
  return result;
}
export function planBack(
  root: NavigationSnapshot,
  dismiss = false,
): { type: "POP" | "GO_BACK"; target: string; payload?: { count: number } } | undefined {
  const chain = activeStates(root);
  for (let index = chain.length - 1; index >= 0; index--) {
    const state = chain[index]!;
    if (state.type === "stack" && state.index > 0)
      return { type: "POP", target: state.key, payload: { count: 1 } };
  }
  if (!dismiss) {
    for (let index = chain.length - 1; index >= 0; index--) {
      const state = chain[index]!;
      if (state.type === "tab" && state.index > 0) return { type: "GO_BACK", target: state.key };
    }
  }
  return undefined;
}
