import { describe, expect, test } from "bun:test";
import { Effect, Exit } from "effect";
import { sql } from "drizzle-orm";
import { runProfileBackfill } from "@modules/feeds/profile/backfill";
import { markFeedProfilesStale } from "@modules/feeds/profile/stale";
import { url, withTables, type Helpers } from "./db-fixtures";

/** Staleness flagging, the catalog backfill and the schema, against a real Postgres. See db-fixtures.ts to run it. */
describe.skipIf(!url)("staleness and backfill (real Postgres)", () => {
  const OLD = new Date("2020-01-01T00:00:00Z");
  const SINCE = new Date("2026-01-01T00:00:00Z");

  /** Insert a profile row directly, so each status and source can be set up exactly. */
  const seedProfile = (t: Helpers, feedId: string, status: string, source = "feed_metadata") =>
    t.query(
      sql`INSERT INTO feed_profiles(feed_id,status,source,topics) VALUES (${feedId}, ${status}, ${source}, '{}')`,
    );

  test("only ready, non-manual profiles whose labels were rewritten since the run started are flagged", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        for (const id of ["fresh", "old", "manual", "failed", "other-model"]) {
          yield* t.feed(id);
        }
        yield* t.label("fresh", "Technology", { provenance: "classifier", modelId: "m1" });
        yield* t.label("old", "Technology", {
          provenance: "classifier",
          modelId: "m1",
          updatedAt: OLD,
        });
        yield* t.label("manual", "Technology", { provenance: "classifier", modelId: "m1" });
        yield* t.label("failed", "Technology", { provenance: "classifier", modelId: "m1" });
        yield* t.label("other-model", "Technology", { provenance: "classifier", modelId: "m2" });
        yield* seedProfile(t, "fresh", "ready");
        yield* seedProfile(t, "old", "ready");
        yield* seedProfile(t, "manual", "ready", "manual");
        yield* seedProfile(t, "failed", "failed");
        yield* seedProfile(t, "other-model", "ready");

        expect(yield* markFeedProfilesStale("m1", SINCE)).toBe(1);

        const states = yield* t.query(
          sql`SELECT feed_id, status FROM feed_profiles ORDER BY feed_id`,
        );
        expect(Object.fromEntries(states.map((row) => [row.feed_id, row.status]))).toEqual({
          failed: "failed",
          fresh: "stale",
          manual: "ready",
          old: "ready",
          "other-model": "ready",
        });
      }),
    );
  });

  test("a second flagging run flags nothing new", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.feed("f1");
        yield* t.label("f1", "Technology", { provenance: "classifier", modelId: "m1" });
        yield* seedProfile(t, "f1", "ready");

        expect(yield* markFeedProfilesStale("m1", SINCE)).toBe(1);
        expect(yield* markFeedProfilesStale("m1", SINCE)).toBe(0);
      }),
    );
  });

  const backfillArgs = {
    apply: true,
    pageSize: 2,
    concurrency: 1,
    limit: null,
    project: false,
    projectOnly: false,
  };

  test("the backfill builds missing, stale and failed profiles, leaves ready and manual ones alone, and resumes cleanly", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        for (const id of ["a-missing", "b-stale", "c-failed", "d-ready", "e-manual"]) {
          yield* t.feed(id);
        }
        yield* seedProfile(t, "b-stale", "stale");
        yield* seedProfile(t, "c-failed", "failed");
        yield* seedProfile(t, "d-ready", "ready");
        yield* seedProfile(t, "e-manual", "ready", "manual");
        const untouched = yield* t.query(
          sql`SELECT * FROM feed_profiles WHERE feed_id IN ('d-ready','e-manual') ORDER BY feed_id`,
        );

        const dry = yield* runProfileBackfill({ ...backfillArgs, apply: false });
        expect(dry).toMatchObject({ eligible: 3, written: 0 });
        expect(yield* t.query(sql`SELECT 1 FROM feed_profiles`)).toHaveLength(4);

        const applied = yield* runProfileBackfill(backfillArgs);
        expect(applied).toMatchObject({ eligible: 3, written: 3, skipped: 0, failed: 0 });

        const states = yield* t.query(
          sql`SELECT feed_id, status FROM feed_profiles ORDER BY feed_id`,
        );
        expect(states.map((row) => row.status)).toEqual([
          "ready",
          "ready",
          "ready",
          "ready",
          "ready",
        ]);
        expect(
          yield* t.query(
            sql`SELECT * FROM feed_profiles WHERE feed_id IN ('d-ready','e-manual') ORDER BY feed_id`,
          ),
        ).toEqual(untouched);

        expect(yield* runProfileBackfill(backfillArgs)).toMatchObject({ eligible: 0 });
      }),
    );
  });

  test("--limit stops after that many feeds and the next run continues from where it stopped", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        for (const id of ["a", "b", "c", "d", "e"]) {
          yield* t.feed(id);
        }

        const first = yield* runProfileBackfill({ ...backfillArgs, limit: 3 });
        const second = yield* runProfileBackfill(backfillArgs);

        expect(first).toMatchObject({ eligible: 3, written: 3 });
        expect(second).toMatchObject({ eligible: 2, written: 2 });
        expect(yield* t.query(sql`SELECT 1 FROM feed_profiles`)).toHaveLength(5);
      }),
    );
  });
});

