// Real app planner + installed core reducers. Expected actions/history are fixed behavior fixtures;
// no Expo dependency, mocked routing contract, native widget or device Back claim.
import { describe, expect, test } from "bun:test";
import {
  StackRouter,
  TabRouter,
} from "../../../../apps/mobile/node_modules/@react-navigation/routers";
import {
  planPush,
  planBack,
  resolveRoute,
  type Href,
  type NavigationSnapshot,
} from "../../../../apps/mobile/src/lib/routes";

type Stack = ReturnType<typeof stack>;
type StackState = ReturnType<ReturnType<typeof StackRouter>["getInitialState"]>;
type StackAction = Parameters<ReturnType<typeof StackRouter>["getStateForAction"]>[1];
type TabsAction = Parameters<ReturnType<typeof TabRouter>["getStateForAction"]>[1];
function stack(routeNames: string[], initialRouteName = routeNames[0]) {
  const router = StackRouter({ initialRouteName });
  const options = { routeNames, routeParamList: {}, routeGetIdList: {} };
  return { router, options, state: router.getInitialState(options) };
}
function fixture() {
  const inbox = stack(["index", "[article]"]);
  const explore = stack(["index"]);
  const settings = stack([
    "index",
    "recents",
    "import-opml",
    "billing",
    "personalization",
    "reader",
    "advanced",
    "feedback",
  ]);
  const router = TabRouter({ initialRouteName: "(inbox)", backBehavior: "firstRoute" });
  const options = { routeNames: ["(inbox)", "explore"], routeParamList: {}, routeGetIdList: {} };
  const tabs = { router, options, state: router.getInitialState(options) };
  tabs.state.routes[0]!.state = inbox.state;
  tabs.state.routes[1]!.state = explore.state;
  const root = stack(["HomeTabs", "Folder", "SettingsModal", "NotFound"]);
  root.state.routes[0]!.state = tabs.state;
  return { root, tabs, inbox, explore, settings };
}
// The planner consumes only this stable subset of the full public router state.
function push(state: StackState, path: Href) {
  return planPush(state as NavigationSnapshot, resolveRoute(path, true));
}
function reduceStack(unit: Stack, action: StackAction) {
  const next = unit.router.getStateForAction(unit.state, action, unit.options);
  if (!next) throw new Error(`Stack rejected ${action.type}`);
  unit.state = unit.router.getRehydratedState(next, unit.options);
  return unit.state;
}
function settingsModal(graph: ReturnType<typeof fixture>) {
  const action = push(graph.root.state, "/settings");
  expect(action).toEqual({
    type: "PUSH",
    target: graph.root.state.key,
    payload: { name: "SettingsModal", params: { screen: "index", params: {} } },
  });
  const state = reduceStack(graph.root, action as StackAction);
  state.routes.at(-1)!.state = graph.settings.state;
}
function reduceTabs(graph: ReturnType<typeof fixture>, action: TabsAction) {
  const next = graph.tabs.router.getStateForAction(graph.tabs.state, action, graph.tabs.options);
  if (!next) throw new Error(`Tabs rejected ${action.type}`);
  graph.tabs.state = graph.tabs.router.getRehydratedState(next, graph.tabs.options);
  graph.root.state.routes[0]!.state = graph.tabs.state;
  return graph.tabs.state;
}
function exploreTab(graph: ReturnType<typeof fixture>) {
  reduceTabs(graph, { type: "NAVIGATE", payload: { name: "explore" } });
}

describe("app route registry", () => {
  test("keeps signed-out and signed-in launch anchors and the iOS email path", () => {
    expect(resolveRoute("/", false)).toEqual([{ name: "Init" }]);
    expect(resolveRoute("/", true)).toEqual([
      { name: "HomeTabs" },
      { name: "(inbox)" },
      { name: "index" },
    ]);
    expect(resolveRoute("/(auth)/email", false)).toEqual([{ name: "Email" }]);
  });
  test.each([
    "index",
    "recents",
    "import-opml",
    "billing",
    "personalization",
    "reader",
    "advanced",
    "feedback",
  ])("resolves existing Settings route %s", (route) => {
    expect(resolveRoute(`/settings/${route}`, true)).toEqual([
      { name: "SettingsModal" },
      { name: route, params: {} },
    ]);
  });
  test("preserves grouped paths, dynamic IDs, query decoding and object-param precedence", () => {
    expect(
      resolveRoute(
        { pathname: "/(protected)/folders/[folder]", params: { folder: "folder-id" } },
        true,
      ),
    ).toEqual([{ name: "Folder", params: { folder: "folder-id" } }]);
    expect(resolveRoute("/folders/a%2Fb", true)).toEqual([
      { name: "Folder", params: { folder: "a/b" } },
    ]);
    expect(
      resolveRoute(
        {
          pathname: "/(protected)/(tabs)/(inbox)/[article]?article=query&from=a+b#anchor",
          params: { article: "literal-id" },
        },
        true,
      ).at(-1),
    ).toEqual({ name: "[article]", params: { article: "literal-id", from: "a b", "#": "anchor" } });
    expect(resolveRoute("/(inbox)/id%252Fpart", true).at(-1)).toEqual({
      name: "[article]",
      params: { article: "id%2Fpart" },
    });
    expect(resolveRoute("/unseen-id", true).at(-1)).toEqual({
      name: "[article]",
      params: { article: "unseen-id" },
    });
    expect(resolveRoute("/explore", true).map((route) => route.name)).toEqual([
      "HomeTabs",
      "explore",
      "index",
    ]);
  });
  test.each(["/settings/nope", "/folders/a/extra", "/(inbox)/a/extra"])(
    "unknown multi-segment path %s uses NotFound",
    (path) => {
      expect(resolveRoute(path, true)).toEqual([{ name: "NotFound", params: { path } }]);
    },
  );
});

