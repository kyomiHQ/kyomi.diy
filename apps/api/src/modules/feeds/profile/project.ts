import { Effect } from "effect";
import { eq } from "drizzle-orm";
import { feedProfiles } from "@kyomi/db";
import { FeedSearch } from "@adapters/search/service";
import { Db } from "@adapters/db/service";

/**
 * Copy a feed's profile into its Meilisearch document. Only `ready` profiles are projected, and
 * only the profile fields are sent (a partial update), so the feed's own fields are untouched.
 * Resolves to `true` when an update was sent.
 */
export const projectFeedProfileToSearch = Effect.fn("feeds.profile.project")(function* (
  feedId: string,
) {
  const search = yield* FeedSearch;
  if (!search.isConfigured()) {
    return false;
  }
  const db = yield* Db;
  const rows = yield* db.use("feeds.profile.project.read", (client) =>
    client
      .select({
        summary: feedProfiles.summary,
        publisherName: feedProfiles.publisherName,
        topics: feedProfiles.topics,
        status: feedProfiles.status,
      })
      .from(feedProfiles)
      .where(eq(feedProfiles.feedId, feedId))
      .limit(1),
  );
  const profile = rows[0];
  if (!profile || profile.status !== "ready") {
    return false;
  }
  yield* search.updateProfile([
    {
      id: feedId,
      profileSummary: profile.summary,
      publisherName: profile.publisherName,
      topics: profile.topics,
    },
  ]);
  return true;
});
