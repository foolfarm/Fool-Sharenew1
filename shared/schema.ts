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
  requiresNda: boolean("requires_nda").notNull().default(false),
  ndaText: text("nda_text"),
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
  ndaText: text("nda_text"),
  viewCount: integer("view_count").notNull().default(0),
  downloadCount: integer("download_count").notNull().default(0),
  allowDownload: boolean("allow_download").notNull().default(true),
  allowPrint: boolean("allow_print").notNull().default(true),
  allowIndexing: boolean("allow_indexing").notNull().default(true),
  allowCopying: boolean("allow_copying").notNull().default(true),
  allowEmbedding: text("allow_embedding").notNull().default("any"),
  uniqueViewCount: integer("unique_view_count").notNull().default(0),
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
  allowEmbedding: z.enum(["any", "none"]).optional(),
});

export const insertDocumentViewSchema = createInsertSchema(documentViews).omit({
  id: true,
  createdAt: true,
});

export type InsertFolder = z.infer<typeof insertFolderSchema>;
export type Folder = typeof folders.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;
export type InsertDocumentView = z.infer<typeof insertDocumentViewSchema>;
export type DocumentView = typeof documentViews.$inferSelect;
