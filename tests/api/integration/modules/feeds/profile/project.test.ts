import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { FeedSearch, type FeedProfileSearchFields } from "@adapters/search/service";
import {
  projectFeedProfilesToSearch,
  projectFeedProfileToSearch,
} from "@modules/feeds/profile/project";
import { fakeDb } from "@api-tests/support/layers";

/** `indexed` is what the fake index reports updated; it is clamped to the batch size. */
function setup(rows: unknown[], options: { configured?: boolean; indexed?: string[] } = {}) {
  const sent: FeedProfileSearchFields[][] = [];
  const search = Layer.succeed(
    FeedSearch,
    FeedSearch.of({
      isConfigured: () => options.configured ?? true,
      upsert: () => Effect.void,
      updateProfile: (fields) =>
        Effect.sync(() => {
          sent.push([...fields]);
          return fields.filter((field) => (options.indexed ?? [field.id]).includes(field.id))
            .length;
        }),
      remove: () => Effect.void,
      search: () => Effect.succeed([]),
    }),
  );
  const db = fakeDb({ select: () => ({ from: () => ({ where: () => Promise.resolve(rows) }) }) });
  const provide = <A, E>(
    effect: Effect.Effect<A, E, FeedSearch | import("@adapters/db/service").Db>,
  ) =>
    Effect.runPromise(
      effect.pipe(Effect.provide(Layer.mergeAll(search, db))) as Effect.Effect<A, E>,
    );
  return { sent, provide };
}

const ready = {
  feedId: "feed-1",
  summary: "Weekly reporting on software.",
  publisherName: "Example",
  topics: ["Technology"],
};

describe("projectFeedProfilesToSearch", () => {
  test("sends each ready profile's fields and nothing else", async () => {
    const { sent, provide } = setup([ready]);

    expect(await provide(projectFeedProfilesToSearch(["feed-1"]))).toBe(1);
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

  test("counts only the documents the index actually updated", async () => {
    const { provide } = setup([ready, { ...ready, feedId: "feed-2" }], { indexed: ["feed-2"] });

    expect(await provide(projectFeedProfilesToSearch(["feed-1", "feed-2"]))).toBe(1);
  });

  test("does nothing when no feed ids are given or no profile is ready", async () => {
    const empty = setup([]);

    expect(await empty.provide(projectFeedProfilesToSearch([]))).toBe(0);
    expect(await empty.provide(projectFeedProfilesToSearch(["feed-1"]))).toBe(0);
    expect(empty.sent).toEqual([[]]);
  });

  test("sends nothing when search is not configured", async () => {
    const { sent, provide } = setup([ready], { configured: false });

    expect(await provide(projectFeedProfilesToSearch(["feed-1"]))).toBe(0);
    expect(sent).toEqual([]);
  });
});

describe("projectFeedProfileToSearch", () => {
  test("is true only when the document was updated", async () => {
    expect(await setup([ready]).provide(projectFeedProfileToSearch("feed-1"))).toBe(true);
    expect(
      await setup([ready], { indexed: [] }).provide(projectFeedProfileToSearch("feed-1")),
    ).toBe(false);
  });
});
