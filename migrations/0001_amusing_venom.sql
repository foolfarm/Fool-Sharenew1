CREATE TABLE "document_downloads" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" varchar NOT NULL,
	"viewer_ip" text NOT NULL,
	"viewer_email" text,
	"country" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "folder_views" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"folder_id" varchar NOT NULL,
	"viewer_ip" text NOT NULL,
	"viewer_email" text,
	"country" text,
	"access_type" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ma_offers" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_room_id" varchar NOT NULL,
	"buyer_name" text NOT NULL,
	"buyer_email" text NOT NULL,
	"amount" integer NOT NULL,
	"note" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"broker_id" varchar,
	"broker_code" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "project_brokers" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_room_id" varchar NOT NULL,
	"email" text NOT NULL,
	"name" text,
	"referral_code" text NOT NULL,
	"commission_percent" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "project_brokers_referral_code_unique" UNIQUE("referral_code")
);
--> statement-breakpoint
CREATE TABLE "project_collaborators" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_room_id" varchar NOT NULL,
	"user_id" varchar NOT NULL,
	"role" text DEFAULT 'viewer' NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "project_commitments" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_room_id" varchar NOT NULL,
	"investor_name" text NOT NULL,
	"investor_email" text NOT NULL,
	"amount" integer NOT NULL,
	"note" text,
	"status" text DEFAULT 'interested' NOT NULL,
	"display_preference" text DEFAULT 'anonymous' NOT NULL,
	"ip_address" text,
	"cancellation_token" text,
	"cancellation_reason" text,
	"cancelled_at" timestamp,
	"broker_id" varchar,
	"broker_code" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "project_room_views" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_room_id" varchar NOT NULL,
	"viewer_ip" text NOT NULL,
	"viewer_email" text,
	"country" text,
	"access_type" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "project_rooms" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" varchar NOT NULL,
	"project_type" text DEFAULT 'funding' NOT NULL,
	"name" text NOT NULL,
	"one_liner" text,
	"description" text,
	"funding_objective" text,
	"problem" text,
	"solution" text,
	"business_model" text,
	"market" text,
	"traction" text,
	"stage" text,
	"sector" text,
	"website" text,
	"registration_date" text,
	"currency" text DEFAULT 'EUR' NOT NULL,
	"primary_contacts" text,
	"team_members" text,
	"kpis" text,
	"target_raise" integer,
	"instrument" text,
	"valuation_type" text,
	"valuation" integer,
	"cap_discount" text,
	"min_ticket" integer,
	"max_ticket" integer,
	"use_of_funds" text,
	"pitch_deck_id" varchar,
	"youtube_url" text,
	"asking_price" integer,
	"sale_type" text,
	"monthly_revenue" integer,
	"monthly_profit" integer,
	"revenue_multiple" text,
	"employee_count" text,
	"founded_year" text,
	"reason_for_sale" text,
	"assets" text,
	"equity_percentage" text,
	"anonymous_description" text,
	"accepts_offers" boolean DEFAULT false,
	"share_id" varchar NOT NULL,
	"visibility" text DEFAULT 'standard' NOT NULL,
	"access_password" text,
	"allowed_emails" text[],
	"folder_id" varchar,
	"show_commitments" boolean DEFAULT true NOT NULL,
	"commitment_visibility" text DEFAULT 'amount_only' NOT NULL,
	"requires_nda" boolean DEFAULT false NOT NULL,
	"requires_signature" boolean DEFAULT false NOT NULL,
	"nda_text" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"commitment_deadline" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "project_rooms_share_id_unique" UNIQUE("share_id")
);
--> statement-breakpoint
CREATE TABLE "referrals" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"referrer_id" varchar NOT NULL,
	"referred_user_id" varchar NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "referrals_referred_user_id_unique" UNIQUE("referred_user_id")
);
--> statement-breakpoint
CREATE TABLE "team_members" (
	"id" varchar PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_room_id" varchar NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	"experience" text,
	"email" text,
	"photo_url" text,
	"linked_in" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "visibility" SET DEFAULT 'standard';--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "allow_download" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "allow_print" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "allow_indexing" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "documents" ALTER COLUMN "allow_copying" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "folders" ALTER COLUMN "visibility" SET DEFAULT 'standard';--> statement-breakpoint
ALTER TABLE "folders" ALTER COLUMN "allow_download" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "folders" ALTER COLUMN "allow_print" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "folders" ALTER COLUMN "allow_indexing" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "folders" ALTER COLUMN "allow_copying" SET DEFAULT false;--> statement-breakpoint
ALTER TABLE "document_views" ADD COLUMN "viewer_email" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "extracted_text" text;--> statement-breakpoint
ALTER TABLE "folders" ADD COLUMN "parent_folder_id" varchar;--> statement-breakpoint
ALTER TABLE "folders" ADD COLUMN "view_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "folders" ADD COLUMN "unique_view_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "folders" ADD COLUMN "is_favorite" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "folders" ADD COLUMN "color" text DEFAULT '#6366f1' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "nickname" varchar;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "company_tax_code" varchar;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "company_legal_rep" varchar;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "company_email" varchar;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "visible_in_community" varchar DEFAULT 'true';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "referral_code" varchar;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "free_months_earned" varchar DEFAULT '0';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "disclaimer_accepted_at" timestamp;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "welcome_seen_at" timestamp;--> statement-breakpoint
ALTER TABLE "document_downloads" ADD CONSTRAINT "document_downloads_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folder_views" ADD CONSTRAINT "folder_views_folder_id_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ma_offers" ADD CONSTRAINT "ma_offers_project_room_id_project_rooms_id_fk" FOREIGN KEY ("project_room_id") REFERENCES "public"."project_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_brokers" ADD CONSTRAINT "project_brokers_project_room_id_project_rooms_id_fk" FOREIGN KEY ("project_room_id") REFERENCES "public"."project_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_collaborators" ADD CONSTRAINT "project_collaborators_project_room_id_project_rooms_id_fk" FOREIGN KEY ("project_room_id") REFERENCES "public"."project_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_commitments" ADD CONSTRAINT "project_commitments_project_room_id_project_rooms_id_fk" FOREIGN KEY ("project_room_id") REFERENCES "public"."project_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_rooms" ADD CONSTRAINT "project_rooms_pitch_deck_id_documents_id_fk" FOREIGN KEY ("pitch_deck_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_rooms" ADD CONSTRAINT "project_rooms_folder_id_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_project_room_id_project_rooms_id_fk" FOREIGN KEY ("project_room_id") REFERENCES "public"."project_rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_nickname_unique" UNIQUE("nickname");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_referral_code_unique" UNIQUE("referral_code");