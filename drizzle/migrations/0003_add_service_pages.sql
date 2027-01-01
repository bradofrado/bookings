ALTER TABLE "booking_services" ADD COLUMN "page" varchar(50);--> statement-breakpoint
ALTER TABLE "booking_services" ADD COLUMN "requires_gallery" varchar(100);--> statement-breakpoint
UPDATE "booking_services" SET "page" = 'couples' WHERE "value" = 'couple';--> statement-breakpoint
UPDATE "booking_services" SET "page" = 'families' WHERE "value" IN ('small-family', 'medium-family', 'extended-family');--> statement-breakpoint
UPDATE "booking_services" SET "page" = 'portraits' WHERE "value" = 'individual';--> statement-breakpoint
UPDATE "booking_services" SET "page" = 'portraits', "requires_gallery" = 'portraits.brand' WHERE "value" = 'brand-shoot';
