import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle(pool, { schema });

export async function runStartupMigrations() {
  const client = await pool.connect();
  try {
    const migrations = [
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS funding_objective text",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS primary_contacts text",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS video_links text",
      "ALTER TABLE project_commitments ADD COLUMN IF NOT EXISTS user_id varchar",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS allow_display_preference boolean NOT NULL DEFAULT true",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS allow_commitment_self_manage boolean NOT NULL DEFAULT true",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS color_theme text NOT NULL DEFAULT 'default'",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS funding_objective_title text",
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS phone varchar",
      "CREATE TABLE IF NOT EXISTS project_bookmarks (id varchar PRIMARY KEY DEFAULT gen_random_uuid(), user_id varchar NOT NULL, project_room_id varchar NOT NULL, created_at timestamp DEFAULT now())",
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_project_bookmarks_user_project ON project_bookmarks(user_id, project_room_id)",
      "CREATE TABLE IF NOT EXISTS voting_rooms (id varchar PRIMARY KEY DEFAULT gen_random_uuid(), user_id varchar NOT NULL, title text NOT NULL, description text, vote_type varchar(50) NOT NULL DEFAULT 'yes_no', options text, share_id varchar NOT NULL UNIQUE, status varchar(20) NOT NULL DEFAULT 'active', created_at timestamp DEFAULT now())",
      "CREATE TABLE IF NOT EXISTS votes (id varchar PRIMARY KEY DEFAULT gen_random_uuid(), voting_room_id varchar NOT NULL, user_id varchar NOT NULL, user_name text NOT NULL, choice text NOT NULL, created_at timestamp DEFAULT now())",
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_votes_room_user ON votes(voting_room_id, user_id)",
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS storage_tier varchar DEFAULT 'default'",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS show_in_marketplace boolean NOT NULL DEFAULT true",
      "ALTER TABLE voting_rooms ADD COLUMN IF NOT EXISTS show_in_marketplace boolean NOT NULL DEFAULT true",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS gallery_images text",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS custom_slug text UNIQUE",
      "ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS notification_email text",
    ];
    for (const sql of migrations) {
      await client.query(sql);
    }
    console.log("[db] Startup migrations completed successfully");
  } catch (err) {
    console.error("[db] Startup migration error:", err);
  } finally {
    client.release();
  }
}
