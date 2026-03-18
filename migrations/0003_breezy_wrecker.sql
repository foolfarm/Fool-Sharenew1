CREATE TABLE "project_bookmarks" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" varchar NOT NULL,
	"project_room_id" varchar NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"voting_room_id" varchar NOT NULL,
	"user_id" varchar NOT NULL,
	"user_name" text NOT NULL,
	"choice" text NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "voting_rooms" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" varchar NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"vote_type" varchar(50) DEFAULT 'yes_no' NOT NULL,
	"options" text,
	"share_id" varchar NOT NULL,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "voting_rooms_share_id_unique" UNIQUE("share_id")
);
--> statement-breakpoint
ALTER TABLE "project_commitments" ADD COLUMN "user_id" varchar;--> statement-breakpoint
ALTER TABLE "project_rooms" ADD COLUMN "funding_objective_title" text;--> statement-breakpoint
ALTER TABLE "project_rooms" ADD COLUMN "allow_display_preference" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "project_rooms" ADD COLUMN "allow_commitment_self_manage" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "project_rooms" ADD COLUMN "color_theme" text DEFAULT 'default' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "phone" varchar;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "storage_tier" varchar DEFAULT 'default';