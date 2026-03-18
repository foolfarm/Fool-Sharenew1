import { sql } from "drizzle-orm";
import { index, jsonb, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)]
);

// User storage table.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  password: varchar("password"),
  googleId: varchar("google_id").unique(),
  appleId: varchar("apple_id").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  nickname: varchar("nickname").unique(),
  profileImageUrl: varchar("profile_image_url"),
  isAdmin: varchar("is_admin").default("false"),
  subscriptionStatus: varchar("subscription_status").default("free"),
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  subscriptionExpiresAt: timestamp("subscription_expires_at"),
  // Default Upload Settings (Pro feature)
  defaultVisibility: varchar("default_visibility").default("public"),
  defaultAllowDownload: varchar("default_allow_download").default("true"),
  defaultAllowIndexing: varchar("default_allow_indexing").default("true"),
  defaultAllowCopying: varchar("default_allow_copying").default("true"),
  defaultAllowEmbedding: varchar("default_allow_embedding").default("any"),
  // Appearance Settings (Pro feature)
  colorTheme: varchar("color_theme").default("dark"),
  logoType: varchar("logo_type").default("default"),
  customLogoUrl: varchar("custom_logo_url"),
  hideShareButton: varchar("hide_share_button").default("false"),
  hideDownloadButton: varchar("hide_download_button").default("false"),
  hideEmbedLink: varchar("hide_embed_link").default("false"),
  // Custom Domain (Pro feature)
  subdomain: varchar("subdomain"),
  // NDA Disclosing Party Information
  companyName: varchar("company_name"),
  companyAddress: varchar("company_address"),
  companyVat: varchar("company_vat"),
  companyPec: varchar("company_pec"),
  companyRole: varchar("company_role"),
  companyTaxCode: varchar("company_tax_code"),
  companyLegalRep: varchar("company_legal_rep"),
  companyEmail: varchar("company_email"),
  phone: varchar("phone"),
  visibleInCommunity: varchar("visible_in_community").default("true"),
  referralCode: varchar("referral_code").unique(),
  freeMonthsEarned: varchar("free_months_earned").default("0"),
  storageTier: varchar("storage_tier").default("default"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  disclaimerAcceptedAt: timestamp("disclaimer_accepted_at"),
  welcomeSeenAt: timestamp("welcome_seen_at"),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
