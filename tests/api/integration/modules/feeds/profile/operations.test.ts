import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { requestFeedProfileRefresh } from "@modules/feeds/profile/operations";
import { fakeDb, fakeQueue, recordingLogger, testConfig } from "@api-tests/support/layers";

const ADMIN = "admin-1";

/** `select().from().where().limit()` resolves to `rows`; every XADD is recorded. */
function environment(
  rows: unknown[],
  config: Record<string, string> = { FEED_ADMIN_USER_IDS: ADMIN },
) {
  const published: unknown[][] = [];
  const logs = recordingLogger();
  const layer = Layer.mergeAll(
    fakeDb({
      select: () => ({ from: () => ({ where: () => ({ limit: async () => rows }) }) }),
    }),
    fakeQueue({
      xadd: async (...args: unknown[]) => {
        published.push(args);
        return `1-${published.length}`;
      },
    }),
    logs.layer,
    testConfig(config),
  );
  return { layer, published, logs };
}

const failureOf = <A, E>(effect: Effect.Effect<A, E>) => Effect.runPromise(Effect.flip(effect));

describe("requestFeedProfileRefresh", () => {
  test("an admin queues one job on the feed profile stream, carrying only the feed id", async () => {
    const { layer, published, logs } = environment([{ id: "feed-1" }]);

    const result = await Effect.runPromise(
      requestFeedProfileRefresh(ADMIN, new Headers(), "feed-1").pipe(Effect.provide(layer)),
    );

    expect(result).toEqual({ message: "Feed profile refresh queued" });
    expect(published).toHaveLength(1);
    expect(published[0]).toContain("jobs:feed-profile");
    expect(published[0]).toContain("feed.profile.refresh");
    expect(
      published[0]!.some((arg) => typeof arg === "string" && arg.includes('"feedId":"feed-1"')),
    ).toBe(true);
    expect(logs.entries).toContainEqual({
      level: "info",
      event: "queue.job.enqueued",
      context: expect.objectContaining({ jobType: "feed.profile.refresh", feedId: "feed-1" }),
    });
  });

  test("a user outside the allowlist is Forbidden and nothing is published", async () => {
    const { layer, published } = environment([{ id: "feed-1" }]);

    const error = await failureOf(
      requestFeedProfileRefresh("someone-else", new Headers(), "feed-1").pipe(
        Effect.provide(layer),
      ),
    );

    expect(error).toMatchObject({ _tag: "Forbidden", code: "FEED_ADMIN_FORBIDDEN" });
    expect(published).toHaveLength(0);
  });

  test("with no admin configured the endpoint is closed", async () => {
    const { layer, published } = environment([{ id: "feed-1" }], {});

    const error = await failureOf(
      requestFeedProfileRefresh(ADMIN, new Headers(), "feed-1").pipe(Effect.provide(layer)),
    );

    expect(error).toMatchObject({ _tag: "Forbidden", code: "FEED_ADMIN_DISABLED" });
    expect(published).toHaveLength(0);
  });

  test("an unknown feed is FEED_NOT_FOUND and nothing is published", async () => {
    const { layer, published } = environment([]);

    const error = await failureOf(
      requestFeedProfileRefresh(ADMIN, new Headers(), "missing").pipe(Effect.provide(layer)),
    );

    expect(error).toMatchObject({ _tag: "NotFound", code: "FEED_NOT_FOUND" });
    expect(published).toHaveLength(0);
  });
});
