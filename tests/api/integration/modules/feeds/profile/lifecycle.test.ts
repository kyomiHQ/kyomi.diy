import { describe, expect, test } from "bun:test";
import { Effect } from "effect";
import { sql } from "drizzle-orm";
import { releaseManualFeedProfile, setManualFeedProfile } from "@modules/feeds/profile/manual";
import { getFeedProfile } from "@modules/feeds/profile/queries";
import { refreshFeedProfile } from "@modules/feeds/profile/refresh";
import { ADMIN, HEADERS, url, withTables } from "./db-fixtures";

/** Automatic build and manual override against a real Postgres. See db-fixtures.ts to run it. */
describe.skipIf(!url)("feed profile lifecycle (real Postgres)", () => {
  test("a feed reads as pending, refresh makes it ready from its labels, and a second refresh changes nothing", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* t.label("f1", "Technology");

        const before = yield* getFeedProfile("f1");
        expect(before).toMatchObject({ status: "pending", source: "feed_metadata", topics: [] });
        expect(yield* t.profile("f1")).toBeUndefined();

        expect(yield* refreshFeedProfile("f1")).toBe(true);
        const row = yield* t.profile("f1");
        expect(row).toMatchObject({
          status: "ready",
          source: "feed_metadata",
          summary: "Weekly reporting on software.",
          topics: ["Technology"],
        });
        expect(row?.content_hash).toBeTruthy();

        expect(yield* refreshFeedProfile("f1")).toBe(false);
        const after = yield* t.profile("f1");
        expect(after?.updated_at).toEqual(row?.updated_at);
        expect(after?.generated_at).toEqual(row?.generated_at);
      }),
    );
  });

  test("a label change rewrites the profile; the hash tracks the output", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* t.label("f1", "Technology");
        yield* refreshFeedProfile("f1");
        const first = yield* t.profile("f1");

        yield* t.label("f1", "Sports");
        expect(yield* refreshFeedProfile("f1")).toBe(true);
        const second = yield* t.profile("f1");

        expect(second?.content_hash).not.toBe(first?.content_hash);
        expect([...(second?.topics as string[])].sort()).toEqual(["Sports", "Technology"]);
      }),
    );
  });

  test("a feed with no description still gets a profile, with a null summary", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1", null);

        expect(yield* refreshFeedProfile("f1")).toBe(true);
        expect(yield* t.profile("f1")).toMatchObject({ status: "ready", summary: null });
      }),
    );
  });

  test("a placeholder description is dropped, not stored as the summary", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1", "Follow recent articles from this feed");

        yield* refreshFeedProfile("f1");

        expect((yield* t.profile("f1"))?.summary).toBeNull();
      }),
    );
  });

  test("refreshing a feed that does not exist is FEED_NOT_FOUND and writes no row", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        const error = yield* Effect.flip(refreshFeedProfile("missing"));

        expect(error).toMatchObject({ _tag: "NotFound", code: "FEED_NOT_FOUND" });
        expect(yield* t.query(sql`SELECT 1 FROM feed_profiles`)).toEqual([]);
      }),
    );
  });
});

describe.skipIf(!url)("manual override (real Postgres)", () => {
  test("an edit changes only the fields it names and keeps the rest of the automatic profile", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* t.label("f1", "Technology");
        yield* refreshFeedProfile("f1");

        const dto = yield* setManualFeedProfile(ADMIN, HEADERS, "f1", {
          summary: "  Hand written.  ",
        });

        expect(dto).toMatchObject({
          source: "manual",
          status: "ready",
          summary: "Hand written.",
          topics: ["Technology"],
        });
        expect((yield* t.profile("f1"))?.content_hash).toBeNull();
      }),
    );
  });

  test("automation never overwrites a manual profile, even after the labels change", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* t.label("f1", "Technology");
        yield* setManualFeedProfile(ADMIN, HEADERS, "f1", {
          summary: "Hand written.",
          topics: ["Sports"],
        });
        const before = yield* t.profile("f1");

        yield* t.label("f1", "Science & Research");
        expect(yield* refreshFeedProfile("f1")).toBe(false);

        expect(yield* t.profile("f1")).toEqual(before);
      }),
    );
  });

  test("a null clears a field and the refresh does not refill it", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* setManualFeedProfile(ADMIN, HEADERS, "f1", { summary: null });

        yield* refreshFeedProfile("f1");

        expect((yield* t.profile("f1"))?.summary).toBeNull();
      }),
    );
  });

  test("an edit on a never-profiled feed starts from the automatic profile", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* t.label("f1", "Technology");

        const dto = yield* setManualFeedProfile(ADMIN, HEADERS, "f1", {
          publishingCadence: "weekly",
        });

        expect(dto).toMatchObject({
          source: "manual",
          publishingCadence: "weekly",
          summary: "Weekly reporting on software.",
          topics: ["Technology"],
        });
      }),
    );
  });

  test("editing a feed that does not exist is FEED_NOT_FOUND and creates no profile", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        const error = yield* Effect.flip(
          setManualFeedProfile(ADMIN, HEADERS, "missing", { summary: "x" }),
        );

        expect(error).toMatchObject({ _tag: "NotFound", code: "FEED_NOT_FOUND" });
        expect(yield* t.query(sql`SELECT 1 FROM feed_profiles`)).toEqual([]);
      }),
    );
  });

  test("a rejected edit leaves the stored profile exactly as it was", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* refreshFeedProfile("f1");
        const before = yield* t.profile("f1");

        const error = yield* Effect.flip(
          setManualFeedProfile(ADMIN, HEADERS, "f1", { summary: "ok", topics: ["Nope"] }),
        );

        expect(error).toMatchObject({ code: "INVALID_PROFILE_TOPIC" });
        expect(yield* t.profile("f1")).toEqual(before);
      }),
    );
  });

  test("releasing returns the feed to automation: stale, one job, then rebuilt without the hand edit", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* setManualFeedProfile(ADMIN, HEADERS, "f1", { summary: "Hand written." });

        yield* releaseManualFeedProfile(ADMIN, HEADERS, "f1");
        expect(yield* t.profile("f1")).toMatchObject({
          source: "feed_metadata",
          status: "stale",
          content_hash: null,
        });
        expect(t.published).toHaveLength(1);

        expect(yield* refreshFeedProfile("f1")).toBe(true);
        expect(yield* t.profile("f1")).toMatchObject({
          source: "feed_metadata",
          status: "ready",
          summary: "Weekly reporting on software.",
        });
      }),
    );
  });

  test("releasing a profile that is not manual is a 404 and queues nothing", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* refreshFeedProfile("f1");

        const error = yield* Effect.flip(releaseManualFeedProfile(ADMIN, HEADERS, "f1"));

        expect(error).toMatchObject({ _tag: "NotFound", code: "PROFILE_OVERRIDE_NOT_FOUND" });
        expect(t.published).toEqual([]);
      }),
    );
  });
});
