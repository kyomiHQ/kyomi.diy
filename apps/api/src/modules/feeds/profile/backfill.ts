import { Effect } from "effect";
import { and, asc, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { feedProfiles, feeds } from "@kyomi/db";
import { Db } from "@adapters/db/service";
import { positiveIntFlag, valueAfter } from "@shared/cli/args";
import { refreshFeedProfile } from "./refresh";

export type ProfileBackfillArgs = {
  /** Without `apply` the run only counts what it would profile. */
  apply: boolean;
  pageSize: number;
  concurrency: number;
  /** Stop after this many feeds; `null` walks the whole catalog. */
  limit: number | null;
};

export type ProfileBackfillStats = {
  apply: boolean;
  /** Feeds that had no profile, or one still waiting for work. */
  eligible: number;
  written: number;
  skipped: number;
  failed: number;
};

export function parseProfileBackfillArgs(argv: readonly string[]): ProfileBackfillArgs {
  const limit = valueAfter(argv, "--limit");
  return {
    apply: argv.includes("--apply"),
    pageSize: positiveIntFlag(argv, "--page-size", 500),
    concurrency: positiveIntFlag(argv, "--concurrency", 8),
    limit: limit === null ? null : positiveIntFlag(argv, "--limit", 1),
  };
}

/**
 * The next page of feeds that still need a profile, after `cursor` in id order. A feed qualifies
 * when it has no profile row or its row is waiting for work (pending / stale / failed, the same
 * predicate as the `feed_profiles_work_queue_idx` partial index). `ready` and `manual` rows are
 * never selected, so a rerun resumes where the last one stopped and cannot touch finished work.
 */
const nextPage = Effect.fn("feeds.profile.backfill.page")(function* (
  cursor: string | null,
  size: number,
) {
  const db = yield* Db;
  const rows = yield* db.use("feeds.profile.backfill.page", (client) =>
    client
      .select({ id: feeds.id })
      .from(feeds)
      .leftJoin(feedProfiles, sql`${feedProfiles.feedId} = ${feeds.id}`)
      .where(
        and(
          or(
            isNull(feedProfiles.feedId),
            inArray(feedProfiles.status, ["pending", "stale", "failed"]),
          ),
          cursor === null ? undefined : gt(feeds.id, cursor),
        ),
      )
      .orderBy(asc(feeds.id))
      .limit(size),
  );
  return rows.map((row) => row.id);
});

/**
 * Build a profile for every feed that lacks one. Runs in-process rather than through the job
 * stream: this is a one-shot catalog pass, and the stream's `MAXLEN` trimming would drop jobs
 * published faster than the worker drains them. `refreshFeedProfile` is the same idempotent write
 * the `feed.profile.refresh` job uses, so interrupting and rerunning is safe.
 */
export const runProfileBackfill = Effect.fn("feeds.profile.backfill")(function* (
  args: ProfileBackfillArgs,
) {
  const stats: ProfileBackfillStats = {
    apply: args.apply,
    eligible: 0,
    written: 0,
    skipped: 0,
    failed: 0,
  };
  let cursor: string | null = null;

  while (args.limit === null || stats.eligible < args.limit) {
    const remaining: number = args.limit === null ? args.pageSize : args.limit - stats.eligible;
    const ids: string[] = yield* nextPage(cursor, Math.min(args.pageSize, remaining));
    if (ids.length === 0) {
      break;
    }
    stats.eligible += ids.length;
    cursor = ids[ids.length - 1] ?? cursor;
    if (!args.apply) {
      continue;
    }
    const results = yield* Effect.forEach(
      ids,
      (feedId) =>
        refreshFeedProfile(feedId).pipe(
          Effect.map((changed): "written" | "skipped" => (changed ? "written" : "skipped")),
          Effect.catch(() => Effect.succeed<"failed">("failed")),
        ),
      { concurrency: args.concurrency },
    );
    for (const result of results) {
      stats[result] += 1;
    }
  }
  return stats;
});

export function summarizeProfileBackfill(stats: ProfileBackfillStats): string {
  return stats.apply
    ? `APPLIED: ${stats.eligible} feeds needed a profile; wrote ${stats.written}, skipped ${stats.skipped}, failed ${stats.failed}.`
    : `DRY RUN: ${stats.eligible} feeds need a profile. Pass --apply to write them.`;
}
