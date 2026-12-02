import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import { fetchMobile, prefetchMobile } from "../../../../apps/mobile/src/lib/mobile-fetch";

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  mock.restore();
});
const headers = (key: string, cookie = "session=a") => ({ prefetchKey: key, cookie });

describe("native fetch prefetch contract", () => {
  test("joins one request, strips the internal header and returns independent bodies", async () => {
    const fetch = mock(async (_url: unknown, init?: RequestInit) => {
      expect(new Headers(init?.headers).has("prefetchKey")).toBe(false);
      expect(new Headers(init?.headers).get("cookie")).toBe("session=a");
      return new Response("article");
    });
    globalThis.fetch = fetch as unknown as typeof globalThis.fetch;
    await prefetchMobile("https://pages.invalid/join", { headers: headers("join") });
    const first = await fetchMobile("https://pages.invalid/join", { headers: headers("join") });
    const second = await fetchMobile("https://pages.invalid/join", { headers: headers("join") });
    expect(await first.text()).toBe("article");
    expect(await second.text()).toBe("article");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("never shares a prefetched response across accounts", async () => {
    const fetch = mock(
      async (_url: unknown, init?: RequestInit) =>
        new Response(new Headers(init?.headers).get("cookie")),
    );
    globalThis.fetch = fetch as unknown as typeof globalThis.fetch;
    await prefetchMobile("https://pages.invalid/accounts", { headers: headers("accounts") });
    const response = await fetchMobile("https://pages.invalid/accounts", {
      headers: headers("accounts", "session=b"),
    });
    expect(await response.text()).toBe("session=b");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("aborts a joined consumer promptly without cancelling the shared prefetch", async () => {
    let finish!: (response: Response) => void;
    globalThis.fetch = mock(
      () =>
        new Promise<Response>((resolve) => {
          finish = resolve;
        }),
    ) as unknown as typeof globalThis.fetch;
    const prefetch = prefetchMobile("https://pages.invalid/abort", { headers: headers("abort") });
    const controller = new AbortController();
    const joined = fetchMobile("https://pages.invalid/abort", {
      headers: headers("abort"),
      signal: controller.signal,
    });
    const reason = new Error("reader left");
    controller.abort(reason);
    await expect(joined).rejects.toBe(reason);
    finish(new Response("still available"));
    await prefetch;
    expect(
      await (
        await fetchMobile("https://pages.invalid/abort", { headers: headers("abort") })
      ).text(),
    ).toBe("still available");
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  test("expires the prior native cache's five-second freshness window", async () => {
    let now = 1000;
    spyOn(Date, "now").mockImplementation(() => now);
    const fetch = mock(async () => new Response("fresh"));
    globalThis.fetch = fetch as unknown as typeof globalThis.fetch;
    await prefetchMobile("https://pages.invalid/expiry", { headers: headers("expiry") });
    now += 5001;
    await fetchMobile("https://pages.invalid/expiry", { headers: headers("expiry") });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("a failed prefetch can retry and never caches a mutation", async () => {
    const fetch = mock(async () => {
      throw new Error("offline");
    });
    globalThis.fetch = fetch as unknown as typeof globalThis.fetch;
    await expect(
      prefetchMobile("https://pages.invalid/retry", { headers: headers("retry") }),
    ).rejects.toThrow("offline");
    globalThis.fetch = mock(
      async () => new Response("retried"),
    ) as unknown as typeof globalThis.fetch;
    await prefetchMobile("https://pages.invalid/retry", { headers: headers("retry") });
    expect(
      await (
        await fetchMobile("https://pages.invalid/retry", { headers: headers("retry") })
      ).text(),
    ).toBe("retried");
    await expect(
      prefetchMobile("https://pages.invalid/post", { headers: headers("post"), method: 2 }),
    ).rejects.toThrow("GET");
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });
});
