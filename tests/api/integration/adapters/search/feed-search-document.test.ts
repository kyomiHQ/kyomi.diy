import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { FeedSearch, type FeedSearchDocument } from "@adapters/search/service";
import { scriptedHttpClient, type ScriptedRequest } from "@api-tests/support/http";
import { testConfig } from "@api-tests/support/layers";

const enrichedDocument: FeedSearchDocument = {
  id: "feed-1",
  url: "https://a.example.com/rss",
  title: "Alpha",
  description: "An example feed",
  link: "https://a.example.com",
  faviconUrl: null,
  sourceKind: "rss",
  language: "en",
  categories: ["engineering"],
  contentType: "article",
  qualityScore: 0.9,
  domain: "a.example.com",
};

function upsertWith(config: Record<string, string>) {
  const requests: ScriptedRequest[] = [];
  const layer = FeedSearch.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        scriptedHttpClient((request) => {
          requests.push(request);
          return new Response(null, { status: 202 });
        }),
        testConfig(config),
      ),
    ),
  );
  const run = FeedSearch.use((search) => search.upsert([enrichedDocument])).pipe(
    Effect.provide(layer),
  );
  return { requests, run };
}

describe("feed search document", () => {
  test("sends the source metadata fields (sourceKind, language, categories, contentType, domain)", async () => {
    const { requests, run } = upsertWith({ MEILI_URL: "http://meili.local" });

    await Effect.runPromise(run);

    const upsert = requests.find((request) => request.url.endsWith("/documents"));
    expect(JSON.parse(upsert?.body ?? "[]")).toEqual([enrichedDocument]);
  });

  test("upsert is a safe no-op when Meili is not configured", async () => {
    const { requests, run } = upsertWith({});

    await expect(Effect.runPromise(run)).resolves.toBeUndefined();
    expect(requests).toEqual([]);
  });

  test("writes with PUT, so a feed refresh does not erase fields it does not carry", async () => {
    const { requests, run } = upsertWith({ MEILI_URL: "http://meili.local" });

    await Effect.runPromise(run);

    const write = requests.find((request) => request.url.endsWith("/documents"));
    expect(write?.method).toBe("PUT");
  });

  test("updateProfile sends only the profile fields, and only for feeds already indexed", async () => {
    const requests: ScriptedRequest[] = [];
    const layer = FeedSearch.layer.pipe(
      Layer.provide(
        Layer.mergeAll(
          scriptedHttpClient((request) => {
            requests.push(request);
            return request.url.endsWith("/documents/fetch")
              ? Response.json({ results: [{ id: "feed-1" }] })
              : new Response(null, { status: 202 });
          }),
          testConfig({ MEILI_URL: "http://meili.local" }),
        ),
      ),
    );
    const fields = {
      id: "feed-1",
      profileSummary: "Weekly reporting on software.",
      publisherName: "Example",
      topics: ["Technology"],
    };
    const missing = { id: "feed-2", profileSummary: null, publisherName: null, topics: [] };

    const updated = await Effect.runPromise(
      FeedSearch.use((search) => search.updateProfile([fields, missing])).pipe(
        Effect.provide(layer),
      ),
    );

    const lookup = requests.find((request) => request.url.endsWith("/documents/fetch"));
    expect(JSON.parse(lookup?.body ?? "{}").ids).toEqual(["feed-1", "feed-2"]);
    const write = requests.find((request) => request.url.endsWith("/documents"));
    expect(write?.method).toBe("PUT");
    expect(JSON.parse(write?.body ?? "[]")).toEqual([fields]);
    expect(updated).toBe(1);
  });

  test("updateProfile writes nothing when none of the feeds are indexed", async () => {
    const requests: ScriptedRequest[] = [];
    const layer = FeedSearch.layer.pipe(
      Layer.provide(
        Layer.mergeAll(
          scriptedHttpClient((request) => {
            requests.push(request);
            return request.url.endsWith("/documents/fetch")
              ? Response.json({ results: [] })
              : new Response(null, { status: 202 });
          }),
          testConfig({ MEILI_URL: "http://meili.local" }),
        ),
      ),
    );

    const updated = await Effect.runPromise(
      FeedSearch.use((search) =>
        search.updateProfile([
          { id: "feed-9", profileSummary: "x", publisherName: null, topics: [] },
        ]),
      ).pipe(Effect.provide(layer)),
    );

    expect(updated).toBe(0);
    expect(
      requests.some((request) => request.method === "PUT" && request.url.endsWith("/documents")),
    ).toBe(false);
  });

  test("the profile fields are searchable and topics are filterable", async () => {
    const { requests, run } = upsertWith({ MEILI_URL: "http://meili.local" });

    await Effect.runPromise(run);

    const body = (suffix: string) =>
      JSON.parse(requests.find((request) => request.url.endsWith(suffix))?.body ?? "[]");
    expect(body("/settings/searchable-attributes")).toEqual(
      expect.arrayContaining(["publisherName", "profileSummary", "topics"]),
    );
    expect(body("/settings/filterable-attributes")).toContain("topics");
  });
});
