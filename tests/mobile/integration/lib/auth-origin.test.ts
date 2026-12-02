// Value: protects=a release build talks to the API only over https and never falls back to a local server, while development keeps its local defaults and overrides;
//   fails_when=a release bundle accepts an http or missing origin (the session cookie and sign-in codes would travel in clear text or to localhost), or a development bundle loses its fallback;
//   why_new=resolveAuthOrigin accepted any http:// origin and silently fell back to localhost in every build;
//   seam=the pure parser plus the actual public-config generator executed in a temporary project with an explicit environment;
//   no_claim=green does not prove the native bundler output or OS cleartext policy; no real .env is loaded.
import { afterEach, describe, expect, test, mock } from "bun:test";
import { mkdtemp, mkdir, copyFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { testPlatform } from "./native-boundaries";
const CONFIG = resolve(import.meta.dir, "../../../../apps/mobile/.nitro/public-config.ts");
function publicConfig(AUTH_ORIGIN: string | undefined) {
  mock.module(CONFIG, () => ({
    AUTH_ORIGIN,
    NATIVE_READER: undefined,
    READER_FIXTURE: undefined,
    READER_METRICS: undefined,
  }));
}
publicConfig(undefined);
const { parseAuthOrigin, resolveAuthOrigin } =
  await import("../../../../apps/mobile/src/lib/auth-origin");

const RELEASE = { dev: false, platform: "ios" } as const;
const DEV = { dev: true, platform: "ios" } as const;

describe("parseAuthOrigin in a release build", () => {
  test.each([undefined, "", "   "])(
    "refuses to start without an origin (%p), with no localhost fallback",
    (value) => {
      expect(() => parseAuthOrigin(value, RELEASE)).toThrow(/EXPO_PUBLIC_AUTH_ORIGIN must be set/);
      expect(() => parseAuthOrigin(value, { dev: false, platform: "android" })).toThrow(
        /EXPO_PUBLIC_AUTH_ORIGIN must be set/,
      );
    },
  );

  test.each([
    "http://api.example.com",
    "http://localhost:8000",
    "http://10.0.2.2:8000",
    "http://192.168.1.20:8000",
    "HTTP://api.example.com",
    "ftp://api.example.com",
    "//api.example.com",
    "api.example.com",
    "https://",
    "https:// api.example.com",
    "javascript:alert(1)",
  ])("refuses %p, which is not an https origin", (value) => {
    expect(() => parseAuthOrigin(value, RELEASE)).toThrow(/must be an https origin/);
  });

  test.each([
    ["https://api.example.com", "https://api.example.com"],
    ["https://api.example.com/", "https://api.example.com"],
    ["  https://api.example.com:8443  ", "https://api.example.com:8443"],
    ["HTTPS://api.example.com", "HTTPS://api.example.com"],
  ])("accepts the https origin %p", (value, origin) => {
    expect(parseAuthOrigin(value, RELEASE)).toBe(origin);
  });
});

describe("parseAuthOrigin in development", () => {
  test("keeps the local fallbacks per platform", () => {
    expect(parseAuthOrigin(undefined, DEV)).toBe("http://localhost:8000");
    expect(parseAuthOrigin("  ", DEV)).toBe("http://localhost:8000");
    expect(parseAuthOrigin(undefined, { dev: true, platform: "android" })).toBe(
      "http://10.0.2.2:8000",
    );
  });

  test("keeps accepting a LAN or tunnel origin over http", () => {
    expect(parseAuthOrigin("http://192.168.1.20:8000/", DEV)).toBe("http://192.168.1.20:8000");
    expect(parseAuthOrigin("https://pages.ngrok-free.app", DEV)).toBe(
      "https://pages.ngrok-free.app",
    );
  });
});

describe("generated public build configuration", () => {
  async function generated(environment: Record<string, string>) {
    const temporary = await mkdtemp(join(tmpdir(), "pages-config-fixture-"));
    try {
      await mkdir(join(temporary, "scripts"));
      const script = join(temporary, "scripts/configure.ts");
      await copyFile(
        resolve(import.meta.dir, "../../../../apps/mobile/scripts/configure.ts"),
        script,
      );
      const process = Bun.spawn([Bun.which("bun")!, script], {
        cwd: temporary,
        env: environment,
        stdout: "pipe",
        stderr: "pipe",
      });
      expect(await process.exited).toBe(0);
      return await readFile(join(temporary, ".nitro/public-config.ts"), "utf8");
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
  }
  test("bundles only explicit public values as escaped literals, not runtime env access", async () => {
    const source = await generated({
      EXPO_PUBLIC_AUTH_ORIGIN: "https://api.example.com/",
      EXPO_PUBLIC_PAGES_NATIVE_READER: "1",
      EXPO_PUBLIC_PAGES_READER_FIXTURE: "sample",
      EXPO_PUBLIC_PAGES_READER_METRICS: "1",
      UNRELATED_PRIVATE_TOKEN: "fixture-private-not-real",
    });
    expect(source).toContain(
      'export const AUTH_ORIGIN: string | undefined = "https://api.example.com/";',
    );
    expect(source).toContain('export const NATIVE_READER: string | undefined = "1";');
    expect(source).not.toContain("fixture-private-not-real");
    expect(source).not.toContain("process.env");
    expect(parseAuthOrigin("https://api.example.com/", RELEASE)).toBe("https://api.example.com");
  });
  test("does not invent a release origin when configuration is missing", async () => {
    const source = await generated({});
    expect(source).toContain("export const AUTH_ORIGIN: string | undefined = undefined;");
    expect(() => parseAuthOrigin(undefined, RELEASE)).toThrow(/must be set/);
  });
  test("safely quotes configuration instead of executing it", async () => {
    const payload = 'https://fixture.test/";throw new Error("fixture");//\n';
    expect(await generated({ EXPO_PUBLIC_AUTH_ORIGIN: payload })).toContain(
      JSON.stringify(payload),
    );
  });
});

describe("resolveAuthOrigin uses bundled public config and native platform", () => {
  const globals = globalThis as unknown as { __DEV__?: boolean };
  const originalDev = globals.__DEV__;
  afterEach(() => {
    globals.__DEV__ = originalDev;
    testPlatform.OS = "ios";
    publicConfig(undefined);
  });
  test("applies release checks to the generated value instead of process.env", () => {
    globals.__DEV__ = false;
    publicConfig(undefined);
    expect(() => resolveAuthOrigin()).toThrow(/must be set/);
    publicConfig("http://api.example.com");
    expect(() => resolveAuthOrigin()).toThrow(/https origin/);
    publicConfig("https://api.example.com/");
    expect(resolveAuthOrigin()).toBe("https://api.example.com");
  });
  test("keeps native platform development fallbacks and public overrides", () => {
    globals.__DEV__ = true;
    publicConfig(undefined);
    expect(resolveAuthOrigin()).toBe("http://localhost:8000");
    testPlatform.OS = "android";
    expect(resolveAuthOrigin()).toBe("http://10.0.2.2:8000");
    publicConfig("http://192.168.1.20:8000");
    expect(resolveAuthOrigin()).toBe("http://192.168.1.20:8000");
  });
});
