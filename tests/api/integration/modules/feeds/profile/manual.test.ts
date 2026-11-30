import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import {
  releaseManualFeedProfile,
  setManualFeedProfile,
  type ManualProfilePatch,
} from "@modules/feeds/profile/manual";
import { FeedSearch } from "@adapters/search/service";
import { fakeDb, fakeQueue, recordingLogger, testConfig } from "@api-tests/support/layers";

const ADMIN = "admin-1";

/**
 * `fakeDb()` with no methods throws on any query, so a test that passes with it has proved the
 * code under test failed before it touched the database.
 */
function untouchedDatabase() {
  const published: unknown[][] = [];
  const layer = Layer.mergeAll(
    fakeDb(),
    fakeQueue({
      xadd: async (...args: unknown[]) => {
        published.push(args);
        return "1-0";
      },
    }),
    Layer.succeed(
      FeedSearch,
      FeedSearch.of({
        isConfigured: () => false,
        upsert: () => Effect.void,
        updateProfile: () => Effect.succeed(0),
        remove: () => Effect.void,
        search: () => Effect.succeed([]),
      }),
    ),
    recordingLogger().layer,
    testConfig({ FEED_ADMIN_USER_IDS: ADMIN }),
  );
  return { layer, published };
}

const failureOf = <A, E>(effect: Effect.Effect<A, E>) => Effect.runPromise(Effect.flip(effect));
const setProfile = (userId: string, patch: ManualProfilePatch) => {
  const { layer, published } = untouchedDatabase();
  return {
    published,
    failure: () =>
      failureOf(
        setManualFeedProfile(userId, new Headers(), "feed-1", patch).pipe(
          Effect.provide(layer),
        ) as Effect.Effect<unknown, { _tag: string; code?: string; message: string }>,
      ),
  };
};

describe("setManualFeedProfile rejects before it touches the database", () => {
  test("a user outside the admin allowlist is Forbidden", async () => {
    const error = await setProfile("someone-else", { summary: "x" }).failure();

    expect(error._tag).toBe("Forbidden");
  });

  test("an empty patch is EMPTY_UPDATE", async () => {
    const error = await setProfile(ADMIN, {}).failure();

    expect(error).toMatchObject({ _tag: "BadRequest", code: "EMPTY_UPDATE" });
  });

  test.each([
    ["an unknown label", ["Underwater Basket Weaving"]],
    ["Miscellaneous, which the builder never emits", ["Miscellaneous"]],
    ["a label in the wrong case", ["technology"]],
    ["one good and one bad label", ["Technology", "Nope"]],
  ])("topics: %s is INVALID_PROFILE_TOPIC", async (_name, topics) => {
    const error = await setProfile(ADMIN, { topics }).failure();

    expect(error).toMatchObject({ _tag: "BadRequest", code: "INVALID_PROFILE_TOPIC" });
  });

  test("the error names only the offending labels", async () => {
    const error = await setProfile(ADMIN, { topics: ["Technology", "Nope"] }).failure();

    expect(error.message).toContain("Nope");
    expect(error.message).not.toContain("Technology");
  });

  test.each([
    ["http", "http://example.com/logo.png"],
    ["a relative path", "/logo.png"],
    ["not a URL", "not a url"],
    ["a data URI", "data:image/png;base64,AAAA"],
    ["javascript", "javascript:alert(1)"],
  ])("profileImageUrl: %s is INVALID_PROFILE_IMAGE_URL", async (_name, profileImageUrl) => {
    const error = await setProfile(ADMIN, { profileImageUrl }).failure();

    expect(error).toMatchObject({ _tag: "BadRequest", code: "INVALID_PROFILE_IMAGE_URL" });
  });
});

describe("releaseManualFeedProfile", () => {
  /** The release UPDATE ... RETURNING answers with `released`; every XADD is recorded. */
  function release(released: unknown[], userId = ADMIN) {
    const published: unknown[][] = [];
    const layer = Layer.mergeAll(
      fakeDb({
        update: () => ({ set: () => ({ where: () => ({ returning: async () => released }) }) }),
      }),
      fakeQueue({
        xadd: async (...args: unknown[]) => {
          published.push(args);
          return "1-0";
        },
      }),
      recordingLogger().layer,
      testConfig({ FEED_ADMIN_USER_IDS: ADMIN }),
    );
    const run = releaseManualFeedProfile(userId, new Headers(), "feed-1").pipe(
      Effect.provide(layer),
    );
    return { published, run };
  }

  test("releasing a manual profile queues exactly one refresh job for that feed", async () => {
    const { published, run } = release([{ feedId: "feed-1" }]);

    expect(await Effect.runPromise(run)).toEqual({
      message: "Manual profile released; refresh queued",
    });
    expect(published).toHaveLength(1);
    expect(published[0]).toContain("jobs:feed-profile");
    expect(
      published[0]!.some((arg) => typeof arg === "string" && arg.includes('"feedId":"feed-1"')),
    ).toBe(true);
  });

  test("a feed with no manual override is PROFILE_OVERRIDE_NOT_FOUND and queues nothing", async () => {
    const { published, run } = release([]);

    const error = (await failureOf(run)) as { _tag: string; code?: string };

    expect(error).toMatchObject({ _tag: "NotFound", code: "PROFILE_OVERRIDE_NOT_FOUND" });
    expect(published).toEqual([]);
  });

  test("a user outside the allowlist is Forbidden and nothing is queued", async () => {
    const { published, run } = release([{ feedId: "feed-1" }], "someone-else");

    expect(((await failureOf(run)) as { _tag: string })._tag).toBe("Forbidden");
    expect(published).toEqual([]);
  });
});
