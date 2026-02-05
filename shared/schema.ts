import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  title: text("title").notNull(),
  originalFilename: text("original_filename").notNull(),
  objectPath: text("object_path").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type").notNull().default("application/pdf"),
  shareId: varchar("share_id").notNull().unique(),
  isPublic: boolean("is_public").notNull().default(true),
  requiresNda: boolean("requires_nda").notNull().default(false),
  ndaText: text("nda_text"),
  viewCount: integer("view_count").notNull().default(0),
  downloadCount: integer("download_count").notNull().default(0),
  allowDownload: boolean("allow_download").notNull().default(true),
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

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  viewCount: true,
  downloadCount: true,
  uniqueViewCount: true,
}).extend({
  ndaText: z.string().nullable().optional(),
  allowEmbedding: z.enum(["any", "none"]).optional(),
});

export const insertDocumentViewSchema = createInsertSchema(documentViews).omit({
  id: true,
  createdAt: true,
});

export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;
export type InsertDocumentView = z.infer<typeof insertDocumentViewSchema>;
export type DocumentView = typeof documentViews.$inferSelect;
