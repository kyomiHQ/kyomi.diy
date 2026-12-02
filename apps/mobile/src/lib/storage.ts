// Constructor/method mapping: https://nitro-ui.com/docs/storage (Nitro MMKV0.2.1).
import { MMKV } from "nitro-mmkv";
import { LegacyStorage } from "@pages/mobile-platform";
import { migrateLegacyStrings } from "./storage-migration";
export type AppStorage = {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  remove(key: string): void;
  /** Removes every key of this storage and leaves other storages alone. */
  clearAll(): void;
};
const legacyIds = new Set([
  "recent-articles",
  "appearance",
  "reader-position",
  "reading-progress",
  "query-cache",
  "session-owner",
]);
let control: MMKV | undefined;
let legacy: LegacyStorage | undefined;
export function createAppStorage(id: string): AppStorage {
  const storage = new MMKV({ id });
  if (legacyIds.has(id)) {
    control ??= new MMKV({ id: "pages-storage-upgrades-v1" });
    const reader = (legacy ??= new LegacyStorage());
    // Nitro hashes IDs internally. Copy from raw RN IDs before the first consumer reads;
    // a separate completion store prevents clearAll/sign-out from resurrecting old data.
    migrateLegacyStrings(id, storage, control, (name) => reader.readLegacyStorage(name));
  }
  return {
    getString: (key) => storage.getString(key),
    set: (key, value) => storage.set(key, value),
    remove: (key) => storage.remove(key),
    clearAll: () => storage.clearAll(),
  };
}
