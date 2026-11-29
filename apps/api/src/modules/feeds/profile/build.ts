import { createHash } from "node:crypto";
import { stripTags } from "@kyomi/ingest/lib/feed-text";
import type { FeedProfileDto } from "../types";

/** What the builder reads: a feed row plus the labels already assigned to it. */
export type FeedProfileInput = {
  title: string;
  description: string | null;
  siteUrl: string | null;
  link: string | null;
  categoryLabels: readonly string[];
};

/** What the builder produces: the writable columns of `feed_profiles`, plus a hash. */
export type BuiltFeedProfile = {
  summary: string | null;
  publisherName: string | null;
  topics: string[];
  status: FeedProfileDto["status"];
  source: FeedProfileDto["source"];
  contentHash: string;
};

/**
 * Descriptions that say nothing about the feed: a catalog default, a CMS default tagline, or a
 * single generic word. Found by backtesting the stored catalog (27k feeds alone carry the first).
 * Compared after `normalizeForCompare`, so case, spacing and a trailing full stop do not matter.
 */
const PLACEHOLDER_SUMMARIES = new Set([
  "follow recent articles from this feed",
  "just another wordpress site",
  "just another wordpress.com site",
  "my wordpress blog",
  "your super-powered wp engine site",
  "recently posted or modified blog posts",
  "posts and updates to the blog",
  "blog listing, showing all blog posts",
  "sorry, but the content you are looking for does not exist",
  "findlaw im template",
  "official website",
  "rss feed",
  "author",
  "blog",
  "news",
  "home",
  "null",
]);

function normalizeForCompare(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\s.!]+$/, "")
    .trim();
}

export const SUMMARY_MAX_CHARS = 280;
export const MAX_TOPICS = 5;

function buildSummary(description: string | null, title: string): string | null {
  if (!description) {
    return null;
  }
  // Strip any markup, then collapse newlines and runs of spaces so the length cut is predictable.
  const text = stripTags(description).replace(/\s+/g, " ").trim();
  if (!text) {
    return null;
  }
  // A placeholder, or a description that only repeats the title, tells a reader nothing new.
  const key = normalizeForCompare(text);
  if (PLACEHOLDER_SUMMARIES.has(key) || key === normalizeForCompare(title)) {
    return null;
  }
  if (text.length <= SUMMARY_MAX_CHARS) {
    return text;
  }
  const cut = text.slice(0, SUMMARY_MAX_CHARS);
  const lastSpace = cut.lastIndexOf(" ");
  // Back up to a word boundary, unless the text has no usable space near the end.
  const atWord = lastSpace > SUMMARY_MAX_CHARS / 2 ? cut.slice(0, lastSpace) : cut;
  return `${atWord.replace(/[\s.,;:!?-]+$/, "")}\u2026`;
}

function buildPublisherName(url: string | null): string | null {
  if (!url) {
    return null;
  }
  try {
    const { hostname } = new URL(url);
    // A bare IP address or a single-label name ("blog", "localhost") is an internal address, not a
    // publisher a reader would recognise.
    if (hostname.startsWith("[") || /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      return null;
    }
    const name = hostname.replace(/^(www\.)+/, "");
    return name.includes(".") ? name : null;
  } catch {
    return null;
  }
}

function buildTopics(labels: readonly string[]): string[] {
  const topics: string[] = [];
  for (const label of labels) {
    if (label === "Miscellaneous" || topics.includes(label)) {
      continue;
    }
    topics.push(label);
    if (topics.length === MAX_TOPICS) {
      break;
    }
  }
  return topics;
}

export function buildFeedProfile(input: FeedProfileInput): BuiltFeedProfile {
  const summary = buildSummary(input.description, input.title);
  const publisherName = buildPublisherName(input.siteUrl ?? input.link);
  const topics = buildTopics(input.categoryLabels);

  // Hash the output, not the raw input: a changed description that yields the same summary
  // needs no rewrite. JSON keeps the encoding unambiguous (["a b"] differs from ["a", "b"]).
  const contentHash = createHash("sha256")
    .update(JSON.stringify({ summary, publisherName, topics }))
    .digest("hex");

  return {
    summary,
    publisherName,
    topics,
    status: "ready",
    source: "feed_metadata",
    contentHash,
  };
}
