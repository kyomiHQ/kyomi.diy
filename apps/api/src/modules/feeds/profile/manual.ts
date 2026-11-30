import { Effect } from "effect";
import { and, eq } from "drizzle-orm";
import { feedProfiles, isCanonicalCategoryLabel, MISCELLANEOUS_CATEGORY_LABEL } from "@kyomi/db";
import { Db } from "@adapters/db/service";
import { AppLogger } from "@adapters/logger/service";
import { JobQueue } from "@adapters/queue/service";
import { serializeError } from "@shared/errors/serialize";
import {
  emptyUpdate,
  invalidProfileImageUrl,
  invalidProfileTopics,
  profileOverrideNotFound,
} from "../errors";
import { requireFeedAdmin } from "../admin/guard";
import type { PublishingCadence } from "../types";
import { getFeedProfile } from "./queries";
import { projectFeedProfilesToSearch } from "./project";
import { refreshFeedProfile } from "./refresh";

export type ManualProfilePatch = {
  summary?: string | null;
  publisherName?: string | null;
  topics?: string[];
  publishingCadence?: PublishingCadence | null;
  profileImageUrl?: string | null;
};

const blankToNull = (value: string | null): string | null => {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
};

/**
 * Check and tidy an admin's patch: strings are trimmed (blank becomes null), topics must be
 * canonical category labels (and not Miscellaneous), duplicates collapse, and the image must be an
 * absolute https URL. Fields the patch does not name stay out of the result.
 */
const normalizePatch = Effect.fn("feeds.profile.manual.normalize")(function* (
  patch: ManualProfilePatch,
) {
  const fields: ManualProfilePatch = {};
  if (patch.summary !== undefined) {
    fields.summary = blankToNull(patch.summary);
  }
  if (patch.publisherName !== undefined) {
    fields.publisherName = blankToNull(patch.publisherName);
  }
  if (patch.publishingCadence !== undefined) {
    fields.publishingCadence = patch.publishingCadence;
  }
  if (patch.topics !== undefined) {
    const topics = [...new Set(patch.topics.map((topic) => topic.trim()))];
    const unknown = topics.filter(
      (topic) => topic === MISCELLANEOUS_CATEGORY_LABEL || !isCanonicalCategoryLabel(topic),
    );
    if (unknown.length > 0) {
      return yield* invalidProfileTopics(unknown);
    }
    fields.topics = topics;
  }
  if (patch.profileImageUrl !== undefined) {
    const url = blankToNull(patch.profileImageUrl);
    if (url !== null && !URL.canParse(url)) {
      return yield* invalidProfileImageUrl();
    }
    if (url !== null && new URL(url).protocol !== "https:") {
      return yield* invalidProfileImageUrl();
    }
    fields.profileImageUrl = url;
  }
  return fields;
});

/**
 * Set a feed's profile by hand. Admin only. The result is a `manual` row: automation never
 * overwrites it, and it is `ready` straight away.
 *
 * The automatic profile is built first (a no-op when the row is already manual), so a feed that
 * has never been profiled starts from its real summary and topics, and the patch changes only the
 * fields it names. The search document is updated after the write; a Meilisearch outage is logged
 * and does not undo the edit.
 */
export const setManualFeedProfile = Effect.fn("feeds.profile.manual.set")(function* (
  userId: string,
  headers: Headers | undefined,
  feedId: string,
  patch: ManualProfilePatch,
) {
  yield* requireFeedAdmin(userId, headers);
  const fields = yield* normalizePatch(patch);
  if (Object.keys(fields).length === 0) {
    return yield* emptyUpdate();
  }

  // Fails with FEED_NOT_FOUND when the feed is missing, and guarantees a row to update.
  yield* refreshFeedProfile(feedId);

  const db = yield* Db;
  const now = new Date();
  yield* db.use("feeds.profile.manual.set.update", (client) =>
    client
      .update(feedProfiles)
      .set({
        ...fields,
        source: "manual",
        status: "ready",
        contentHash: null,
        generatedAt: now,
        updatedAt: now,
      })
      .where(eq(feedProfiles.feedId, feedId)),
  );

  const log = yield* AppLogger;
  yield* projectFeedProfilesToSearch([feedId]).pipe(
    Effect.catch((error) =>
      log.warn("feeds.profile.manual.search_failed", { feedId, error: serializeError(error) }),
    ),
  );
  yield* log.info("feeds.profile.manual.set", { userId, feedId, fields: Object.keys(fields) });

  return yield* getFeedProfile(feedId);
});

/**
 * Hand a manual profile back to automation. Admin only. The row stops being `manual` and is
 * flagged `stale`, then a refresh job rebuilds it from the feed's metadata and labels. A feed
 * without a manual override is a 404, so the call cannot queue pointless work.
 */
export const releaseManualFeedProfile = Effect.fn("feeds.profile.manual.release")(function* (
  userId: string,
  headers: Headers | undefined,
  feedId: string,
) {
  yield* requireFeedAdmin(userId, headers);

  const db = yield* Db;
  const released = yield* db.use("feeds.profile.manual.release.update", (client) =>
    client
      .update(feedProfiles)
      .set({ source: "feed_metadata", status: "stale", contentHash: null, updatedAt: new Date() })
      .where(and(eq(feedProfiles.feedId, feedId), eq(feedProfiles.source, "manual")))
      .returning({ feedId: feedProfiles.feedId }),
  );
  if (released.length === 0) {
    return yield* profileOverrideNotFound();
  }

  const queue = yield* JobQueue;
  const log = yield* AppLogger;
  const jobId = yield* queue.publish({ type: "feed.profile.refresh", payload: { feedId } });
  yield* log.info("feeds.profile.manual.released", { userId, feedId, jobId });

  return { message: "Manual profile released; refresh queued" };
});
