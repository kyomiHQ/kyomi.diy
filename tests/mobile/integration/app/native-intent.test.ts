import { describe, expect, test } from "bun:test";
import { redirectSystemPath } from "../../../../apps/mobile/src/app/+native-intent";

const OAUTH_REDIRECT = "pages://oauth/callback?code=abc&state=xyz";
const MAX_PATH_LENGTH = 2048;

describe("native intent routing", () => {
  test("leaves the OAuth redirect to AuthSession while the app is running", () => {
    expect(redirectSystemPath({ path: OAUTH_REDIRECT, initial: false })).toBeNull();
  });

  test("starts at the root when a cold launch carries a stale OAuth redirect", () => {
    expect(redirectSystemPath({ path: OAUTH_REDIRECT, initial: true })).toBe("/");
  });

  test.each(["pages://oauth/callback", "pages://oauth/callback#code=abc&state=xyz"])(
    "leaves native auth callback %s to its browser session",
    (path) => {
      expect(redirectSystemPath({ path, initial: false })).toBeNull();
      expect(redirectSystemPath({ path, initial: true })).toBe("/");
    },
  );
  test.each(["/bad%", "/bad%xy", "pages://explore?q=%A", "pages://explore?q=%G0"])(
    "rejects malformed escape in %s before route decoding",
    (path) => {
      expect(redirectSystemPath({ path, initial: false })).toBeNull();
      expect(redirectSystemPath({ path, initial: true })).toBe("/");
    },
  );
  test("keeps a correctly escaped Unicode/fragment path intact for the route registry", () => {
    const path = "/(inbox)/%E0%A4%A6?from=a+b#anchor";
    expect(redirectSystemPath({ path, initial: false })).toBe(path);
  });

  test.each(["pages://settings", "pages://oauth/callbacks?code=abc", "/explore"])(
    "routes %s unchanged",
    (path) => {
      expect(redirectSystemPath({ path, initial: false })).toBe(path);
    },
  );

  test("accepts a link at the length limit and rejects one past it", () => {
    const atLimit = `pages://explore?q=${"a".repeat(MAX_PATH_LENGTH - "pages://explore?q=".length)}`;

    expect(atLimit).toHaveLength(MAX_PATH_LENGTH);
    expect(redirectSystemPath({ path: atLimit, initial: false })).toBe(atLimit);
    expect(redirectSystemPath({ path: `${atLimit}a`, initial: false })).toBeNull();
  });

  // Preserve the input-size bound before route parameters are decoded.
  test.each([
    ["a long run of escapes", `pages://explore?q=${"%E0%A4%A".repeat(50_000)}`],
    ["a long path", `/${"a".repeat(1_000_000)}`],
    ["a long query string", `pages://explore?${"a=1&".repeat(100_000)}`],
  ])("drops %s while the app is running", (_name, path) => {
    expect(redirectSystemPath({ path, initial: false })).toBeNull();
  });

  test("starts at the root when a cold launch carries an oversized link", () => {
    expect(
      redirectSystemPath({ path: `pages://explore?q=${"%41".repeat(10_000)}`, initial: true }),
    ).toBe("/");
  });

  test("drops an oversized look-alike of the OAuth redirect instead of passing it on", () => {
    const path = `${OAUTH_REDIRECT}&padding=${"a".repeat(MAX_PATH_LENGTH)}`;

    expect(redirectSystemPath({ path, initial: false })).toBeNull();
    expect(redirectSystemPath({ path, initial: true })).toBe("/");
  });
});
