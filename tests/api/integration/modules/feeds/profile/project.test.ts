import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { FeedSearch, type FeedProfileSearchFields } from "@adapters/search/service";
import { projectFeedProfileToSearch } from "@modules/feeds/profile/project";
import { fakeDb } from "@api-tests/support/layers";

function setup(rows: unknown[], configured = true) {
  const sent: FeedProfileSearchFields[][] = [];
  const search = Layer.succeed(
    FeedSearch,
    FeedSearch.of({
      isConfigured: () => configured,
      upsert: () => Effect.void,
      updateProfile: (fields) => Effect.sync(() => void sent.push([...fields])),
      remove: () => Effect.void,
      search: () => Effect.succeed([]),
    }),
  );
  const db = fakeDb({
    select: () => ({ from: () => ({ where: () => ({ limit: () => Promise.resolve(rows) }) }) }),
  });
  const run = projectFeedProfileToSearch("feed-1").pipe(
    Effect.provide(Layer.mergeAll(search, db)),
    Effect.runPromise,
  );
  return { sent, run };
}

const ready = {
  summary: "Weekly reporting on software.",
  publisherName: "Example",
  topics: ["Technology"],
  status: "ready",
};

describe("projectFeedProfileToSearch", () => {
  test("sends the ready profile's fields and nothing else", async () => {
    const { sent, run } = setup([ready]);

    expect(await run).toBe(true);
    expect(sent).toEqual([
      [
        {
          id: "feed-1",
          profileSummary: ready.summary,
          publisherName: "Example",
          topics: ["Technology"],
        },
      ],
    ]);
  });

  test.each(["pending", "stale", "failed"])("does not project a %s profile", async (status) => {
    const { sent, run } = setup([{ ...ready, status }]);

    expect(await run).toBe(false);
    expect(sent).toEqual([]);
  });

  test("does nothing when the feed has no profile row", async () => {
    const { sent, run } = setup([]);

    expect(await run).toBe(false);
    expect(sent).toEqual([]);
  });

  test("sends nothing when search is not configured", async () => {
    const { sent, run } = setup([ready], false);

    expect(await run).toBe(false);
    expect(sent).toEqual([]);
  });
});