describe.skipIf(!url)("schema guarantees (real Postgres)", () => {
  test.each([
    ["an unknown status", sql`INSERT INTO feed_profiles(feed_id,status) VALUES ('x','bogus')`],
    ["an unknown source", sql`INSERT INTO feed_profiles(feed_id,source) VALUES ('x','bogus')`],
    [
      "an unknown cadence",
      sql`INSERT INTO feed_profiles(feed_id,publishing_cadence) VALUES ('x','hourly')`,
    ],
  ])("the CHECK constraints reject %s", async (_name, statement) => {
    await withTables((t) =>
      Effect.gen(function* () {
        expect(Exit.isFailure(yield* t.attempt(statement))).toBe(true);
        expect(yield* t.query(sql`SELECT 1 FROM feed_profiles`)).toEqual([]);
      }),
    );
  });

  test("a row with only a feed id gets the safe defaults", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.query(sql`INSERT INTO feed_profiles(feed_id) VALUES ('x')`);

        expect(yield* t.profile("x")).toMatchObject({
          status: "pending",
          source: "feed_metadata",
          topics: [],
          publishing_cadence: null,
          summary: null,
        });
      }),
    );
  });

  test("a feed id can have only one profile", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        yield* t.query(sql`INSERT INTO feed_profiles(feed_id) VALUES ('x')`);

        expect(
          Exit.isFailure(yield* t.attempt(sql`INSERT INTO feed_profiles(feed_id) VALUES ('x')`)),
        ).toBe(true);
      }),
    );
  });

  test("the work-queue query is served by an index, not a table scan", async () => {
    await withTables((t) =>
      Effect.gen(function* () {
        for (let n = 0; n < 50; n += 1) {
          yield* t.query(
            sql`INSERT INTO feed_profiles(feed_id,status) VALUES (${`f${n}`}, ${n % 10 === 0 ? "stale" : "ready"})`,
          );
        }
        yield* t.query(sql`ANALYZE feed_profiles`);
        yield* t.query(sql`SET enable_seqscan = off`);

        const plan = yield* t.query(
          sql`EXPLAIN SELECT feed_id FROM feed_profiles
              WHERE status IN ('pending','stale','failed') ORDER BY updated_at LIMIT 10`,
        );

        const text = plan.map((row) => Object.values(row)[0]).join("\n");
        expect(text).toMatch(/Index/);
        expect(text).not.toMatch(/Seq Scan/);
      }),
    );
  });
});
