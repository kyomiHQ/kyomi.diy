import { Effect } from "effect";
import { eq } from "drizzle-orm";
import { feeds } from "@kyomi/db";
import { Db } from "@adapters/db/service";
import { AppLogger } from "@adapters/logger/service";
import { JobQueue } from "@adapters/queue/service";
import { feedNotFound } from "../errors";
import { requireFeedAdmin } from "../admin/guard";

/**
 * Queue a rebuild of one feed's profile. Admin only: profiles are global, so an ordinary user
 * cannot ask for work on shared data. The feed must exist, which keeps a typo from filling the
 * stream with jobs that can only fail. The job carries just the feed id.
 */
export const requestFeedProfileRefresh = Effect.fn("feeds.profile.request_refresh")(function* (
  userId: string,
  headers: Headers | undefined,
  feedId: string,
) {
  yield* requireFeedAdmin(userId, headers);

  const db = yield* Db;
  const rows = yield* db.use("feeds.profile.request_refresh.exists", (client) =>
    client.select({ id: feeds.id }).from(feeds).where(eq(feeds.id, feedId)).limit(1),
  );
  if (rows.length === 0) {
    return yield* feedNotFound();
  }

  const queue = yield* JobQueue;
  const log = yield* AppLogger;
  const jobId = yield* queue.publish({ type: "feed.profile.refresh", payload: { feedId } });
  yield* log.info("queue.job.enqueued", { jobId, jobType: "feed.profile.refresh", feedId, userId });

  return { message: "Feed profile refresh queued" };
});
