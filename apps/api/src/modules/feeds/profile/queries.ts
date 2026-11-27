import { Effect } from "effect";
import { eq } from "drizzle-orm";
import { feedProfiles, feeds } from "@kyomi/db";
import { Db } from "@adapters/db/service";
import { decodeNullableText, decodeText } from "@shared/text/entities";
import { feedNotFound } from "../errors";
import type { FeedProfileDto } from "../types";

export const getFeedProfile = Effect.fn("feeds.profile.get")(function* (feedId: string) {
  const db = yield* Db;

  const rows = yield* db.use("feeds.profile.get", (client) =>
    client
      .select({
        feedId: feeds.id,
        title: feeds.title,
        siteUrl: feeds.siteUrl,
        language: feeds.language,
        faviconUrl: feeds.faviconUrl,
        status: feedProfiles.status,
        source: feedProfiles.source,
        summary: feedProfiles.summary,
        publisherName: feedProfiles.publisherName,
        topics: feedProfiles.topics,
        publishingCadence: feedProfiles.publishingCadence,
        profileImageUrl: feedProfiles.profileImageUrl,
        generatedAt: feedProfiles.generatedAt,
        updatedAt: feedProfiles.updatedAt,
      })
      .from(feeds)
      .leftJoin(feedProfiles, eq(feedProfiles.feedId, feeds.id))
      .where(eq(feeds.id, feedId))
      .limit(1),
  );

  const row = rows[0];
  if (!row) {
    return yield* feedNotFound();
  }

  const profile: FeedProfileDto = {
    feedId: row.feedId,
    status: (row.status ?? "pending") as FeedProfileDto["status"],
    source: (row.source ?? "feed_metadata") as FeedProfileDto["source"],
    title: decodeText(row.title),
    siteUrl: row.siteUrl,
    language: row.language,
    faviconUrl: row.faviconUrl,
    summary: decodeNullableText(row.summary),
    publisherName: decodeNullableText(row.publisherName),
    topics: row.topics ?? [],
    publishingCadence: (row.publishingCadence ?? null) as FeedProfileDto["publishingCadence"],
    profileImageUrl: row.profileImageUrl,
    generatedAt: row.generatedAt ? row.generatedAt.toISOString() : null,
    updatedAt: (row.updatedAt ?? new Date(0)).toISOString(),
  };
  return profile;
});
