import { describe, expect, test } from "bun:test";
import { buildFeedProfile, MAX_TOPICS, SUMMARY_MAX_CHARS } from "@modules/feeds/profile/build";

const base = {
  title: "Example",
  description: "Weekly reporting on software.",
  siteUrl: "https://www.example.com/blog",
  link: null,
  categoryLabels: ["Software Engineering"],
};

describe("buildFeedProfile", () => {
  test("derives summary, publisher and topics from feed metadata", () => {
    const profile = buildFeedProfile(base);

    expect(profile).toMatchObject({
      summary: "Weekly reporting on software.",
      publisherName: "example.com",
      topics: ["Software Engineering"],
      status: "ready",
      source: "feed_metadata",
    });
    expect(profile.contentHash).toHaveLength(64);
  });

  test("an empty description is ready with a null summary", () => {
    for (const description of [null, "", "   \n  "]) {
      const profile = buildFeedProfile({ ...base, description });
      expect(profile.summary).toBeNull();
      expect(profile.status).toBe("ready");
    }
  });

  test("strips markup and collapses whitespace", () => {
    const profile = buildFeedProfile({ ...base, description: "<p>Hello\n\n  <b>world</b></p>" });
    expect(profile.summary).toBe("Hello world");
  });

  test("a long description is cut at a word boundary with an ellipsis", () => {
    const long = "word ".repeat(200);
    const { summary } = buildFeedProfile({ ...base, description: long });

    expect(summary).not.toBeNull();
    expect(summary!.length).toBeLessThanOrEqual(SUMMARY_MAX_CHARS + 1);
    expect(summary!.endsWith("word…")).toBe(true);
  });

  test("publisher falls back to link, and a bad or missing URL is null", () => {
    expect(
      buildFeedProfile({ ...base, siteUrl: null, link: "https://news.example.org/" }).publisherName,
    ).toBe("news.example.org");
    expect(buildFeedProfile({ ...base, siteUrl: "not a url" }).publisherName).toBeNull();
    expect(buildFeedProfile({ ...base, siteUrl: null, link: null }).publisherName).toBeNull();
  });

  test("topics drop Miscellaneous, de-duplicate and cap at the maximum", () => {
    const labels = [
      "Miscellaneous",
      "Technology",
      "Technology",
      "AI & ML",
      "Sports",
      "Finance & Markets",
      "Design & UX",
      "Education & Work",
    ];
    const { topics } = buildFeedProfile({ ...base, categoryLabels: labels });

    expect(topics).toEqual(["Technology", "AI & ML", "Sports", "Finance & Markets", "Design & UX"]);
    expect(topics).toHaveLength(MAX_TOPICS);
  });

  test("the hash is stable for equal output and changes when output changes", () => {
    const a = buildFeedProfile(base);
    const same = buildFeedProfile({ ...base, title: "A different title" });
    const other = buildFeedProfile({ ...base, description: "Something else." });

    expect(same.contentHash).toBe(a.contentHash);
    expect(other.contentHash).not.toBe(a.contentHash);
  });
});
