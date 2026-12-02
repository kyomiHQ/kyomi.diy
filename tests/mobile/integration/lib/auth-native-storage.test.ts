// Protects upgrades from both Better Auth chunk formats and interruption before the atomic base write.
import { describe, expect, test } from "bun:test";
import { createCredentialStorage } from "../../../../apps/mobile/src/lib/auth-storage";
function fixture(values: Record<string, string>) {
  const records = new Map(Object.entries(values));
  const native = {
    getCredential: (key: string) => records.get(key),
    setCredential: (key: string, value: string) => {
      records.set(key, value);
    },
    removeCredential: (key: string) => {
      records.delete(key);
    },
  };
  return { records, native, storage: createCredentialStorage(native) };
}
describe("protected credential upgrades", () => {
  test("reads legacy count chunks and Unicode without rewriting the original", () => {
    const { records, storage } = fixture({
      token: "\u0001ba-chunks:2",
      "token.0": "こんにちは",
      "token.1": "😀",
    });
    expect(storage.getItem("token")).toBe("こんにちは😀");
    expect(records.get("token")).toBe("\u0001ba-chunks:2");
  });
  test("recovers the previous slot when the latest slot has a missing chunk", () => {
    const { storage } = fixture({
      token: "\u0001ba-chunks:2:1:1",
      "token.1.0": "partial",
      "token.0.0": "recoverable",
    });
    expect(storage.getItem("token")).toBe("recoverable");
  });
  test("failed atomic write preserves both recoverable slots", () => {
    const { records, native } = fixture({
      token: "\u0001ba-chunks:2:1:1",
      "token.1.0": "new",
      "token.1.1": "data",
      "token.0.0": "old",
    });
    const storage = createCredentialStorage({
      ...native,
      setCredential: () => {
        throw new Error("Keychain locked");
      },
    });
    expect(() => storage.setItem("token", "replacement")).toThrow("Keychain locked");
    expect(storage.getItem("token")).toBe("newdata");
    expect(records.size).toBe(4);
  });
  test("sign-out replaces the value before clearing every known secret chunk", () => {
    const { records, storage } = fixture({
      token: "\u0001ba-chunks:2:1:1",
      "token.1.0": "new",
      "token.1.1": "data",
      "token.0.0": "old",
      unrelated: "keep",
    });
    storage.setItem("token", "{}");
    expect(Object.fromEntries(records)).toEqual({ token: "{}", unrelated: "keep" });
  });
  test.each([
    "\u0001ba-chunks:0",
    "\u0001ba-chunks:101",
    "\u0001ba-chunks:2:9",
    "\u0001ba-chunks:1:0:2:3",
  ])("refuses malformed marker %p", (marker) => {
    expect(fixture({ token: marker }).storage.getItem("token")).toBeNull();
  });
});