describe("native stack and custom-tab action preservation", () => {
  test("repeated Reader pushes keep separate history entries and Back pops only one", () => {
    const graph = fixture();
    const first = push(graph.root.state, "/(inbox)/one");
    expect(first).toEqual({
      type: "PUSH",
      target: graph.inbox.state.key,
      payload: { name: "[article]", params: { article: "one" } },
    });
    graph.tabs.state.routes[0]!.state = reduceStack(graph.inbox, first as StackAction);
    const second = push(graph.root.state, "/(inbox)/one");
    expect(second).toEqual(first);
    graph.tabs.state.routes[0]!.state = reduceStack(graph.inbox, second as StackAction);
    expect(graph.inbox.state.routes.map((route) => route.name)).toEqual([
      "index",
      "[article]",
      "[article]",
    ]);
    expect(new Set(graph.inbox.state.routes.map((route) => route.key)).size).toBe(3);
    const back = planBack(graph.root.state as NavigationSnapshot)!;
    expect(back).toEqual({ type: "POP", target: graph.inbox.state.key, payload: { count: 1 } });
    expect(reduceStack(graph.inbox, back as StackAction).routes.map((route) => route.name)).toEqual(
      ["index", "[article]"],
    );
  });
  test("Explore to absolute Reader targets Tabs and preserves the retained Inbox state", () => {
    const graph = fixture();
    exploreTab(graph);
    const inboxBefore = structuredClone(graph.inbox.state);
    const action = push(graph.root.state, "/(inbox)/two");
    expect(action).toEqual({
      type: "NAVIGATE",
      target: graph.tabs.state.key,
      payload: {
        name: "(inbox)",
        params: { article: "two", screen: "[article]", params: { article: "two" } },
      },
    });
    const next = reduceTabs(graph, action as TabsAction);
    expect(next.index).toBe(0);
    expect(next.routes[0]!.state).toEqual(inboxBefore);
    expect(next.routes[0]!.params).toEqual(action.payload.params);
  });
  test("Reader opened above Settings pushes at the common root and preserves modal/back history", () => {
    const graph = fixture();
    settingsModal(graph);
    const action = push(graph.root.state, "/(inbox)/three");
    expect(action).toEqual({
      type: "PUSH",
      target: graph.root.state.key,
      payload: {
        name: "HomeTabs",
        params: {
          screen: "(inbox)",
          params: { article: "three", screen: "[article]", params: { article: "three" } },
        },
      },
    });
    const next = reduceStack(graph.root, action as StackAction);
    expect(next.routes.map((route) => route.name)).toEqual([
      "HomeTabs",
      "SettingsModal",
      "HomeTabs",
    ]);
    expect(next.routes[2]!.params).toEqual(action.payload.params);
  });
  test("Settings detail Back/dismiss uses its child stack before dismissing the modal", () => {
    const graph = fixture();
    settingsModal(graph);
    const detail = push(graph.root.state, "/settings/reader");
    expect(detail).toEqual({
      type: "PUSH",
      target: graph.settings.state.key,
      payload: { name: "reader", params: {} },
    });
    graph.root.state.routes[1]!.state = reduceStack(graph.settings, detail as StackAction);
    const childBack = planBack(graph.root.state as NavigationSnapshot, true)!;
    expect(childBack).toEqual({
      type: "POP",
      target: graph.settings.state.key,
      payload: { count: 1 },
    });
    graph.root.state.routes[1]!.state = reduceStack(graph.settings, childBack as StackAction);
    const modalBack = planBack(graph.root.state as NavigationSnapshot, true)!;
    expect(modalBack).toEqual({ type: "POP", target: graph.root.state.key, payload: { count: 1 } });
    expect(
      reduceStack(graph.root, modalBack as StackAction).routes.map((route) => route.name),
    ).toEqual(["HomeTabs"]);
  });
  test("Back from Explore retains its inactive Reader until the next Back", () => {
    const graph = fixture();
    graph.tabs.state.routes[0]!.state = reduceStack(graph.inbox, {
      type: "PUSH",
      payload: { name: "[article]", params: { article: "kept" } },
    });
    exploreTab(graph);
    const before = structuredClone(graph.inbox.state);
    const back = planBack(graph.root.state as NavigationSnapshot)!;
    expect(back).toEqual({ type: "GO_BACK", target: graph.tabs.state.key });
    reduceTabs(graph, back as TabsAction);
    expect(graph.tabs.state.routes[0]!.state).toEqual(before);
    expect(planBack(graph.root.state as NavigationSnapshot)).toEqual({
      type: "POP",
      target: graph.inbox.state.key,
      payload: { count: 1 },
    });
  });
  test("fresh Explore Back returns to Inbox; the first tab leaves exit unhandled and dismiss does not switch tabs", () => {
    const graph = fixture();
    exploreTab(graph);
    expect(planBack(graph.root.state as NavigationSnapshot, true)).toBeUndefined();
    const back = planBack(graph.root.state as NavigationSnapshot)!;
    expect(back).toEqual({ type: "GO_BACK", target: graph.tabs.state.key });
    reduceTabs(graph, back as TabsAction);
    expect(graph.tabs.state.index).toBe(0);
    expect(planBack(graph.root.state as NavigationSnapshot)).toBeUndefined();
  });
});
