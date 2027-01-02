ALTER TABLE "booking_requests" ALTER COLUMN "phone" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_requests" ALTER COLUMN "service_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_requests" ALTER COLUMN "requested_date" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_requests" ALTER COLUMN "requested_time" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "contact_method" varchar(20);--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "preferred_dates" jsonb;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "dates_flexible" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "preferred_locations" jsonb;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "other_location" varchar(300);--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "instagram_handle" varchar(100);--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "referral_source" varchar(300);--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "scheduled_date" date;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "scheduled_time" time;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "ip_hash" varchar(64);--> statement-breakpoint
UPDATE "booking_requests" SET "scheduled_date" = "requested_date", "scheduled_time" = "requested_time" WHERE "status" IN ('confirmed', 'completed');--> statement-breakpoint
CREATE UNIQUE INDEX "booking_requests_confirmed_time_unique" ON "booking_requests" USING btree ("scheduled_date","scheduled_time") WHERE "booking_requests"."status" = 'confirmed';