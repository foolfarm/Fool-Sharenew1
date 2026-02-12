import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

// Folders for organizing documents
export const folders = pgTable("folders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: text("name").notNull(),
  shareId: varchar("share_id").notNull().unique(),
  visibility: text("visibility").notNull().default("public"), // public, private, limited
  accessPassword: text("access_password"), // for private visibility
  allowedEmails: text("allowed_emails").array(), // for limited visibility
  allowDownload: boolean("allow_download").notNull().default(true),
  allowPrint: boolean("allow_print").notNull().default(true),
  allowIndexing: boolean("allow_indexing").notNull().default(true),
  allowCopying: boolean("allow_copying").notNull().default(true),
  allowEmbedding: boolean("allow_embedding").notNull().default(false),
  requiresNda: boolean("requires_nda").notNull().default(false),
  requiresSignature: boolean("requires_signature").notNull().default(false),
  ndaText: text("nda_text"),
  ndaDocumentPath: text("nda_document_path"),
  signatureFields: text("signature_fields"),
  ndaTemplateFields: text("nda_template_fields"),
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
  visibility: text("visibility").notNull().default("public"), // public, private, limited
  accessPassword: text("access_password"), // for private visibility
  allowedEmails: text("allowed_emails").array(), // for limited visibility
  requiresNda: boolean("requires_nda").notNull().default(false),
  requiresSignature: boolean("requires_signature").notNull().default(false),
  ndaText: text("nda_text"),
  ndaDocumentPath: text("nda_document_path"),
  viewCount: integer("view_count").notNull().default(0),
  downloadCount: integer("download_count").notNull().default(0),
  allowDownload: boolean("allow_download").notNull().default(true),
  allowPrint: boolean("allow_print").notNull().default(true),
  allowIndexing: boolean("allow_indexing").notNull().default(true),
  allowCopying: boolean("allow_copying").notNull().default(true),
  allowEmbedding: text("allow_embedding").notNull().default("none"),
  uniqueViewCount: integer("unique_view_count").notNull().default(0),
  isFavorite: boolean("is_favorite").notNull().default(false),
  signatureFields: text("signature_fields"),
  ndaTemplateFields: text("nda_template_fields"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const documentViews = pgTable("document_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentId: varchar("document_id").notNull().references(() => documents.id),
  viewerIp: text("viewer_ip").notNull(),
  country: text("country"),
  pageViewed: integer("page_viewed"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFolderSchema = createInsertSchema(folders).omit({
  id: true,
  shareId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  visibility: z.enum(["public", "private", "limited"]).optional(),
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
  visibility: z.enum(["public", "private", "limited"]).optional(),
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
