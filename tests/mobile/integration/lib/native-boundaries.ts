import {
  rendererBoundary,
  TestInteraction,
  configureAccessibility,
} from "./native-reader-boundary";
import { mock } from "bun:test";
import { resolve } from "node:path";
import type { MMKV, Configuration } from "nitro-mmkv";
import type { LegacyEntry } from "../../../../apps/mobile/modules/platform/src/LegacyStorage.nitro";
import type { nativePlatform as PlatformAPI } from "../../../../apps/mobile/src/lib/platform";
const moduleRoot = resolve(import.meta.dir, "../../../../apps/mobile");
export const stores = new Map<string, Map<string, string>>();
export const legacyEntries = new Map<string, LegacyEntry[]>();
export function memoryStore(id: string) {
  let store = stores.get(id);
  if (!store) {
    store = new Map();
    stores.set(id, store);
  }
  return store;
}
export function clearMemoryDeviceStorage() {
  for (const store of stores.values()) store.clear();
  legacyEntries.clear();
}
/** Only the MMKV string facade the real createAppStorage uses is doubled; migration code remains real. */
export class MemoryMMKV implements Pick<MMKV, "id" | "getString" | "set" | "remove" | "clearAll"> {
  readonly id: string;
  constructor(configuration?: Configuration) {
    this.id = configuration?.id ?? "mmkv.default";
  }
  getString(key: string) {
    return memoryStore(this.id).get(key);
  }
  set(key: string, value: string | number | boolean | ArrayBuffer) {
    if (typeof value !== "string")
      throw new TypeError("String storage fixture received non-string");
    memoryStore(this.id).set(key, value);
  }
  remove(key: string) {
    return memoryStore(this.id).delete(key);
  }
  clearAll() {
    memoryStore(this.id).clear();
  }
}
export const nativePlatform = {
  configureAccessibility,
  openURL: mock(async (_url: string): Promise<void> => {}),
  share: mock(async (_content: Parameters<typeof PlatformAPI.share>[0]): Promise<void> => {}),
  confirm: mock(async (_title: string, _message: string, _destructive: string) => true),
  haptic: mock((_kind: Parameters<typeof PlatformAPI.haptic>[0]) => {}),
} satisfies Pick<
  typeof PlatformAPI,
  "openURL" | "share" | "confirm" | "haptic" | "configureAccessibility"
>;
export function mockNativePlatform(overrides: Partial<typeof nativePlatform> = {}) {
  Object.assign(nativePlatform, overrides);
  mock.module(resolve(moduleRoot, "src/lib/platform.ts"), () => ({ nativePlatform }));
}
mock.module("nitro-mmkv", () => ({ MMKV: MemoryMMKV }));
mock.module("@pages/mobile-platform", () => ({
  LegacyStorage: class {
    readLegacyStorage(id: string) {
      return legacyEntries.get(id) ?? [];
    }
  },
  nativePlatform,
  PagesInteractionView: TestInteraction,
}));
export const testPlatform = {
  OS: "ios" as "ios" | "android",
  select<I, A>(values: { ios: I; android: A }) {
    return testPlatform.OS === "ios" ? values.ios : values.android;
  },
};
mock.module("nitro-ui-core", () => ({ Platform: testPlatform }));
// Appearance is the sole renderer service used by these business-store fixtures.
// UI rendering tests use explicit host contracts separately; this does not emulate a native view.
mock.module("nitro-ui-renderer", () => rendererBoundary);
mockNativePlatform();
