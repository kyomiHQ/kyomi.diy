import { Effect } from "effect";
import { and, asc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import { feedProfiles, feeds } from "@kyomi/db";
import { Db } from "@adapters/db/service";
import { positiveIntFlag, valueAfter } from "@shared/cli/args";
import { projectFeedProfilesToSearch } from "./project";
import { refreshFeedProfile } from "./refresh";

export type ProfileBackfillArgs = {
  /** Without `apply` the run only counts what it would profile. */
  apply: boolean;
  pageSize: number;
  concurrency: number;
  /** Stop after this many feeds; `null` walks the whole catalog. */
  limit: number | null;
  /** After writing profiles, copy them into Meilisearch (feeds already indexed only). */
  project: boolean;
  /** Skip profile writes; copy every existing `ready` profile into Meilisearch. */
  projectOnly: boolean;
};

export type ProfileBackfillStats = {
  apply: boolean;
  /** Feeds that had no profile, or one still waiting for work. */
  eligible: number;
  written: number;
  skipped: number;
  failed: number;
  /** Search documents updated; feeds that are not indexed are not counted. */
  projected: number;
};

export function parseProfileBackfillArgs(argv: readonly string[]): ProfileBackfillArgs {
  const limit = valueAfter(argv, "--limit");
  return {
    apply: argv.includes("--apply"),
    pageSize: positiveIntFlag(argv, "--page-size", 500),
    concurrency: positiveIntFlag(argv, "--concurrency", 8),
    limit: limit === null ? null : positiveIntFlag(argv, "--limit", 1),
    project: argv.includes("--project"),
    projectOnly: argv.includes("--project-only"),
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

/** The next page of `ready` profiles after `cursor`, in feed id order (the primary key). */
const nextReadyPage = Effect.fn("feeds.profile.backfill.readyPage")(function* (
  cursor: string | null,
  size: number,
) {
  const db = yield* Db;
  const rows = yield* db.use("feeds.profile.backfill.readyPage", (client) =>
    client
      .select({ id: feedProfiles.feedId })
      .from(feedProfiles)
      .where(
        and(
          eq(feedProfiles.status, "ready"),
          cursor === null ? undefined : gt(feedProfiles.feedId, cursor),
        ),
      )
      .orderBy(asc(feedProfiles.feedId))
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
    projected: 0,
  };
  let cursor: string | null = null;

  // A failed search update is counted nowhere and does not stop the run: search is best-effort,
  // and `--project-only` can be rerun to fill in whatever a Meilisearch outage missed.
  const project = (ids: readonly string[]) =>
    projectFeedProfilesToSearch(ids).pipe(Effect.catch(() => Effect.succeed(0)));

  while (args.limit === null || stats.eligible < args.limit) {
    const remaining: number = args.limit === null ? args.pageSize : args.limit - stats.eligible;
    const size = Math.min(args.pageSize, remaining);
    const ids: string[] = args.projectOnly
      ? yield* nextReadyPage(cursor, size)
      : yield* nextPage(cursor, size);
    if (ids.length === 0) {
      break;
    }
    stats.eligible += ids.length;
    cursor = ids[ids.length - 1] ?? cursor;
    if (!args.apply) {
      continue;
    }
    if (args.projectOnly) {
      stats.projected += yield* project(ids);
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
    if (args.project) {
      stats.projected += yield* project(ids);
    }
  }
  return stats;
});

export function summarizeProfileBackfill(stats: ProfileBackfillStats): string {
  if (!stats.apply) {
    return `DRY RUN: ${stats.eligible} feeds need a profile or projection. Pass --apply to write them.`;
  }
  const projected = `Updated ${stats.projected} search documents.`;
  return stats.written + stats.skipped + stats.failed === 0
    ? `APPLIED: ${stats.eligible} ready profiles checked. ${projected}`
    : `APPLIED: ${stats.eligible} feeds needed a profile; wrote ${stats.written}, skipped ${stats.skipped}, failed ${stats.failed}. ${projected}`;
}
