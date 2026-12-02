// Value: account clearAll remains isolated; upgrading raw RN stores completes only after exact copy/read-back,
// retries failures, and never resurrects old account data after sign-out. Real helper/facade, native boundaries doubled.
// Native binary formats, JNI string decoding and on-device MMKV I/O have separate binary/device fixtures.
import { beforeEach, describe, expect, test, mock } from "bun:test";
import { clearMemoryDeviceStorage, legacyEntries, memoryStore } from "./native-boundaries";
import {
  migrateLegacyStrings,
  type StringStorage,
} from "../../../../apps/mobile/src/lib/storage-migration";
const { createAppStorage } = await import("../../../../apps/mobile/src/lib/storage");
function strings() {
  const values = new Map<string, string>();
  return {
    values,
    getString: (key: string) => values.get(key),
    set: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}
const marker = (id: string) => `raw-rn-mmkv-v1:${id}`;
beforeEach(clearMemoryDeviceStorage);
describe("AppStorage native facade and raw-ID upgrade", () => {
  test.each([
    "recent-articles",
    "appearance",
    "reader-position",
    "reading-progress",
    "query-cache",
    "session-owner",
  ])("copies every exact string before returning %s", (id) => {
    legacyEntries.set(id, [
      { key: "empty", value: "" },
      { key: "unicode", value: "日本語🙂" },
      { key: "nul", value: "before\0after" },
    ]);
    const storage = createAppStorage(id);
    expect(storage.getString("empty")).toBe("");
    expect(storage.getString("unicode")).toBe("日本語🙂");
    expect(storage.getString("nul")).toBe("before\0after");
    expect(memoryStore("pages-storage-upgrades-v1").get(marker(id))).toBe("complete");
  });
  test("clearAll removes every key and preserves prefix-related and appearance stores", () => {
    const reader = createAppStorage("reader"),
      position = createAppStorage("reader-position"),
      appearance = createAppStorage("appearance");
    for (let index = 0; index < 25; index++) reader.set(`key-${index}`, "value");
    position.set("a", "2");
    appearance.set("mode", "dark");
    reader.clearAll();
    expect(memoryStore("reader").size).toBe(0);
    expect(position.getString("a")).toBe("2");
    expect(appearance.getString("mode")).toBe("dark");
  });
  test("clearAll/sign-out cannot resurrect retained legacy data on reopen", () => {
    legacyEntries.set("recent-articles", [{ key: "history", value: "old account" }]);
    const storage = createAppStorage("recent-articles");
    expect(storage.getString("history")).toBe("old account");
    storage.clearAll();
    expect(createAppStorage("recent-articles").getString("history")).toBeUndefined();
    expect(memoryStore("pages-storage-upgrades-v1").get(marker("recent-articles"))).toBe(
      "complete",
    );
    expect(legacyEntries.get("recent-articles")).toEqual([
      { key: "history", value: "old account" },
    ]);
  });
});
describe("migrateLegacyStrings failure and retry contract", () => {
  test("commits an empty source once and skips all subsequent legacy reads", () => {
    const destination = strings(),
      control = strings(),
      read = mock(() => []);
    migrateLegacyStrings("id", destination, control, read);
    migrateLegacyStrings("id", destination, control, read);
    expect(read).toHaveBeenCalledTimes(1);
    expect(control.getString(marker("id"))).toBe("complete");
  });
  test("a read/integrity failure writes neither destination nor completion and can retry", () => {
    const destination = strings(),
      control = strings();
    expect(() =>
      migrateLegacyStrings("id", destination, control, () => {
        throw Error("CRC failure");
      }),
    ).toThrow("CRC failure");
    expect(destination.values.size).toBe(0);
    expect(control.getString(marker("id"))).toBeUndefined();
    migrateLegacyStrings("id", destination, control, () => [{ key: "a", value: "recovered" }]);
    expect(destination.getString("a")).toBe("recovered");
  });
  test("partial copy failure leaves no marker; a retry recopies all keys and preserves other stores", () => {
    const destination = strings(),
      control = strings(),
      other = strings();
    other.set("a", "other account");
    let fail = true;
    const target: StringStorage = {
      getString: destination.getString,
      set: (key, value) => {
        if (fail && key === "b") throw Error("disk full");
        destination.set(key, value);
      },
    };
    const read = mock(() => [
      { key: "a", value: "first" },
      { key: "b", value: "second" },
    ]);
    expect(() => migrateLegacyStrings("id", target, control, read)).toThrow("disk full");
    expect(control.getString(marker("id"))).toBeUndefined();
    fail = false;
    migrateLegacyStrings("id", target, control, read);
    expect(read).toHaveBeenCalledTimes(2);
    expect(destination.getString("a")).toBe("first");
    expect(destination.getString("b")).toBe("second");
    expect(other.getString("a")).toBe("other account");
  });
  test("silent truncation/read-back mismatch prevents completion and retries exact Unicode/NUL", () => {
    const destination = strings(),
      control = strings();
    let truncate = true;
    const target: StringStorage = {
      getString: destination.getString,
      set: (key, value) => destination.set(key, truncate ? value.split("\0")[0]! : value),
    };
    const read = () => [{ key: "value", value: "🙂\0終" }];
    expect(() => migrateLegacyStrings("id", target, control, read)).toThrow("read-back failed");
    expect(control.getString(marker("id"))).toBeUndefined();
    truncate = false;
    migrateLegacyStrings("id", target, control, read);
    expect(destination.getString("value")).toBe("🙂\0終");
  });
  test("completion-store failure propagates and allows retry without deleting the legacy source", () => {
    const destination = strings(),
      control = strings();
    let fail = true;
    const read = mock(() => [{ key: "a", value: "retained" }]);
    const markers: StringStorage = {
      getString: control.getString,
      set: (key, value) => {
        if (fail) throw Error("marker write failed");
        control.set(key, value);
      },
    };
    expect(() => migrateLegacyStrings("id", destination, markers, read)).toThrow(
      "marker write failed",
    );
    expect(control.values.size).toBe(0);
    fail = false;
    migrateLegacyStrings("id", destination, markers, read);
    expect(read).toHaveBeenCalledTimes(2);
    expect(control.getString(marker("id"))).toBe("complete");
  });
  test("completed migration never overwrites later native edits", () => {
    const destination = strings(),
      control = strings(),
      read = mock(() => [{ key: "a", value: "old" }]);
    migrateLegacyStrings("id", destination, control, read);
    destination.set("a", "new");
    migrateLegacyStrings("id", destination, control, read);
    expect(destination.getString("a")).toBe("new");
    expect(read).toHaveBeenCalledTimes(1);
  });
});
