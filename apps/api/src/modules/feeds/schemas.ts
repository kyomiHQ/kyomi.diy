import { t } from "elysia";

export const feedSubscribeResult = t.Object({
  feedId: t.String(),
  subscriptionId: t.String(),
  url: t.String(),
  title: t.String(),
  link: t.Union([t.String(), t.Null()]),
  faviconUrl: t.Union([t.String(), t.Null()]),
  faviconSource: t.Union([t.String(), t.Null()]),
  newFeed: t.Boolean(),
  newSubscription: t.Boolean(),
});

export const feedDetailResponse = t.Object({
  id: t.String(),
  url: t.String(),
  title: t.String(),
  customTitle: t.Union([t.String(), t.Null()]),
  description: t.Union([t.String(), t.Null()]),
  link: t.Union([t.String(), t.Null()]),
  faviconUrl: t.Union([t.String(), t.Null()]),
  faviconSource: t.Union([t.String(), t.Null()]),
  faviconFetchedAt: t.Union([t.String(), t.Null()]),
  createdAt: t.String(),
  updatedAt: t.String(),
  isSubscribed: t.Boolean(),
  subscriptionId: t.Union([t.String(), t.Null()]),
  subscribedAt: t.Union([t.String(), t.Null()]),
  isPinned: t.Boolean(),
  pinnedAt: t.Union([t.String(), t.Null()]),
  refreshStatus: t.String(),
  lastRefreshStartedAt: t.Union([t.String(), t.Null()]),
  lastRefreshCompletedAt: t.Union([t.String(), t.Null()]),
  lastRefreshFailedAt: t.Union([t.String(), t.Null()]),
  lastRefreshError: t.Union([t.String(), t.Null()]),
  etag: t.Union([t.String(), t.Null()]),
  lastModified: t.Union([t.String(), t.Null()]),
  nextRefreshAt: t.Union([t.String(), t.Null()]),
});

export const feedProfileResponse = t.Object({
  feedId: t.String(),
  status: t.Union([
    t.Literal("pending"),
    t.Literal("ready"),
    t.Literal("failed"),
    t.Literal("stale"),
  ]),
  source: t.Union([
    t.Literal("feed_metadata"),
    t.Literal("catalog"),
    t.Literal("enriched"),
    t.Literal("manual"),
  ]),

  title: t.String(),
  siteUrl: t.Union([t.String(), t.Null()]),
  language: t.Union([t.String(), t.Null()]),
  faviconUrl: t.Union([t.String(), t.Null()]),

  summary: t.Union([t.String(), t.Null()]),
  publisherName: t.Union([t.String(), t.Null()]),
  topics: t.Array(t.String()),
  publishingCadence: t.Union([
    t.Literal("daily"),
    t.Literal("weekly"),
    t.Literal("monthly"),
    t.Literal("irregular"),
    t.Null(),
  ]),
  profileImageUrl: t.Union([t.String(), t.Null()]),

  generatedAt: t.Union([t.String(), t.Null()]),
  updatedAt: t.String(),
});

/** An admin's manual profile edit. Every field is optional; `null` clears a field. */
export const adminUpdateFeedProfileBody = t.Object({
  summary: t.Optional(t.Union([t.String({ maxLength: 280 }), t.Null()])),
  publisherName: t.Optional(t.Union([t.String({ maxLength: 120 }), t.Null()])),
  topics: t.Optional(t.Array(t.String({ maxLength: 60 }), { maxItems: 5 })),
  publishingCadence: t.Optional(
    t.Union([
      t.Literal("daily"),
      t.Literal("weekly"),
      t.Literal("monthly"),
      t.Literal("irregular"),
      t.Null(),
    ]),
  ),
  profileImageUrl: t.Optional(t.Union([t.String({ maxLength: 2048 }), t.Null()])),
});

export const messageResponse = t.Object({
  message: t.String(),
});

export const adminGlobalFeedDetail = t.Object({
  id: t.String(),
  url: t.String(),
  title: t.String(),
  description: t.Union([t.String(), t.Null()]),
  link: t.Union([t.String(), t.Null()]),
  createdAt: t.String(),
  updatedAt: t.String(),
});

export const bulkUnsubscribeResponse = t.Object({
  message: t.String(),
  removedCount: t.Number(),
});

export const bulkMoveFeedsResponse = t.Object({
  updatedCount: t.Number(),
});

export const subscribeFeedsByUrlBody = t.Object({
  url: t.String({ minLength: 1 }),
});

export const unsubscribeBulkBody = t.Object({
  feedIds: t.Array(t.String({ format: "uuid" }), { minItems: 1 }),
});

export const moveFeedsBulkBody = t.Object({
  feedIds: t.Array(t.String({ format: "uuid" }), { minItems: 1 }),
  /** `null` takes the feeds out of their folder. */
  folderId: t.Union([t.String({ format: "uuid" }), t.Null()]),
});

export const subscribedFeedItem = t.Object({
  subscriptionId: t.String(),
  feedId: t.String(),
  url: t.String(),
  title: t.String(),
  customTitle: t.Union([t.String(), t.Null()]),
  link: t.Union([t.String(), t.Null()]),
  faviconUrl: t.Union([t.String(), t.Null()]),
  faviconSource: t.Union([t.String(), t.Null()]),
  refreshStatus: t.String(),
  isPinned: t.Boolean(),
  pinnedAt: t.Union([t.String(), t.Null()]),
  folderId: t.Union([t.String(), t.Null()]),
  folderName: t.Union([t.String(), t.Null()]),
  subscribedAt: t.String(),
});

export const subscribedFeedsListResponse = t.Object({
  items: t.Array(subscribedFeedItem),
});

export const feedRefreshStatusRow = t.Object({
  feedId: t.String(),
  refreshStatus: t.String(),
});

export const feedRefreshStatusListResponse = t.Object({
  items: t.Array(feedRefreshStatusRow),
});

export const updateFeedSubscriptionBody = t.Object({
  customTitle: t.Optional(t.Union([t.String(), t.Null()])),
  isPinned: t.Optional(t.Boolean()),
});

export const adminUpdateGlobalFeedBody = t.Object({
  title: t.Optional(t.String()),
  description: t.Optional(t.Union([t.String(), t.Null()])),
  link: t.Optional(t.Union([t.String(), t.Null()])),
  url: t.Optional(t.String()),
});
