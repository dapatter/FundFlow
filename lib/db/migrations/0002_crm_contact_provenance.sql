ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "source" text;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "raw_data" json;--> statement-breakpoint
ALTER TABLE "contacts" ADD COLUMN IF NOT EXISTS "synced_at" timestamp;
