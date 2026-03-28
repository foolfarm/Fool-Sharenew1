import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const passwordSchema = z.string()
  .min(12, "La password deve avere almeno 12 caratteri")
  .refine(val => /[a-zA-Z]/.test(val), "La password deve contenere almeno una lettera")
  .refine(val => /[0-9]/.test(val), "La password deve contenere almeno un numero");

// Folders for organizing documents
export const folders = pgTable("folders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  parentFolderId: varchar("parent_folder_id"),
  name: text("name").notNull(),
  shareId: varchar("share_id").notNull().unique(),
  visibility: text("visibility").notNull().default("standard"), // standard, public, private, limited, link_only
  accessPassword: text("access_password"), // for private visibility
  allowedEmails: text("allowed_emails").array(), // for limited visibility
  allowDownload: boolean("allow_download").notNull().default(false),
  allowPrint: boolean("allow_print").notNull().default(false),
  allowIndexing: boolean("allow_indexing").notNull().default(false),
  allowCopying: boolean("allow_copying").notNull().default(false),
  allowEmbedding: boolean("allow_embedding").notNull().default(false),
  requiresNda: boolean("requires_nda").notNull().default(false),
  requiresSignature: boolean("requires_signature").notNull().default(false),
  ndaText: text("nda_text"),
  ndaDocumentPath: text("nda_document_path"),
  signatureFields: text("signature_fields"),
  ndaTemplateFields: text("nda_template_fields"),
  viewCount: integer("view_count").notNull().default(0),
  uniqueViewCount: integer("unique_view_count").notNull().default(0),
  isFavorite: boolean("is_favorite").notNull().default(false),
  color: text("color").notNull().default("#6366f1"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  folderId: varchar("folder_id").references(() => folders.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  originalFilename: text("original_filename").notNull(),
  objectPath: text("object_path").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type").notNull().default("application/pdf"),
  shareId: varchar("share_id").notNull().unique(),
  visibility: text("visibility").notNull().default("standard"), // standard, public, private, limited, link_only
  accessPassword: text("access_password"), // for private visibility
  allowedEmails: text("allowed_emails").array(), // for limited visibility
  requiresNda: boolean("requires_nda").notNull().default(false),
  requiresSignature: boolean("requires_signature").notNull().default(false),
  ndaText: text("nda_text"),
  ndaDocumentPath: text("nda_document_path"),
  viewCount: integer("view_count").notNull().default(0),
  downloadCount: integer("download_count").notNull().default(0),
  allowDownload: boolean("allow_download").notNull().default(false),
  allowPrint: boolean("allow_print").notNull().default(false),
  allowIndexing: boolean("allow_indexing").notNull().default(false),
  allowCopying: boolean("allow_copying").notNull().default(false),
  allowEmbedding: text("allow_embedding").notNull().default("none"),
  uniqueViewCount: integer("unique_view_count").notNull().default(0),
  isFavorite: boolean("is_favorite").notNull().default(false),
  signatureFields: text("signature_fields"),
  ndaTemplateFields: text("nda_template_fields"),
  extractedText: text("extracted_text"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const documentViews = pgTable("document_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").notNull().references(() => documents.id),
  viewerIp: text("viewer_ip").notNull(),
  viewerEmail: text("viewer_email"),
  country: text("country"),
  pageViewed: integer("page_viewed"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const documentDownloads = pgTable("document_downloads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").notNull().references(() => documents.id),
  viewerIp: text("viewer_ip").notNull(),
  viewerEmail: text("viewer_email"),
  country: text("country"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const folderViews = pgTable("folder_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  folderId: varchar("folder_id").notNull().references(() => folders.id, { onDelete: "cascade" }),
  viewerIp: text("viewer_ip").notNull(),
  viewerEmail: text("viewer_email"),
  country: text("country"),
  accessType: text("access_type"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const projectRoomViews = pgTable("project_room_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectRoomId: varchar("project_room_id").notNull(),
  viewerIp: text("viewer_ip").notNull(),
  viewerEmail: text("viewer_email"),
  country: text("country"),
  accessType: text("access_type"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFolderSchema = createInsertSchema(folders).omit({
  id: true,
  shareId: true,
  viewCount: true,
  uniqueViewCount: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  visibility: z.enum(["standard", "public", "private", "limited", "link_only"]).optional(),
  accessPassword: z.string().nullable().optional(),
  allowedEmails: z.array(z.string().email()).nullable().optional(),
  ndaText: z.string().nullable().optional(),
  ndaDocumentPath: z.string().nullable().optional(),
  signatureFields: z.string().nullable().optional(),
  ndaTemplateFields: z.string().nullable().optional(),
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  viewCount: true,
  downloadCount: true,
  uniqueViewCount: true,
}).extend({
  folderId: z.string().nullable().optional(),
  visibility: z.enum(["standard", "public", "private", "limited", "link_only"]).optional(),
  accessPassword: z.string().nullable().optional(),
  allowedEmails: z.array(z.string().email()).nullable().optional(),
  ndaText: z.string().nullable().optional(),
  ndaDocumentPath: z.string().nullable().optional(),
  signatureFields: z.string().nullable().optional(),
  ndaTemplateFields: z.string().nullable().optional(),
  allowEmbedding: z.boolean().optional(),
});

export const insertDocumentViewSchema = createInsertSchema(documentViews).omit({
  id: true,
  createdAt: true,
});

export type InsertFolder = z.infer<typeof insertFolderSchema>;
export type Folder = typeof folders.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
// DB type - used internally in storage
export type DocumentDB = typeof documents.$inferSelect;
// API Response type - allowEmbedding is boolean (normalized from text)
export type Document = Omit<DocumentDB, 'allowEmbedding'> & { allowEmbedding: boolean };
export type InsertDocumentView = z.infer<typeof insertDocumentViewSchema>;
export type DocumentView = typeof documentViews.$inferSelect;

export const insertDocumentDownloadSchema = createInsertSchema(documentDownloads).omit({
  id: true,
  createdAt: true,
});
export type InsertDocumentDownload = z.infer<typeof insertDocumentDownloadSchema>;
export type DocumentDownload = typeof documentDownloads.$inferSelect;

export const insertFolderViewSchema = createInsertSchema(folderViews).omit({ id: true, createdAt: true });
export type InsertFolderView = z.infer<typeof insertFolderViewSchema>;
export type FolderView = typeof folderViews.$inferSelect;

export const insertProjectRoomViewSchema = createInsertSchema(projectRoomViews).omit({ id: true, createdAt: true });
export type InsertProjectRoomView = z.infer<typeof insertProjectRoomViewSchema>;
export type ProjectRoomView = typeof projectRoomViews.$inferSelect;

export const signatureRecords = pgTable("signature_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").references(() => documents.id, { onDelete: "cascade" }),
  shareId: varchar("share_id").notNull(),
  signerEmail: text("signer_email").notNull(),
  signerName: text("signer_name"),
  envelopeId: text("envelope_id").notNull(),
  status: text("status").notNull().default("pending"),
  signedAt: timestamp("signed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertSignatureRecordSchema = createInsertSchema(signatureRecords).omit({
  id: true,
  createdAt: true,
});

export type InsertSignatureRecord = z.infer<typeof insertSignatureRecordSchema>;
export type SignatureRecord = typeof signatureRecords.$inferSelect;

export const tags = pgTable("tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#6366f1"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const documentTags = pgTable("document_tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  tagId: varchar("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
});

export const ndaTokens = pgTable("nda_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  token: text("token").notNull().unique(),
  shareId: varchar("share_id").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const ndaAcceptances = pgTable("nda_acceptances", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  shareId: varchar("share_id").notNull(),
  documentId: varchar("document_id").references(() => documents.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertNdaAcceptanceSchema = createInsertSchema(ndaAcceptances).omit({ id: true, createdAt: true });
export type InsertNdaAcceptance = z.infer<typeof insertNdaAcceptanceSchema>;
export type NdaAcceptance = typeof ndaAcceptances.$inferSelect;

export const accessTokens = pgTable("access_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  token: text("token").notNull().unique(),
  shareId: varchar("share_id").notNull(),
  type: text("type").notNull(),
  email: text("email"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const documentFields = pgTable("document_fields", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // "text", "email", "date", "signature", "checkbox", "textarea"
  label: text("label").notNull(),
  required: boolean("required").notNull().default(false),
  page: integer("page").notNull().default(1),
  x: integer("x").notNull(), // percentage position (0-100)
  y: integer("y").notNull(), // percentage position (0-100)
  width: integer("width").notNull().default(20), // percentage width
  height: integer("height").notNull().default(5), // percentage height
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const fieldSubmissions = pgTable("field_submissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  submitterName: text("submitter_name"),
  submitterEmail: text("submitter_email"),
  data: text("data").notNull(), // JSON stringified { fieldId: value }
  submittedAt: timestamp("submitted_at").defaultNow(),
});

export const insertTagSchema = createInsertSchema(tags).omit({
  id: true,
  createdAt: true,
});

export const insertDocumentFieldSchema = createInsertSchema(documentFields).omit({ id: true, createdAt: true });
export type InsertDocumentField = z.infer<typeof insertDocumentFieldSchema>;
export type DocumentField = typeof documentFields.$inferSelect;

export const insertFieldSubmissionSchema = createInsertSchema(fieldSubmissions).omit({ id: true, submittedAt: true });
export type InsertFieldSubmission = z.infer<typeof insertFieldSubmissionSchema>;
export type FieldSubmission = typeof fieldSubmissions.$inferSelect;

export type InsertTag = z.infer<typeof insertTagSchema>;
export type Tag = typeof tags.$inferSelect;
export type DocumentTag = typeof documentTags.$inferSelect;

export const projectRooms = pgTable("project_rooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  projectType: text("project_type").notNull().default("funding"), // funding, standard, ma
  name: text("name").notNull(),
  oneLiner: text("one_liner"),
  description: text("description"),
  fundingObjective: text("funding_objective"),
  fundingObjectiveTitle: text("funding_objective_title"),
  problem: text("problem"),
  solution: text("solution"),
  businessModel: text("business_model"),
  market: text("market"),
  traction: text("traction"),
  stage: text("stage"),
  sector: text("sector"),
  website: text("website"),
  registrationDate: text("registration_date"),
  currency: text("currency").notNull().default("EUR"),
  primaryContacts: text("primary_contacts"), // JSON string: [{firstName, lastName, email, phone}]
  teamMembers: text("team_members"), // JSON string: [{name, role, linkedIn?}]
  kpis: text("kpis"), // JSON string: [{label, value}]
  
  // Funding
  targetRaise: integer("target_raise"), // in cents
  instrument: text("instrument"), // SAFE, AUCAP, Equity, Convertible Note, Finanziamento Soci
  valuationType: text("valuation_type"), // pre-money, post-money
  valuation: integer("valuation"), // in cents
  capDiscount: text("cap_discount"), // JSON: {cap?, discount?}
  minTicket: integer("min_ticket"), // in cents
  maxTicket: integer("max_ticket"), // in cents
  useOfFunds: text("use_of_funds"), // JSON string: [{category, percentage, description?}]
  pitchDeckId: varchar("pitch_deck_id").references(() => documents.id, { onDelete: "set null" }),
  youtubeUrl: text("youtube_url"),
  videoLinks: text("video_links"), // JSON string: [{url, title?}]
  galleryImages: text("gallery_images"), // JSON string: [{url, caption?}] max 4
  
  // M&A fields
  askingPrice: integer("asking_price"), // in cents
  saleType: text("sale_type"), // asset_sale, equity_sale, technology_license, acquihire
  monthlyRevenue: integer("monthly_revenue"), // in cents
  monthlyProfit: integer("monthly_profit"), // in cents
  revenueMultiple: text("revenue_multiple"),
  employeeCount: text("employee_count"),
  foundedYear: text("founded_year"),
  reasonForSale: text("reason_for_sale"),
  assets: text("assets"), // JSON string: description of assets included
  equityPercentage: text("equity_percentage"), // e.g. "100%", "70%"
  anonymousDescription: text("anonymous_description"), // anonymous listing description for marketplace
  acceptsOffers: boolean("accepts_offers").default(false),
  
  // Settings
  shareId: varchar("share_id").notNull().unique(),
  visibility: text("visibility").notNull().default("standard"), // standard, public, private, limited
  accessPassword: text("access_password"),
  allowedEmails: text("allowed_emails").array(),
  folderId: varchar("folder_id").references(() => folders.id, { onDelete: "set null" }), // linked folder for documents
  showCommitments: boolean("show_commitments").notNull().default(true),
  commitmentVisibility: text("commitment_visibility").notNull().default("amount_only"), // full, amount_only, hidden
  allowDisplayPreference: boolean("allow_display_preference").notNull().default(true),
  allowCommitmentSelfManage: boolean("allow_commitment_self_manage").notNull().default(true),
  colorTheme: text("color_theme").notNull().default("default"),
  requiresNda: boolean("requires_nda").notNull().default(false),
  requiresSignature: boolean("requires_signature").notNull().default(false),
  ndaText: text("nda_text"),
  status: text("status").notNull().default("draft"), // draft, active, closed, funded
  commitmentDeadline: timestamp("commitment_deadline"),
  showInMarketplace: boolean("show_in_marketplace").notNull().default(true),
  customSlug: text("custom_slug").unique(),
  notificationEmail: text("notification_email"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const projectCommitments = pgTable("project_commitments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectRoomId: varchar("project_room_id").notNull().references(() => projectRooms.id, { onDelete: "cascade" }),
  investorName: text("investor_name").notNull(),
  investorEmail: text("investor_email").notNull(),
  userId: varchar("user_id"),
  amount: integer("amount").notNull(), // in cents
  note: text("note"),
  status: text("status").notNull().default("interested"), // interested, soft_committed, confirmed, cancelled
  displayPreference: text("display_preference").notNull().default("anonymous"), // full_name, anonymous, founder_only
  ipAddress: text("ip_address"),
  cancellationToken: text("cancellation_token"),
  cancellationReason: text("cancellation_reason"),
  cancelledAt: timestamp("cancelled_at"),
  brokerId: varchar("broker_id"),
  brokerCode: text("broker_code"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertProjectRoomSchema = createInsertSchema(projectRooms).omit({
  id: true,
  shareId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  projectType: z.enum(["funding", "standard", "ma"]).optional(),
  visibility: z.enum(["standard", "public", "private", "limited", "link_only"]).optional(),
  status: z.enum(["draft", "active", "closed", "funded"]).optional(),
  commitmentVisibility: z.enum(["full", "amount_only", "hidden"]).optional(),
  accessPassword: z.string().nullable().optional(),
  allowedEmails: z.array(z.string().email()).nullable().optional(),
  teamMembers: z.string().nullable().optional(),
  kpis: z.string().nullable().optional(),
  capDiscount: z.string().nullable().optional(),
  useOfFunds: z.string().nullable().optional(),
  oneLiner: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  problem: z.string().nullable().optional(),
  solution: z.string().nullable().optional(),
  businessModel: z.string().nullable().optional(),
  market: z.string().nullable().optional(),
  traction: z.string().nullable().optional(),
  stage: z.string().nullable().optional(),
  sector: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  registrationDate: z.string().nullable().optional(),
  currency: z.string().optional(),
  folderId: z.string().nullable().optional(),
  pitchDeckId: z.string().nullable().optional(),
  youtubeUrl: z.string().nullable().optional(),
  videoLinks: z.string().nullable().optional(),
  commitmentDeadline: z.string().nullable().optional(),
  requiresNda: z.boolean().optional(),
  requiresSignature: z.boolean().optional(),
  ndaText: z.string().nullable().optional(),
  askingPrice: z.number().nullable().optional(),
  saleType: z.string().nullable().optional(),
  monthlyRevenue: z.number().nullable().optional(),
  monthlyProfit: z.number().nullable().optional(),
  revenueMultiple: z.string().nullable().optional(),
  employeeCount: z.string().nullable().optional(),
  foundedYear: z.string().nullable().optional(),
  reasonForSale: z.string().nullable().optional(),
  assets: z.string().nullable().optional(),
  equityPercentage: z.string().nullable().optional(),
  anonymousDescription: z.string().nullable().optional(),
  acceptsOffers: z.boolean().optional(),
  customSlug: z.string().nullable().optional(),
  notificationEmail: z.string().email().nullable().optional(),
});

export type InsertProjectRoom = z.infer<typeof insertProjectRoomSchema>;
export type ProjectRoom = typeof projectRooms.$inferSelect;

export const insertProjectCommitmentSchema = createInsertSchema(projectCommitments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  cancellationToken: true,
  cancellationReason: true,
  cancelledAt: true,
  brokerId: true,
  brokerCode: true,
}).extend({
  status: z.enum(["interested", "soft_committed", "confirmed"]).optional(),
  displayPreference: z.enum(["full_name", "anonymous", "founder_only"]).optional(),
  note: z.string().nullable().optional(),
  ipAddress: z.string().nullable().optional(),
});

export type InsertProjectCommitment = z.infer<typeof insertProjectCommitmentSchema>;
export type ProjectCommitment = typeof projectCommitments.$inferSelect;

export const teamMembersTable = pgTable("team_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectRoomId: varchar("project_room_id").notNull().references(() => projectRooms.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: text("role").notNull(),
  experience: text("experience"),
  email: text("email"),
  photoUrl: text("photo_url"),
  linkedIn: text("linked_in"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTeamMemberSchema = createInsertSchema(teamMembersTable).omit({
  id: true,
  createdAt: true,
});
export type InsertTeamMember = z.infer<typeof insertTeamMemberSchema>;
export type TeamMember = typeof teamMembersTable.$inferSelect;

export const projectBrokers = pgTable("project_brokers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectRoomId: varchar("project_room_id").notNull().references(() => projectRooms.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  name: text("name"),
  referralCode: text("referral_code").notNull().unique(),
  commissionPercent: integer("commission_percent").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProjectBrokerSchema = createInsertSchema(projectBrokers).omit({
  id: true,
  createdAt: true,
  referralCode: true,
});
export type InsertProjectBroker = z.infer<typeof insertProjectBrokerSchema>;
export type ProjectBroker = typeof projectBrokers.$inferSelect;

export const maOffers = pgTable("ma_offers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectRoomId: varchar("project_room_id").notNull().references(() => projectRooms.id, { onDelete: "cascade" }),
  buyerName: text("buyer_name").notNull(),
  buyerEmail: text("buyer_email").notNull(),
  amount: integer("amount").notNull(),
  note: text("note"),
  status: text("status").notNull().default("pending"),
  brokerId: varchar("broker_id"),
  brokerCode: text("broker_code"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMaOfferSchema = createInsertSchema(maOffers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  brokerId: true,
  brokerCode: true,
}).extend({
  status: z.enum(["pending", "accepted", "rejected"]).optional(),
  note: z.string().nullable().optional(),
});
export type InsertMaOffer = z.infer<typeof insertMaOfferSchema>;
export type MaOffer = typeof maOffers.$inferSelect;

export const projectCollaborators = pgTable("project_collaborators", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectRoomId: varchar("project_room_id").notNull().references(() => projectRooms.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  role: text("role").notNull().default("viewer"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProjectCollaboratorSchema = createInsertSchema(projectCollaborators).omit({
  id: true,
  createdAt: true,
});
export type InsertProjectCollaborator = z.infer<typeof insertProjectCollaboratorSchema>;
export type ProjectCollaborator = typeof projectCollaborators.$inferSelect;

export const referrals = pgTable("referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  referrerId: varchar("referrer_id").notNull(),
  referredUserId: varchar("referred_user_id").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Referral = typeof referrals.$inferSelect;

export const projectBookmarks = pgTable("project_bookmarks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  projectRoomId: varchar("project_room_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export type ProjectBookmark = typeof projectBookmarks.$inferSelect;

export const votingRooms = pgTable("voting_rooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  voteType: varchar("vote_type", { length: 50 }).notNull().default("yes_no"),
  options: text("options"),
  shareId: varchar("share_id").notNull().unique(),
  status: varchar("status", { length: 20 }).notNull().default("active"),
  showInMarketplace: boolean("show_in_marketplace").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export type VotingRoom = typeof votingRooms.$inferSelect;

export const votes = pgTable("votes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  votingRoomId: varchar("voting_room_id").notNull(),
  userId: varchar("user_id").notNull(),
  userName: text("user_name").notNull(),
  choice: text("choice").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export type Vote = typeof votes.$inferSelect;
