import { expect, test } from "bun:test";
import { syncFeedToSearch } from "../../../../../../packages/ingest/src/services/feed/search";

test("search sync trims trailing slashes without rescanning long URLs", async () => {
  const savedFetch = globalThis.fetch;
  const requests: string[] = [];
  try {
    globalThis.fetch = Object.assign(
      async (input: string | URL | Request) => {
        requests.push(String(input));
        return new Response("{}", { status: 200 });
      },
      { preconnect: savedFetch.preconnect },
    );
    for (const count of [0, 1, 100, 200_000]) {
      await syncFeedToSearch(
        { url: "https://search.test" + "/".repeat(count) },
        {
          id: "1",
          title: "Feed",
          description: "",
          link: null,
          iconUrl: null,
          canonicalUrl: "https://feed.test",
          categoryLabels: [],
        },
      );
      expect(requests.at(-1)).toBe("https://search.test/indexes/feeds/documents");
      const nearMiss = "https://search.test/" + "/".repeat(count) + "x";
      await syncFeedToSearch(
        { url: nearMiss },
        {
          id: "1",
          title: "Feed",
          description: "",
          link: null,
          iconUrl: null,
          canonicalUrl: "https://feed.test",
          categoryLabels: [],
        },
      );
      expect(requests.at(-1)).toBe(`${nearMiss}/indexes/feeds/documents`);
    }
  } finally {
    globalThis.fetch = savedFetch;
  }
});
