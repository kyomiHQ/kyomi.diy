import "./native-boundaries";
import { mock } from "bun:test";
import { resolve } from "node:path";

const AUTH_MODULE = resolve(import.meta.dir, "../../../../apps/mobile/src/lib/auth");

/**
 * Registers `lib/auth` with the secure-store backed client replaced by `authClient`. The export
 * names stay fixed because Bun module mocks outlive individual files.
 */
export function mockMobileAuth(authClient: object = {}) {
  mock.module(AUTH_MODULE, () => ({
    authClient,
    getAuthCookie: () => "",
    resolveAuthOrigin: () => "https://api.pages.test",
  }));
}
