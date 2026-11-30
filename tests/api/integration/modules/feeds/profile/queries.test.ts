import { describe, expect, test } from "bun:test";
import { Effect } from "effect";
import { getFeedProfile } from "@modules/feeds/profile/queries";
import { fakeDb } from "@api-tests/support/layers";

/** A db whose `select().from().leftJoin().where().limit()` resolves to `rows`. */
function profileDb(rows: unknown[]) {
  return fakeDb({
    select: () => ({
      from: () => ({
        leftJoin: () => ({ where: () => ({ limit: () => Promise.resolve(rows) }) }),
      }),
    }),
  });
}

const failureOf = <A, E>(effect: Effect.Effect<A, E>) => Effect.runPromise(Effect.flip(effect));

describe("feed profile query", () => {
  test("returns the profile row joined with its feed", async () => {
    const generated = new Date("2026-05-01T00:00:00.000Z");
    const updated = new Date("2026-05-02T00:00:00.000Z");
    const db = profileDb([
      {
        feedId: "f1",
        title: "Example Feed",
        siteUrl: "https://example.com",
        language: "en",
        faviconUrl: null,
        status: "ready",
        source: "enriched",
        summary: "Weekly reporting on software.",
        publisherName: "Example Media",
        topics: ["software", "startups"],
        publishingCadence: "weekly",
        profileImageUrl: null,
        generatedAt: generated,
        updatedAt: updated,
      },
    ]);

    const profile = await Effect.runPromise(getFeedProfile("f1").pipe(Effect.provide(db)));

    expect(profile).toEqual({
      feedId: "f1",
      status: "ready",
      source: "enriched",
      title: "Example Feed",
      siteUrl: "https://example.com",
      language: "en",
      faviconUrl: null,
      summary: "Weekly reporting on software.",
      publisherName: "Example Media",
      topics: ["software", "startups"],
      publishingCadence: "weekly",
      profileImageUrl: null,
      generatedAt: "2026-05-01T00:00:00.000Z",
      updatedAt: "2026-05-02T00:00:00.000Z",
    });
  });

  test("a feed with no profile row is pending, not an error", async () => {
    // LEFT JOIN: every feed_profiles column comes back null.
    const db = profileDb([
      {
        feedId: "f2",
        title: "Bare Feed",
        siteUrl: null,
        language: null,
        faviconUrl: null,
        status: null,
        source: null,
        summary: null,
        publisherName: null,
        topics: null,
        publishingCadence: null,
        profileImageUrl: null,
        generatedAt: null,
        updatedAt: null,
      },
    ]);

    const profile = await Effect.runPromise(getFeedProfile("f2").pipe(Effect.provide(db)));

    expect(profile.status).toBe("pending");
    expect(profile.source).toBe("feed_metadata");
    expect(profile.topics).toEqual([]);
    expect(profile.generatedAt).toBeNull();
    expect(profile.title).toBe("Bare Feed");
  });

  test("an unknown feed fails with FEED_NOT_FOUND", async () => {
    const db = profileDb([]);

    const error = await failureOf(getFeedProfile("missing").pipe(Effect.provide(db)));

    expect(error).toMatchObject({ _tag: "NotFound", code: "FEED_NOT_FOUND" });
  });
});
