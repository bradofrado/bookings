ALTER TABLE "booking_requests" ALTER COLUMN "location_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "booking_requests" ADD COLUMN "custom_location" boolean DEFAULT false NOT NULL;