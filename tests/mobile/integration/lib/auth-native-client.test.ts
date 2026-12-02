// Exercises the actual Better Auth client with the native plugin and a protected-store boundary.
import { expect, test } from "bun:test";
import { createAuthClient } from "better-auth/client";
import { nativeAuthClient, cookieHeader } from "../../../../apps/mobile/src/lib/auth-client";
test("native sign-in, cookie replay and sign-out work through real Better Auth hooks", async () => {
  const records = new Map<string, string>();
  const seen: Headers[] = [];
  const plugin = nativeAuthClient({
    getCredential: (key) => records.get(key),
    setCredential: (key, value) => {
      records.set(key, value);
    },
    removeCredential: (key) => {
      records.delete(key);
    },
  });
  const client = createAuthClient({
    baseURL: "https://api.pages.test",
    plugins: [plugin],
    fetchOptions: {
      customFetchImpl: async (url, init) => {
        seen.push(new Headers(init?.headers));
        const signOut = String(url).endsWith("/sign-out");
        return new Response(JSON.stringify({ success: true }), {
          headers: {
            "content-type": "application/json",
            "set-cookie": signOut
              ? "better-auth.session_token=; Max-Age=0; Path=/"
              : "better-auth.session_token=session-from-server; Max-Age=3600; Path=/; HttpOnly",
          },
        });
      },
    },
  });
  await client.$fetch("/oauth/token", { method: "POST", body: { code: "fixture" } });
  expect(cookieHeader(records.get("better-auth_cookie") ?? null)).toBe(
    "better-auth.session_token=session-from-server",
  );
  await client.$fetch("/get-session");
  expect(seen[1]?.get("cookie")).toBe("better-auth.session_token=session-from-server");
  expect(seen[1]?.get("expo-origin")).toBe("pages://");
  await client.signOut();
  expect(cookieHeader(records.get("better-auth_cookie") ?? null)).toBe("");
  expect(records.get("better-auth_session_data")).toBe("{}");
});

test.each(["rejected", "offline"] as const)(
  "%s sign-out sends the old cookie but clears local session before flight and keeps it cleared",
  async (failure) => {
    const now = new Date();
    const signedIn = {
      user: {
        id: "user",
        name: "Reader",
        email: "reader@pages.test",
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
        image: null,
      },
      session: {
        id: "session",
        token: "old-token",
        userId: "user",
        expiresAt: new Date(Date.now() + 3_600_000),
        createdAt: now,
        updatedAt: now,
        ipAddress: null,
        userAgent: null,
      },
    };
    const records = new Map([
      [
        "better-auth_cookie",
        JSON.stringify({ "better-auth.session_token": { value: "old-token", expires: null } }),
      ],
      ["better-auth_session_data", JSON.stringify(signedIn)],
    ]);
    let entered!: () => void;
    let finish!: () => void;
    const started = new Promise<void>((resolve) => {
      entered = resolve;
    });
    const settled = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const requests: { path: string; cookie: string | null }[] = [];
    const networkError = new Error("offline");
    const client = createAuthClient({
      baseURL: "https://api.pages.test",
      plugins: [
        nativeAuthClient({
          getCredential: (key) => records.get(key),
          setCredential: (key, value) => {
            records.set(key, value);
          },
          removeCredential: (key) => {
            records.delete(key);
          },
        }),
      ],
      fetchOptions: {
        customFetchImpl: async (url, init) => {
          const path = new URL(String(url)).pathname;
          requests.push({ path, cookie: new Headers(init?.headers).get("cookie") });
          if (path.endsWith("/sign-out")) {
            entered();
            await settled;
            if (failure === "offline") throw networkError;
            return new Response(JSON.stringify({ code: "UNAVAILABLE", message: "Unavailable" }), {
              status: 503,
              headers: { "content-type": "application/json" },
            });
          }
          return new Response("null", { headers: { "content-type": "application/json" } });
        },
      },
    });
    const sessionAtom = client.$store.atoms.session;
    sessionAtom.set({ ...sessionAtom.get(), data: signedIn, error: null, isPending: false });
    expect(sessionAtom.get().data?.user.id).toBe("user");
    const changes: unknown[] = [];
    const stop = client.useSession.listen((value) => changes.push(value.data));
    // Capture rejection immediately so the intentionally blocked network failure is handled.
    const result = client.signOut().then(
      (value: Awaited<ReturnType<typeof client.signOut>>) => ({ value }),
      (error: unknown) => ({ error }),
    );
    await started;
    stop();
    expect(requests[0]).toEqual({
      path: "/api/auth/sign-out",
      cookie: "better-auth.session_token=old-token",
    });
    expect(records.get("better-auth_cookie")).toBe("{}");
    expect(records.get("better-auth_session_data")).toBe("{}");
    expect(client.useSession.get()).toMatchObject({ data: null, error: null, isPending: false });
    expect(changes).toContain(null);
    finish();
    const outcome = await result;
    if (failure === "offline") expect("error" in outcome && outcome.error).toBe(networkError);
    else expect("value" in outcome && outcome.value.error?.status).toBe(503);
    expect(client.useSession.get().data).toBeNull();
    expect(records.get("better-auth_cookie")).toBe("{}");
    expect(records.get("better-auth_session_data")).toBe("{}");
    // A subsequent real session refresh sends no credential and cannot hydrate the old cache.
    await client.useSession.get().refetch();
    expect(requests.at(-1)).toEqual({ path: "/api/auth/get-session", cookie: "" });
    expect(client.useSession.get().data).toBeNull();
    expect(JSON.parse(records.get("better-auth_session_data")!)).toBeNull();
  },
);
