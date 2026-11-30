import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import {
  parseProfileBackfillArgs,
  runProfileBackfill,
  summarizeProfileBackfill,
  type ProfileBackfillArgs,
} from "@modules/feeds/profile/backfill";
import { FeedSearch } from "@adapters/search/service";
import { fakeDb, testConfig } from "@api-tests/support/layers";

const args = (overrides: Partial<ProfileBackfillArgs> = {}): ProfileBackfillArgs => ({
  apply: true,
  pageSize: 2,
  concurrency: 1,
  limit: null,
  project: false,
  projectOnly: false,
  ...overrides,
});

/**
 * A db whose page query hands out `pages` in order, whose feed lookup always finds a feed with a
 * description, and whose upsert reports a write unless the feed id is in `skipped`.
 */
function backfillDb(pages: string[][], options: { missing?: string[] } = {}) {
  let pageCalls = 0;
  const pageSizes: number[] = [];
  let upserts = 0;
  const db = fakeDb({
    select: () => ({
      from: () => ({
        // The page query: feeds LEFT JOIN feed_profiles ... ORDER BY id LIMIT n.
        leftJoin: () => ({
          where: () => ({
            orderBy: () => ({
              limit: (size: number) => {
                pageSizes.push(size);
                const page = pages[pageCalls++] ?? [];
                return Promise.resolve(page.slice(0, size).map((id) => ({ id })));
              },
            }),
          }),
        }),
        // refreshFeedProfile's feed lookup and label lookup.
        where: () => ({
          limit: () =>
            Promise.resolve(
              options.missing
                ? []
                : [
                    {
                      title: "Example",
                      description: "Weekly software news.",
                      siteUrl: null,
                      link: null,
                    },
                  ],
            ),
        }),
        innerJoin: () => ({ where: () => Promise.resolve([]) }),
      }),
    }),
    insert: () => ({
      values: () => ({
        onConflictDoUpdate: () => ({
          returning: () => {
            upserts += 1;
            return Promise.resolve(upserts % 2 === 1 ? [{ feedId: "x" }] : []);
          },
        }),
      }),
    }),
  });
  const run = (a: ProfileBackfillArgs) =>
    runProfileBackfill(a).pipe(Effect.provide(Layer.mergeAll(db, testConfig())), Effect.runPromise);
  return { run, pageSizes };
}

describe("parseProfileBackfillArgs", () => {
  test("defaults to a dry run over the whole catalog", () => {
    expect(parseProfileBackfillArgs(["bun", "script"])).toEqual({
      apply: false,
      pageSize: 500,
      concurrency: 8,
      limit: null,
      project: false,
      projectOnly: false,
    });
  });

  test("reads the flags", () => {
    expect(
      parseProfileBackfillArgs([
        "--apply",
        "--limit",
        "10",
        "--page-size",
        "5",
        "--concurrency",
        "2",
      ]),
    ).toEqual({
      apply: true,
      pageSize: 5,
      concurrency: 2,
      limit: 10,
      project: false,
      projectOnly: false,
    });
  });

  test("rejects a non-positive value", () => {
    expect(() => parseProfileBackfillArgs(["--limit", "0"])).toThrow("Invalid --limit");
  });
});

describe("runProfileBackfill", () => {
  test("a dry run counts the eligible feeds and writes nothing", async () => {
    const { run } = backfillDb([["a", "b"], ["c"]]);

    const stats = await run(args({ apply: false }));

    expect(stats).toEqual({
      apply: false,
      eligible: 3,
      written: 0,
      skipped: 0,
      failed: 0,
      projected: 0,
    });
    expect(summarizeProfileBackfill(stats)).toContain("DRY RUN: 3 feeds");
  });

  test("walks every page and counts written and skipped feeds", async () => {
    const { run } = backfillDb([["a", "b"], ["c"]]);

    const stats = await run(args());

    // The fake reports a write for the 1st and 3rd upsert, a skip for the 2nd.
    expect(stats).toEqual({
      apply: true,
      eligible: 3,
      written: 2,
      skipped: 1,
      failed: 0,
      projected: 0,
    });
  });

  test("a feed that disappears mid-run counts as failed and does not stop the run", async () => {
    const { run } = backfillDb([["a", "b"], ["c"]], { missing: ["a"] });

    const stats = await run(args());

    expect(stats).toEqual({
      apply: true,
      eligible: 3,
      written: 0,
      skipped: 0,
      failed: 3,
      projected: 0,
    });
  });

  test("--limit stops after that many feeds and never asks for a bigger page than is left", async () => {
    const { run, pageSizes } = backfillDb([
      ["a", "b"],
      ["c", "d"],
    ]);

    const stats = await run(args({ limit: 3 }));

    expect(stats.eligible).toBe(3);
    expect(pageSizes).toEqual([2, 1]);
  });

  test("stops on an empty page", async () => {
    const { run, pageSizes } = backfillDb([]);

    const stats = await run(args());

    expect(stats.eligible).toBe(0);
    expect(pageSizes).toEqual([2]);
  });
});

describe("runProfileBackfill with search projection", () => {
  /** Ready profiles `ids` page by page; the index holds `indexed`; `batches` records each projection. */
  function projectionRun(pages: string[][], indexed: string[]) {
    const batches: string[][] = [];
    const search = Layer.succeed(
      FeedSearch,
      FeedSearch.of({
        isConfigured: () => true,
        upsert: () => Effect.void,
        updateProfile: (fields) =>
          Effect.sync(() => {
            batches.push(fields.map((field) => field.id));
            return fields.filter((field) => indexed.includes(field.id)).length;
          }),
        remove: () => Effect.void,
        search: () => Effect.succeed([]),
      }),
    );
    let pageCalls = 0;
    const pageRows = (size: number) =>
      (pages[pageCalls++] ?? []).slice(0, size).map((id) => ({ id }));
    let lastPage: string[] = [];
    const db = fakeDb({
      select: () => ({
        from: () => ({
          where: () => {
            // The ready-page query is `.where().orderBy().limit()`; the projection read is
            // awaited straight after `.where()` and gets the profile fields of the last page.
            const rows = lastPage.map((feedId) => ({
              feedId,
              summary: "s",
              publisherName: null,
              topics: [],
            }));
            return Object.assign(Promise.resolve(rows), {
              orderBy: () => ({
                limit: (size: number) => {
                  const page = pageRows(size);
                  lastPage = page.map((row) => row.id);
                  return Promise.resolve(page);
                },
              }),
            });
          },
        }),
      }),
    });
    const run = (a: ProfileBackfillArgs) =>
      runProfileBackfill(a).pipe(
        Effect.provide(Layer.mergeAll(db, search, testConfig())),
        Effect.runPromise,
      );
    return { run, batches };
  }

  test("--project-only projects every ready profile page by page and counts indexed feeds", async () => {
    const { run, batches } = projectionRun([["a", "b"], ["c"]], ["a", "c"]);

    const stats = await run(args({ projectOnly: true }));

    expect(batches).toEqual([["a", "b"], ["c"]]);
    expect(stats).toMatchObject({ eligible: 3, projected: 2, written: 0, failed: 0 });
    expect(summarizeProfileBackfill(stats)).toBe(
      "APPLIED: 3 ready profiles checked. Updated 2 search documents.",
    );
  });

  test("--project-only without --apply projects nothing", async () => {
    const { run, batches } = projectionRun([["a", "b"]], ["a", "b"]);

    const stats = await run(args({ apply: false, projectOnly: true }));

    expect(batches).toEqual([]);
    expect(stats.eligible).toBe(2);
  });
});
