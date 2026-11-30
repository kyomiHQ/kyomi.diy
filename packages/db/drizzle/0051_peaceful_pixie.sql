CREATE TABLE "feed_profiles" (
	"feed_id" text PRIMARY KEY NOT NULL,
	"summary" text,
	"publisher_name" text,
	"topics" text[] DEFAULT '{}'::text[] NOT NULL,
	"publishing_cadence" text,
	"profile_image_url" text,
	"source" text DEFAULT 'feed_metadata' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"content_hash" text,
	"generated_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "feed_profiles_status_check" CHECK ("feed_profiles"."status" IN ('pending', 'ready', 'failed', 'stale')),
	CONSTRAINT "feed_profiles_source_check" CHECK ("feed_profiles"."source" IN ('feed_metadata', 'catalog', 'enriched', 'manual')),
	CONSTRAINT "feed_profiles_cadence_check" CHECK ("feed_profiles"."publishing_cadence" IS NULL
      OR "feed_profiles"."publishing_cadence" IN ('daily', 'weekly', 'monthly', 'irregular'))
);
--> statement-breakpoint
ALTER TABLE "feed_profiles" ADD CONSTRAINT "feed_profiles_feed_id_feeds_id_fk" FOREIGN KEY ("feed_id") REFERENCES "public"."feeds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feed_profiles_work_queue_idx" ON "feed_profiles" USING btree ("updated_at") WHERE "feed_profiles"."status" IN ('pending', 'stale', 'failed');--> statement-breakpoint
CREATE INDEX "feed_profiles_source_idx" ON "feed_profiles" USING btree ("source","feed_id");