import { describe, expect, test } from "bun:test";
import { Effect, Layer } from "effect";
import { refreshFeedProfile } from "@modules/feeds/profile/refresh";
import { activeEmbeddingModelId } from "@config/embeddings";
import { fakeDb, testConfig } from "@api-tests/support/layers";

/**
 * A db for refreshFeedProfile: the feed lookup, the label lookup, then the upsert.
 * `upserted` is what the upsert's RETURNING gives back; `values` records what was written.
 */
type LabelRow = {
  label: string;
  provenance: string;
  classifierMethod: string | null;
  modelId: string | null;
  confidence: number | null;
};
const keyword = (label: string): LabelRow => ({
  label,
  provenance: "classifier",
  classifierMethod: "keyword",
  modelId: "keyword-v1",
  confidence: 0.5,
});

function refreshDb(feedRows: unknown[], labels: LabelRow[], upserted: unknown[]) {
  const written: Record<string, unknown>[] = [];
  let selects = 0;
  const db = fakeDb({
    select: () => {
      const call = selects++;
      return call === 0
        ? { from: () => ({ where: () => ({ limit: () => Promise.resolve(feedRows) }) }) }
        : {
            from: () => ({
              innerJoin: () => ({
                where: () => Promise.resolve(labels),
              }),
            }),
          };
    },
    insert: () => ({
      values: (values: Record<string, unknown>) => {
        written.push(values);
        return {
          onConflictDoUpdate: () => ({ returning: () => Promise.resolve(upserted) }),
        };
      },
    }),
  });
  return { db, written };
}

const feed = {
  title: "Example",
  description: "Weekly reporting on software.",
  siteUrl: "https://www.example.com",
  link: null,
};

describe("refreshFeedProfile", () => {
  test("builds the profile from the feed and its labels and writes it", async () => {
    const { db, written } = refreshDb(
      [feed],
      [keyword("Software Engineering"), keyword("Miscellaneous")],
      [{ feedId: "f1" }],
    );

    const changed = await Effect.runPromise(
      refreshFeedProfile("f1").pipe(Effect.provide(Layer.mergeAll(db, testConfig()))),
    );

    expect(changed).toBe(true);
    expect(written[0]).toMatchObject({
      feedId: "f1",
      summary: "Weekly reporting on software.",
      publisherName: "example.com",
      topics: ["Software Engineering"],
      status: "ready",
      source: "feed_metadata",
    });
  });

  test("topics come from the active model's rows, never from a retired one", async () => {
    const retired: LabelRow = {
      label: "Sports",
      provenance: "classifier",
      classifierMethod: "embedding",
      modelId: "@cf/baai/bge-m3",
      confidence: 0.9,
    };
    const active: LabelRow = { ...retired, label: "Technology", modelId: activeEmbeddingModelId() };
    const { db, written } = refreshDb(
      [feed],
      [retired, active, keyword("Finance & Markets")],
      [{ feedId: "f1" }],
    );

    await Effect.runPromise(
      refreshFeedProfile("f1").pipe(Effect.provide(Layer.mergeAll(db, testConfig()))),
    );

    expect(written[0]).toMatchObject({ topics: ["Technology"] });
  });

  test("resolves to false when the upsert is skipped (unchanged or manual)", async () => {
    const { db } = refreshDb([feed], [], []);

    const changed = await Effect.runPromise(
      refreshFeedProfile("f1").pipe(Effect.provide(Layer.mergeAll(db, testConfig()))),
    );

    expect(changed).toBe(false);
  });

  test("an unknown feed fails with FEED_NOT_FOUND and writes nothing", async () => {
    const { db, written } = refreshDb([], [], []);

    const error = await Effect.runPromise(
      Effect.flip(
        refreshFeedProfile("missing").pipe(Effect.provide(Layer.mergeAll(db, testConfig()))),
      ),
    );

    expect(error).toMatchObject({ _tag: "NotFound", code: "FEED_NOT_FOUND" });
    expect(written).toHaveLength(0);
  });
});
