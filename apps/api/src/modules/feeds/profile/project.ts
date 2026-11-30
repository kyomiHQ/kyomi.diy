import { Effect } from "effect";
import { and, eq, inArray } from "drizzle-orm";
import { feedProfiles } from "@kyomi/db";
import { FeedSearch } from "@adapters/search/service";
import { Db } from "@adapters/db/service";

/**
 * Copy feeds' profiles into their Meilisearch documents. Only `ready` profiles are projected, only
 * the profile fields are sent (a partial update), and feeds that are not indexed are skipped.
 * Resolves to the number of documents updated.
 */
export const projectFeedProfilesToSearch = Effect.fn("feeds.profile.project")(function* (
  feedIds: readonly string[],
) {
  const search = yield* FeedSearch;
  if (feedIds.length === 0 || !search.isConfigured()) {
    return 0;
  }
  const db = yield* Db;
  const rows = yield* db.use("feeds.profile.project.read", (client) =>
    client
      .select({
        feedId: feedProfiles.feedId,
        summary: feedProfiles.summary,
        publisherName: feedProfiles.publisherName,
        topics: feedProfiles.topics,
      })
      .from(feedProfiles)
      .where(and(inArray(feedProfiles.feedId, [...feedIds]), eq(feedProfiles.status, "ready"))),
  );
  return yield* search.updateProfile(
    rows.map((row) => ({
      id: row.feedId,
      profileSummary: row.summary,
      publisherName: row.publisherName,
      topics: row.topics,
    })),
  );
});

/** One feed's profile; `true` when its document was updated. */
export const projectFeedProfileToSearch = Effect.fn("feeds.profile.project.one")(function* (
  feedId: string,
) {
  return (yield* projectFeedProfilesToSearch([feedId])) > 0;
});
