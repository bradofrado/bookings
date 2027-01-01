CREATE TABLE "photo_placements" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "photo_placements_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"spot" varchar(100) NOT NULL,
	"photo_id" integer NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_visible" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "photo_placements_photo_spot_unique" UNIQUE("photo_id","spot")
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "photos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"url" varchar(500) NOT NULL,
	"pathname" varchar(500) NOT NULL,
	"alt" varchar(300) NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "photos_url_unique" UNIQUE("url"),
	CONSTRAINT "photos_width_positive" CHECK ("photos"."width" > 0),
	CONSTRAINT "photos_height_positive" CHECK ("photos"."height" > 0)
);
--> statement-breakpoint
ALTER TABLE "photo_placements" ADD CONSTRAINT "photo_placements_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "photo_placements_spot_order_idx" ON "photo_placements" USING btree ("spot","display_order");