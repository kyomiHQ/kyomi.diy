import { describe, expect, test } from "bun:test";
import { selectProfileLabels, type FeedLabelRow } from "@modules/feeds/profile/labels";

const ACTIVE = "encoder/head-v9";

const declared = (label: string): FeedLabelRow => ({
  label,
  provenance: "feed",
  classifierMethod: null,
  modelId: null,
  confidence: null,
});
const embedding = (label: string, confidence: number, modelId = ACTIVE): FeedLabelRow => ({
  label,
  provenance: "classifier",
  classifierMethod: "embedding",
  modelId,
  confidence,
});
const keyword = (label: string, confidence = 0.5): FeedLabelRow => ({
  label,
  provenance: "classifier",
  classifierMethod: "keyword",
  modelId: "keyword-v1",
  confidence,
});

describe("selectProfileLabels", () => {
  test("publisher-declared labels beat every classifier", () => {
    const rows = [embedding("Technology", 0.9), keyword("Sports"), declared("Culture & Media")];
    expect(selectProfileLabels(rows, "embedding", ACTIVE)).toEqual(["Culture & Media"]);
  });

  test("embedding mode reads only the active model's rows", () => {
    const rows = [
      embedding("Sports", 0.95, "@cf/baai/bge-m3"),
      embedding("Technology", 0.6),
      embedding("Science & Research", 0.8),
    ];
    expect(selectProfileLabels(rows, "embedding", ACTIVE)).toEqual([
      "Science & Research",
      "Technology",
    ]);
  });

  test("tiers are never blended: keyword rows only back up an empty embedding tier", () => {
    const rows = [embedding("Technology", 0.6), keyword("Sports")];
    expect(selectProfileLabels(rows, "embedding", ACTIVE)).toEqual(["Technology"]);
    expect(selectProfileLabels([keyword("Sports")], "embedding", ACTIVE)).toEqual(["Sports"]);
  });

  test("with only retired embedding rows it falls back to keyword", () => {
    const rows = [embedding("Sports", 0.95, "@cf/baai/bge-m3"), keyword("Finance & Markets")];
    expect(selectProfileLabels(rows, "embedding", ACTIVE)).toEqual(["Finance & Markets"]);
  });

  test("keyword mode ignores embedding rows entirely", () => {
    const rows = [embedding("Technology", 0.9), keyword("Sports")];
    expect(selectProfileLabels(rows, "keyword", ACTIVE)).toEqual(["Sports"]);
  });

  test("a tier that is only Miscellaneous yields to the next tier", () => {
    const rows = [embedding("Miscellaneous", 0.9), keyword("Technology")];
    expect(selectProfileLabels(rows, "embedding", ACTIVE)).toEqual(["Technology"]);
  });

  test("most confident first within a tier, publisher-declared before scored rows", () => {
    const rows = [keyword("A", 0.2), keyword("B", 0.9), keyword("C", 0.5)];
    expect(selectProfileLabels(rows, "keyword", undefined)).toEqual(["B", "C", "A"]);
    expect(selectProfileLabels([declared("X"), declared("Y")], "keyword", undefined)).toEqual([
      "X",
      "Y",
    ]);
  });

  test("no rows, or no usable rows, gives no labels", () => {
    expect(selectProfileLabels([], "embedding", ACTIVE)).toEqual([]);
    expect(selectProfileLabels([keyword("Miscellaneous")], "embedding", ACTIVE)).toEqual([]);
    expect(selectProfileLabels([embedding("Technology", 0.9)], "embedding", undefined)).toEqual([]);
  });
});
