import { MISCELLANEOUS_CATEGORY_LABEL } from "@kyomi/db";

export type CategoryReadMode = "keyword" | "embedding";

/** One `feed_category_assignments` row, joined to its category label. */
export type FeedLabelRow = {
  label: string;
  provenance: string;
  classifierMethod: string | null;
  modelId: string | null;
  confidence: number | null;
};

/**
 * Pick the labels a feed's profile topics are built from, by the same rule the app reads them with
 * (`buildCategoryLabelsSql`): the best single source wins and sources are never blended.
 *
 *   1. publisher-declared rows (any provenance other than `classifier`)
 *   2. embedding rows stamped with the active model id (embedding read mode only)
 *   3. keyword rows, as the fallback
 *
 * Rows written by an earlier provider, head or selection rule are never cleaned up, so reading
 * them would mix retired labels with current ones; only the active model id counts. A tier that
 * holds nothing but Miscellaneous ("unsure") yields to the next, so a keyword label can still stand.
 * Within a tier, rows with no confidence (declared by the publisher) come first, then the most
 * confident.
 */
export function selectProfileLabels(
  rows: readonly FeedLabelRow[],
  readMode: CategoryReadMode,
  activeEmbeddingModelId: string | undefined,
): string[] {
  const classifier = rows.filter((row) => row.provenance === "classifier");
  const tiers: FeedLabelRow[][] = [
    rows.filter((row) => row.provenance !== "classifier"),
    readMode === "embedding" && activeEmbeddingModelId
      ? classifier.filter(
          (row) => row.classifierMethod === "embedding" && row.modelId === activeEmbeddingModelId,
        )
      : [],
    classifier.filter((row) => row.classifierMethod === "keyword"),
  ];

  for (const tier of tiers) {
    const labels = [...tier]
      .sort((a, b) => (b.confidence ?? Infinity) - (a.confidence ?? Infinity))
      .map((row) => row.label)
      .filter((label) => label !== MISCELLANEOUS_CATEGORY_LABEL);
    if (labels.length > 0) {
      return labels;
    }
  }
  return [];
}
