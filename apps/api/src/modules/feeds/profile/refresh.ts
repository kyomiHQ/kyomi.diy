import { Effect } from "effect";
import { eq, sql } from "drizzle-orm";
import { categories, feedCategoryAssignments, feedProfiles, feeds } from "@kyomi/db";
import { Db } from "@adapters/db/service";
import { activeEmbeddingModelId } from "@config/embeddings";
import { AppConfig } from "@config/env/service";
import { decodeNullableText } from "@shared/text/entities";
import { feedNotFound } from "../errors";
import { buildFeedProfile } from "./build";
import { selectProfileLabels } from "./labels";

/**
 * Build a feed's profile from its stored metadata and category labels, then write it.
 *
 * One `INSERT ... ON CONFLICT DO UPDATE ... WHERE` statement does the work, so two workers racing
 * on the same feed cannot both write. The update is skipped when:
 *   - the row is a manual override (`source = 'manual'`), which automation must never overwrite, or
 *   - the row is already `ready` with the same content hash, so nothing would change.
 * Resolves to `true` when a row was written and `false` when the write was skipped.
 */
export const refreshFeedProfile = Effect.fn("feeds.profile.refresh")(function* (feedId: string) {
  const db = yield* Db;
  const config = yield* AppConfig;

  const feedRows = yield* db.use("feeds.profile.refresh.feed", (client) =>
    client
      .select({
        title: feeds.title,
        description: feeds.description,
        siteUrl: feeds.siteUrl,
        link: feeds.link,
      })
      .from(feeds)
      .where(eq(feeds.id, feedId))
      .limit(1),
  );
  const feed = feedRows[0];
  if (!feed) {
    return yield* feedNotFound();
  }

  // Served by feed_category_assignments_feed_provenance_idx (feed_id, provenance). Every row is
  // read and `selectProfileLabels` picks the tier, because which rows count depends on the
  // configured read mode and the active model id, not on anything the query can filter alone.
  const labelRows = yield* db.use("feeds.profile.refresh.labels", (client) =>
    client
      .select({
        label: categories.label,
        provenance: feedCategoryAssignments.provenance,
        classifierMethod: feedCategoryAssignments.classifierMethod,
        modelId: feedCategoryAssignments.modelId,
        confidence: feedCategoryAssignments.confidence,
      })
      .from(feedCategoryAssignments)
      .innerJoin(categories, eq(categories.id, feedCategoryAssignments.categoryId))
      .where(eq(feedCategoryAssignments.feedId, feedId)),
  );

  const built = buildFeedProfile({
    title: feed.title,
    description: decodeNullableText(feed.description),
    siteUrl: feed.siteUrl,
    link: feed.link,
    categoryLabels: selectProfileLabels(
      labelRows,
      config.CATEGORY_CLASSIFIER_READ_MODE,
      activeEmbeddingModelId(),
    ),
  });

  const now = new Date();
  const fields = {
    summary: built.summary,
    publisherName: built.publisherName,
    topics: built.topics,
    status: built.status,
    source: built.source,
    contentHash: built.contentHash,
    generatedAt: now,
    updatedAt: now,
  };

  const written = yield* db.use("feeds.profile.refresh.upsert", (client) =>
    client
      .insert(feedProfiles)
      .values({ feedId, ...fields })
      .onConflictDoUpdate({
        target: feedProfiles.feedId,
        set: fields,
        setWhere: sql`${feedProfiles.source} <> 'manual'
          AND (${feedProfiles.contentHash} IS DISTINCT FROM ${built.contentHash}
               OR ${feedProfiles.status} <> 'ready')`,
      })
      .returning({ feedId: feedProfiles.feedId }),
  );

  return written.length > 0;
});
