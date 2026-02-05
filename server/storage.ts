import { documents, type Document, type InsertDocument } from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";
import { randomBytes } from "crypto";

export interface IStorage {
  getDocumentsByUserId(userId: string): Promise<Document[]>;
  getDocumentById(id: string): Promise<Document | undefined>;
  getDocumentByShareId(shareId: string): Promise<Document | undefined>;
  createDocument(doc: InsertDocument): Promise<Document>;
  updateDocument(id: string, data: Partial<InsertDocument>): Promise<Document | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  incrementViewCount(shareId: string): Promise<void>;
  incrementDownloadCount(shareId: string): Promise<void>;
}

function generateShareId(): string {
  return randomBytes(8).toString("base64url");
}

class DatabaseStorage implements IStorage {
  async getDocumentsByUserId(userId: string): Promise<Document[]> {
    return db
      .select()
      .from(documents)
      .where(eq(documents.userId, userId))
      .orderBy(desc(documents.createdAt));
  }

  async getDocumentById(id: string): Promise<Document | undefined> {
    const [doc] = await db.select().from(documents).where(eq(documents.id, id));
    return doc;
  }

  async getDocumentByShareId(shareId: string): Promise<Document | undefined> {
    const [doc] = await db.select().from(documents).where(eq(documents.shareId, shareId));
    return doc;
  }

  async createDocument(doc: InsertDocument): Promise<Document> {
    const shareId = doc.shareId || generateShareId();
    const [newDoc] = await db
      .insert(documents)
      .values({ ...doc, shareId })
      .returning();
    return newDoc;
  }

  async updateDocument(id: string, data: Partial<InsertDocument>): Promise<Document | undefined> {
    const [updatedDoc] = await db
      .update(documents)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(documents.id, id))
      .returning();
    return updatedDoc;
  }

  async deleteDocument(id: string): Promise<boolean> {
    const result = await db.delete(documents).where(eq(documents.id, id)).returning();
    return result.length > 0;
  }

  async incrementViewCount(shareId: string): Promise<void> {
    const doc = await this.getDocumentByShareId(shareId);
    if (doc) {
      await db
        .update(documents)
        .set({ viewCount: doc.viewCount + 1 })
        .where(eq(documents.shareId, shareId));
    }
  }

  async incrementDownloadCount(shareId: string): Promise<void> {
    const doc = await this.getDocumentByShareId(shareId);
    if (doc) {
      await db
        .update(documents)
        .set({ downloadCount: doc.downloadCount + 1 })
        .where(eq(documents.shareId, shareId));
    }
  }
}

export const storage = new DatabaseStorage();
