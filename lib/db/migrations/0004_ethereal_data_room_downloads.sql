CREATE TABLE IF NOT EXISTS "ethereal_data_room_downloads" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" varchar NOT NULL,
	"investor_name" text NOT NULL,
	"investor_email" text NOT NULL,
	"downloaded_at" timestamp DEFAULT now() NOT NULL
);
