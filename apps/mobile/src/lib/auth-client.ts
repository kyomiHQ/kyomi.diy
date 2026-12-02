// Localizes the cookie/cache hooks actually used by Pages from @better-auth/expo 1.7.26.
// Universal cookie parser stays upstream; native lifecycle/storage are the only changed boundaries.
// https://github.com/better-auth/better-auth/blob/v1.7.26/packages/expo/src/client.ts
import { safeJSONParse } from "@better-auth/core/utils/json";
import { parseSetCookieHeader, stripSecureCookiePrefix } from "better-auth/cookies/utils";
import type { BetterAuthClientPlugin, ClientStore } from "better-auth/client";
import { onMount } from "nanostores";
import { createCredentialStorage, type CredentialStorage } from "./auth-storage";
type Cookies = Record<string, { value: string; expires: string | null }>;
const COOKIE_KEY = "better-auth_cookie";
const SESSION_KEY = "better-auth_session_data";
function cookies(value: string | null): Cookies {
  return safeJSONParse<Cookies>(value ?? "{}") ?? {};
}
export function cookieHeader(value: string | null): string {
  return Object.entries(cookies(value))
    .filter(([, cookie]) => !cookie.expires || new Date(cookie.expires).getTime() >= Date.now())
    .map(([key, cookie]) => `${key}=${cookie.value}`)
    .join("; ");
}
function setCookie(header: string, previous: string | null): string {
  const result = cookies(previous);
  parseSetCookieHeader(header).forEach((cookie, key) => {
    const maxAge = cookie["max-age"];
    const expiresAt = cookie.expires;
    const expires = maxAge
      ? new Date(Date.now() + Number(maxAge) * 1000)
      : expiresAt
        ? new Date(String(expiresAt))
        : null;
    if (
      (maxAge !== undefined && Number(maxAge) <= 0) ||
      (expires && expires.getTime() <= Date.now())
    )
      delete result[key];
    else result[key] = { value: cookie.value, expires: expires?.toISOString() ?? null };
  });
  return JSON.stringify(result);
}
function sessionChanged(previous: string | null, next: string): boolean {
  if (!previous) return true;
  const before = cookies(previous);
  const after = cookies(next);
  const names = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...names].some(
    (name) =>
      (name.includes("session_token") || name.includes("session_data")) &&
      before[name]?.value !== after[name]?.value,
  );
}
export function nativeAuthClient(native: CredentialStorage): BetterAuthClientPlugin {
  const storage = createCredentialStorage(native);
  let store: ClientStore | undefined;
  let hydrated = false;
  // @better-auth/expo 1.7.26 clearSessionCache: clear locally before the request,
  // while init retains the captured cookie for server-side session revocation.
  function clearSessionCache() {
    storage.setItem(COOKIE_KEY, "{}");
    const atom = store?.atoms.session;
    if (atom) atom.set({ ...atom.get(), data: null, error: null, isPending: false });
    storage.setItem(SESSION_KEY, "{}");
  }
  return {
    id: "pages-native",
    getActions(_fetch, clientStore) {
      store = clientStore;
      // Better Auth's browser mount fetch is gated on `window`. Nitro has no DOM;
      // use the same session atom/refetch and leave its refresh manager in charge.
      if (typeof window === "undefined")
        onMount(clientStore.atoms.session, () => {
          const timer = setTimeout(() => {
            void clientStore.atoms.session.get().refetch();
          }, 0);
          return () => clearTimeout(timer);
        });
      return { getCookie: async () => cookieHeader(storage.getItem(COOKIE_KEY)) };
    },
    fetchPlugins: [
      {
        id: "pages-native",
        name: "Pages native session",
        async init(url, options) {
          const path = new URL(url, options?.baseURL).pathname;
          if (path.endsWith("/get-session") && !hydrated) {
            const atom = store?.atoms.session;
            const state = atom?.get();
            const cached = safeJSONParse<{
              user: { id: string };
              session: { id: string; expiresAt: string };
            }>(storage.getItem(SESSION_KEY) ?? "{}");
            if (
              atom &&
              state?.data === null &&
              cached?.user?.id &&
              cached.session?.id &&
              new Date(cached.session.expiresAt).getTime() > Date.now()
            ) {
              atom.set({ ...state, data: cached, error: null });
            }
            hydrated = true;
          }
          const cookie = cookieHeader(storage.getItem(COOKIE_KEY));
          if (path.endsWith("/sign-out")) clearSessionCache();
          return {
            url,
            options: {
              ...options,
              credentials: "omit",
              headers: {
                ...options?.headers,
                cookie,
                "expo-origin": "pages://",
                "x-skip-oauth-proxy": "true",
              },
            },
          };
        },
        hooks: {
          async onSuccess(context) {
            const path = new URL(context.request.url).pathname;
            const header = context.response.headers.get("set-cookie");
            if (
              header &&
              [...parseSetCookieHeader(header).keys()].some((name) =>
                stripSecureCookiePrefix(name).startsWith("better-auth"),
              )
            ) {
              const previous = storage.getItem(COOKIE_KEY);
              const next = setCookie(header, previous);
              storage.setItem(COOKIE_KEY, next);
              if (sessionChanged(previous, next)) store?.notify("$sessionSignal");
            }
            if (path.endsWith("/get-session"))
              storage.setItem(SESSION_KEY, JSON.stringify(context.data));
            if (path.endsWith("/sign-out")) clearSessionCache();
          },
        },
      },
    ],
  };
}
