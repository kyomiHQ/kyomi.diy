import { describe, expect, test } from "bun:test";
import { Effect, Exit, Layer } from "effect";
import { sql } from "drizzle-orm";
import { Db } from "@adapters/db/service";
import { FeedSearch } from "@adapters/search/service";
import { runProfileBackfill } from "@modules/feeds/profile/backfill";
import { releaseManualFeedProfile, setManualFeedProfile } from "@modules/feeds/profile/manual";
import { getFeedProfile } from "@modules/feeds/profile/queries";
import { refreshFeedProfile } from "@modules/feeds/profile/refresh";
import { markFeedProfilesStale } from "@modules/feeds/profile/stale";
import { rowsFromExecute } from "@shared/db/rows";
import { fakeQueue, realDb, recordingLogger, testConfig } from "@api-tests/support/layers";

/**
 * Feed profile regression suite against a real Postgres. It checks what fakes cannot: the real
 * upsert SQL, the CHECK constraints, the partial index, and the whole lifecycle (automatic build,
 * manual override, release, category backfill, catalog backfill) end to end.
 *
 * Opt in with PROFILE_TEST_DATABASE_URL (a migrated database; the fixtures are TEMP tables on one
 * connection, so nothing persists and nothing in the real tables is read or written):
 *   PROFILE_TEST_DATABASE_URL=postgres://... bun test tests/api/integration/modules/feeds/profile/lifecycle.test.ts
 */
const url = process.env.PROFILE_TEST_DATABASE_URL;
const ADMIN = "admin-1";
const HEADERS = new Headers();

type Row = Record<string, unknown>;

function environment() {
  const published: unknown[][] = [];
  const layer = Layer.mergeAll(
    realDb({ DATABASE_URL: url ?? "", DATABASE_POOL_MAX: "1" }),
    testConfig({ FEED_ADMIN_USER_IDS: ADMIN }),
    fakeQueue({
      xadd: async (...args: unknown[]) => {
        published.push(args);
        return `1-${published.length}`;
      },
    }),
    Layer.succeed(
      FeedSearch,
      FeedSearch.of({
        isConfigured: () => false,
        upsert: () => Effect.void,
        updateProfile: () => Effect.succeed(0),
        remove: () => Effect.void,
        search: () => Effect.succeed([]),
      }),
    ),
    recordingLogger().layer,
  );
  return { layer, published };
}

/** Run `body` on a fresh connection whose TEMP tables mirror the real ones (checks and indexes kept). */
function withTables<A>(body: (helpers: Helpers) => Effect.Effect<A, unknown, any>) {
  const { layer, published } = environment();
  const program = Effect.gen(function* () {
    const db = yield* Db;
    const query = (sqlText: ReturnType<typeof sql>) =>
      db
        .use("profile.test", (client) => client.execute(sqlText))
        .pipe(Effect.map(rowsFromExecute<Row>));
    for (const table of ["feeds", "categories", "feed_category_assignments", "feed_profiles"]) {
      yield* query(sql.raw(`CREATE TEMP TABLE ${table} (LIKE public.${table} INCLUDING ALL)`));
    }
    // A failed statement run on the pool destroys the connection, and with it the TEMP tables:
    // the next query would then reach the real tables. Inside a transaction the failure rolls back
    // and the connection (and its fixtures) survives, so assertions after it still read the fixtures.
    const attempt = (statement: ReturnType<typeof sql>) =>
      Effect.exit(
        db.use("profile.test.attempt", (client) =>
          client.transaction((tx) => tx.execute(statement)),
        ),
      );
    const helpers: Helpers = {
      query,
      attempt,
      published,
      feed: (id, description = "Weekly reporting on software.") =>
        query(sql`INSERT INTO feeds(id,url,title,description,site_url)
                  VALUES (${id}, ${`https://${id}.example.com/rss`}, ${`Feed ${id}`}, ${description}, ${`https://${id}.example.com`})`),
      label: (feedId, labelText, extra = {}) => {
        const id = `${feedId}-${labelText}`;
        return query(sql`INSERT INTO categories(id,slug,label,provenance)
                         VALUES (${`cat-${labelText}`}, ${labelText.toLowerCase().replaceAll(" ", "-")}, ${labelText}, 'feed')
                         ON CONFLICT (id) DO NOTHING`).pipe(
          Effect.andThen(
            query(sql`INSERT INTO feed_category_assignments(id,feed_id,category_id,provenance,model_id,updated_at)
                      VALUES (${id}, ${feedId}, ${`cat-${labelText}`}, ${extra.provenance ?? "feed"}, ${extra.modelId ?? null}, ${extra.updatedAt ?? new Date()})`),
          ),
        );
      },
      profile: (feedId) =>
        query(sql`SELECT * FROM feed_profiles WHERE feed_id = ${feedId}`).pipe(
          Effect.map((rows) => rows[0]),
        ),
    };
    return yield* body(helpers);
  });
  return Effect.runPromise(program.pipe(Effect.provide(layer)) as Effect.Effect<A>);
}

type Helpers = {
  /** Run a statement that is expected to fail, without losing the connection's TEMP tables. */
  attempt: (
    statement: ReturnType<typeof sql>,
  ) => Effect.Effect<Exit.Exit<unknown, unknown>, never, Db>;
  query: (statement: ReturnType<typeof sql>) => Effect.Effect<Row[], unknown, Db>;
  published: unknown[][];
  feed: (id: string, description?: string | null) => Effect.Effect<Row[], unknown, Db>;
  label: (
    feedId: string,
    label: string,
    extra?: { provenance?: string; modelId?: string; updatedAt?: Date },
  ) => Effect.Effect<Row[], unknown, Db>;
  profile: (feedId: string) => Effect.Effect<Row | undefined, unknown, Db>;
};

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
