import { Effect } from "effect";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { feedCategoryAssignments, feedProfiles } from "@kyomi/db";
import { Db } from "@adapters/db/service";

/**
 * Flag profiles whose category labels were rewritten, so the next profile refresh rebuilds them.
 *
 * A profile's topics come from `feed_category_assignments`, so a category backfill makes every
 * profile it touched out of date. This marks those profiles `stale` in one statement: the feeds
 * that have classifier rows for `modelId` written at or after `since`. Only `ready` profiles
 * change: `pending`, `stale` and `failed` rows are already waiting for work, and `manual` rows are
 * never touched by automation. `stale` rows are picked up by the work-queue index and by
 * `profile:backfill`. Resolves to the number of profiles flagged.
 */
export const markFeedProfilesStale = Effect.fn("feeds.profile.markStale")(function* (
  modelId: string,
  since: Date,
) {
  const db = yield* Db;
  const flagged = yield* db.use("feeds.profile.markStale", (client) =>
    client
      .update(feedProfiles)
      .set({ status: "stale", updatedAt: new Date() })
      .where(
        and(
          eq(feedProfiles.status, "ready"),
          ne(feedProfiles.source, "manual"),
          inArray(
            feedProfiles.feedId,
            sql`(SELECT ${feedCategoryAssignments.feedId} FROM ${feedCategoryAssignments}
                 WHERE ${feedCategoryAssignments.modelId} = ${modelId}
                   AND ${feedCategoryAssignments.updatedAt} >= ${since})`,
          ),
        ),
      )
      .returning({ feedId: feedProfiles.feedId }),
  );
  return flagged.length;
});
