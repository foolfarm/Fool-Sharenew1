import { documents, documentViews, documentDownloads, type DocumentDB, type InsertDocument, type DocumentView, type InsertDocumentView, type DocumentDownload, type InsertDocumentDownload, users, type User, folders, type Folder, type InsertFolder, folderViews, type FolderView, type InsertFolderView, signatureRecords, type SignatureRecord, type InsertSignatureRecord, tags, documentTags, type Tag, type InsertTag, type DocumentTag, documentFields, fieldSubmissions, type DocumentField, type InsertDocumentField, type FieldSubmission, type InsertFieldSubmission, ndaAcceptances, type NdaAcceptance, type InsertNdaAcceptance, projectRooms, projectCommitments, type ProjectRoom, type InsertProjectRoom, type ProjectCommitment, type InsertProjectCommitment, teamMembersTable, type TeamMember, type InsertTeamMember, projectBrokers, type ProjectBroker, type InsertProjectBroker, referrals, type Referral, projectCollaborators, type ProjectCollaborator, type InsertProjectCollaborator, maOffers, type MaOffer, type InsertMaOffer, projectRoomViews, type ProjectRoomView, type InsertProjectRoomView } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sql, isNull, inArray } from "drizzle-orm";
import { randomBytes, createHash } from "crypto";

export interface IStorage {
  getDocumentsByUserId(userId: string): Promise<DocumentDB[]>;
  getDocumentById(id: string): Promise<DocumentDB | undefined>;
  getDocumentByShareId(shareId: string): Promise<DocumentDB | undefined>;
  createDocument(doc: InsertDocument): Promise<DocumentDB>;
  updateDocument(id: string, data: Partial<InsertDocument>): Promise<DocumentDB | undefined>;
  deleteDocument(id: string): Promise<boolean>;
  incrementViewCount(shareId: string): Promise<void>;
  incrementDownloadCount(shareId: string): Promise<void>;
  recordView(documentId: string, viewerIp: string, country?: string, pageViewed?: number, viewerEmail?: string): Promise<void>;
  recordDownload(documentId: string, viewerIp: string, country?: string, viewerEmail?: string): Promise<void>;
  getDocumentAnalytics(documentId: string, startDate?: Date, endDate?: Date): Promise<{
    totalViews: number;
    uniqueViews: number;
    downloads: number;
    dailyViews: { date: string; views: number }[];
    pageViews: { page: number; views: number }[];
    countries: { country: string; views: number }[];
    recentViews: { email: string | null; date: string; type: string }[];
    recentDownloads: { email: string | null; date: string }[];
  }>;
  // User management
  getAllUsers(): Promise<User[]>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  getUserByAppleId(appleId: string): Promise<User | undefined>;
  getUserByStripeCustomerId(customerId: string): Promise<User | null>;
  createUser(data: Partial<User>): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;
  getUserByReferralCode(code: string): Promise<User | undefined>;
  getReferralsByReferrerId(referrerId: string): Promise<Referral[]>;
  createReferral(referrerId: string, referredUserId: string): Promise<Referral>;
  // Folder management
  getFoldersByUserId(userId: string): Promise<Folder[]>;
  getFolderById(id: string): Promise<Folder | undefined>;
  getFolderByShareId(shareId: string): Promise<Folder | undefined>;
  createFolder(folder: InsertFolder): Promise<Folder>;
  updateFolder(id: string, data: Partial<InsertFolder>): Promise<Folder | undefined>;
  deleteFolder(id: string): Promise<boolean>;
  getDocumentsByFolderId(folderId: string): Promise<DocumentDB[]>;
  // Signature records
  getSignatureRecord(shareId: string, signerEmail: string): Promise<SignatureRecord | undefined>;
  getSignatureRecordByEnvelopeId(envelopeId: string): Promise<SignatureRecord | undefined>;
  createSignatureRecord(record: InsertSignatureRecord): Promise<SignatureRecord>;
  updateSignatureRecord(id: string, data: Partial<InsertSignatureRecord>): Promise<SignatureRecord | undefined>;
  // Tag management
  getTagsByUserId(userId: string): Promise<Tag[]>;
  getTagById(id: string): Promise<Tag | undefined>;
  createTag(tag: InsertTag): Promise<Tag>;
  updateTag(id: string, data: Partial<InsertTag>): Promise<Tag | undefined>;
  deleteTag(id: string): Promise<boolean>;
  getDocumentTags(documentId: string): Promise<Tag[]>;
  setDocumentTags(documentId: string, tagIds: string[]): Promise<void>;
  toggleDocumentFavorite(id: string, userId: string): Promise<DocumentDB | undefined>;
  toggleFolderFavorite(id: string, userId: string): Promise<Folder | undefined>;
  // Document fields
  getDocumentFields(documentId: string): Promise<DocumentField[]>;
  createDocumentField(field: InsertDocumentField): Promise<DocumentField>;
  updateDocumentField(id: string, data: Partial<InsertDocumentField>): Promise<DocumentField | undefined>;
  deleteDocumentField(id: string): Promise<boolean>;
  deleteDocumentFields(documentId: string): Promise<void>;
  // Field submissions
  getFieldSubmissions(documentId: string): Promise<FieldSubmission[]>;
  createFieldSubmission(submission: InsertFieldSubmission): Promise<FieldSubmission>;
  // NDA acceptances
  createNdaAcceptance(data: InsertNdaAcceptance): Promise<NdaAcceptance>;
  getNdaAcceptancesByDocumentId(documentId: string): Promise<NdaAcceptance[]>;
  getNdaAcceptancesByShareId(shareId: string): Promise<NdaAcceptance[]>;
  // Project Rooms
  getPublicActiveProjectRooms(): Promise<ProjectRoom[]>;
  getPublicActiveMaRooms(): Promise<ProjectRoom[]>;
  getProjectRoomsByUserId(userId: string): Promise<ProjectRoom[]>;
  getProjectRoomById(id: string): Promise<ProjectRoom | undefined>;
  getProjectRoomByShareId(shareId: string): Promise<ProjectRoom | undefined>;
  createProjectRoom(room: InsertProjectRoom): Promise<ProjectRoom>;
  updateProjectRoom(id: string, data: Partial<InsertProjectRoom>): Promise<ProjectRoom | undefined>;
  deleteProjectRoom(id: string): Promise<boolean>;
  // Project Commitments
  getCommitmentsByProjectId(projectRoomId: string): Promise<ProjectCommitment[]>;
  getCommitmentById(id: string): Promise<ProjectCommitment | undefined>;
  createCommitment(commitment: InsertProjectCommitment): Promise<ProjectCommitment>;
  updateCommitment(id: string, data: Partial<InsertProjectCommitment>): Promise<ProjectCommitment | undefined>;
  deleteCommitment(id: string): Promise<boolean>;
  getProjectRoomAnalytics(projectRoomId: string): Promise<{
    totalCommitments: number;
    totalAmount: number;
    commitmentsByStatus: { status: string; count: number; amount: number }[];
  }>;
  createProjectRoomView(view: InsertProjectRoomView): Promise<ProjectRoomView>;
  getProjectRoomViewAnalytics(projectRoomId: string, startDate?: Date, endDate?: Date): Promise<{
    totalViews: number;
    uniqueViews: number;
    dailyViews: { date: string; views: number }[];
    countries: { country: string; views: number }[];
    accessTypes: { type: string; count: number }[];
  }>;
  getTeamMembersByProjectId(projectRoomId: string): Promise<TeamMember[]>;
  createTeamMember(member: InsertTeamMember): Promise<TeamMember>;
  updateTeamMember(id: string, data: Partial<InsertTeamMember>): Promise<TeamMember | undefined>;
  deleteTeamMember(id: string): Promise<boolean>;
  // Project Brokers
  getBrokersByProjectId(projectRoomId: string): Promise<ProjectBroker[]>;
  getBrokerById(id: string): Promise<ProjectBroker | undefined>;
  getBrokerByReferralCode(code: string): Promise<ProjectBroker | undefined>;
  createBroker(broker: InsertProjectBroker & { referralCode: string }): Promise<ProjectBroker>;
  updateBroker(id: string, data: Partial<InsertProjectBroker>): Promise<ProjectBroker | undefined>;
  deleteBroker(id: string): Promise<boolean>;
  createFolderView(view: InsertFolderView): Promise<FolderView>;
  getFolderAnalytics(folderId: string, startDate?: Date, endDate?: Date): Promise<{
    totalViews: number;
    uniqueViews: number;
    dailyViews: { date: string; views: number }[];
    countries: { country: string; views: number }[];
    accessTypes: { type: string; count: number }[];
  }>;
  // Project Collaborators
  getCollaboratorsByProjectId(projectRoomId: string): Promise<ProjectCollaborator[]>;
  getCollaboratorByProjectAndUser(projectRoomId: string, userId: string): Promise<ProjectCollaborator | undefined>;
  getProjectRoomsByCollaboratorId(userId: string): Promise<ProjectRoom[]>;
  createCollaborator(collaborator: InsertProjectCollaborator): Promise<ProjectCollaborator>;
  deleteCollaborator(id: string): Promise<boolean>;
  getMaOffersByProjectId(projectRoomId: string): Promise<MaOffer[]>;
  createMaOffer(offer: InsertMaOffer & { brokerId?: string | null; brokerCode?: string | null }): Promise<MaOffer>;
  updateMaOfferStatus(offerId: string, status: string): Promise<MaOffer | undefined>;
  getMaOfferById(offerId: string): Promise<MaOffer | undefined>;
}

function generateShareId(): string {
  return randomBytes(8).toString("base64url");
}

class DatabaseStorage implements IStorage {
  async getDocumentsByUserId(userId: string): Promise<DocumentDB[]> {
    return db
      .select()
      .from(documents)
      .where(eq(documents.userId, userId))
      .orderBy(desc(documents.createdAt));
  }

  async getDocumentById(id: string): Promise<DocumentDB | undefined> {
    const [doc] = await db.select().from(documents).where(eq(documents.id, id));
    return doc;
  }

  async getDocumentByShareId(shareId: string): Promise<DocumentDB | undefined> {
    const [doc] = await db.select().from(documents).where(eq(documents.shareId, shareId));
    return doc;
  }

  async createDocument(doc: InsertDocument): Promise<DocumentDB> {
    const shareId = doc.shareId || generateShareId();
    const [newDoc] = await db
      .insert(documents)
      .values({ ...doc, shareId })
      .returning();
    return newDoc;
  }

  async updateDocument(id: string, data: Partial<InsertDocument>): Promise<DocumentDB | undefined> {
    const [updatedDoc] = await db
      .update(documents)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(documents.id, id))
      .returning();
    return updatedDoc;
  }

  async deleteDocument(id: string): Promise<boolean> {
    await db.delete(documentViews).where(eq(documentViews.documentId, id));
    await db.delete(documentDownloads).where(eq(documentDownloads.documentId, id));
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

  async recordView(documentId: string, viewerIp: string, country?: string, pageViewed?: number, viewerEmail?: string): Promise<void> {
    const hashedIp = createHash('sha256').update(viewerIp).digest('hex').substring(0, 16);
    
    await db.insert(documentViews).values({
      documentId,
      viewerIp: hashedIp,
      viewerEmail: viewerEmail || null,
      country: country || null,
      pageViewed: pageViewed || null,
    });

    const existingView = await db
      .select()
      .from(documentViews)
      .where(and(
        eq(documentViews.documentId, documentId),
        eq(documentViews.viewerIp, hashedIp)
      ))
      .limit(2);
    
    if (existingView.length === 1) {
      const doc = await this.getDocumentById(documentId);
      if (doc) {
        await db
          .update(documents)
          .set({ uniqueViewCount: doc.uniqueViewCount + 1 })
          .where(eq(documents.id, documentId));
      }
    }
  }

  async recordDownload(documentId: string, viewerIp: string, country?: string, viewerEmail?: string): Promise<void> {
    const hashedIp = createHash('sha256').update(viewerIp).digest('hex').substring(0, 16);
    
    await db.insert(documentDownloads).values({
      documentId,
      viewerIp: hashedIp,
      viewerEmail: viewerEmail || null,
      country: country || null,
    });
  }

  async getDocumentAnalytics(documentId: string, startDate?: Date, endDate?: Date): Promise<{
    totalViews: number;
    uniqueViews: number;
    downloads: number;
    dailyViews: { date: string; views: number }[];
    pageViews: { page: number; views: number }[];
    countries: { country: string; views: number }[];
    recentViews: { email: string | null; date: string; type: string }[];
    recentDownloads: { email: string | null; date: string }[];
  }> {
    const doc = await this.getDocumentById(documentId);
    if (!doc) {
      return { totalViews: 0, uniqueViews: 0, downloads: 0, dailyViews: [], pageViews: [], countries: [], recentViews: [], recentDownloads: [] };
    }

    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate || new Date();

    const views = await db
      .select()
      .from(documentViews)
      .where(and(
        eq(documentViews.documentId, documentId),
        gte(documentViews.createdAt, start),
        lte(documentViews.createdAt, end)
      ));

    const downloads = await db
      .select()
      .from(documentDownloads)
      .where(and(
        eq(documentDownloads.documentId, documentId),
        gte(documentDownloads.createdAt, start),
        lte(documentDownloads.createdAt, end)
      ));

    const dailyMap = new Map<string, number>();
    const pageMap = new Map<number, number>();
    const countryMap = new Map<string, number>();
    const uniqueIps = new Set<string>();

    views.forEach(v => {
      uniqueIps.add(v.viewerIp);
      
      const dateStr = v.createdAt?.toISOString().split('T')[0] || '';
      dailyMap.set(dateStr, (dailyMap.get(dateStr) || 0) + 1);
      
      if (v.pageViewed) {
        pageMap.set(v.pageViewed, (pageMap.get(v.pageViewed) || 0) + 1);
      }
      
      if (v.country) {
        countryMap.set(v.country, (countryMap.get(v.country) || 0) + 1);
      }
    });

    const recentViews = views
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, 50)
      .map(v => ({
        email: v.viewerEmail,
        date: v.createdAt?.toISOString() || '',
        type: 'view' as const,
      }));

    const recentDownloads = downloads
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, 50)
      .map(d => ({
        email: d.viewerEmail,
        date: d.createdAt?.toISOString() || '',
      }));

    return {
      totalViews: doc.viewCount,
      uniqueViews: doc.uniqueViewCount,
      downloads: doc.downloadCount,
      dailyViews: Array.from(dailyMap.entries()).map(([date, views]) => ({ date, views })).sort((a, b) => a.date.localeCompare(b.date)),
      pageViews: Array.from(pageMap.entries()).map(([page, views]) => ({ page, views })).sort((a, b) => a.page - b.page),
      countries: Array.from(countryMap.entries()).map(([country, views]) => ({ country, views })).sort((a, b) => b.views - a.views),
      recentViews,
      recentDownloads,
    };
  }

  // User management methods
  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.googleId, googleId));
    return user;
  }

  async getUserByAppleId(appleId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.appleId, appleId));
    return user;
  }

  async getUserByStripeCustomerId(customerId: string): Promise<User | null> {
    const [user] = await db.select().from(users).where(eq(users.stripeCustomerId, customerId)).limit(1);
    return user || null;
  }

  async createUser(data: Partial<User>): Promise<User> {
    const referralCode = randomBytes(4).toString("hex");
    const trialData = {
      ...data,
      referralCode,
      subscriptionStatus: data.subscriptionStatus || "trial",
      subscriptionExpiresAt: data.subscriptionExpiresAt || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    };
    const [newUser] = await db.insert(users).values(trialData as any).returning();
    return newUser;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }

  async deleteUser(id: string): Promise<boolean> {
    await db.delete(documents).where(eq(documents.userId, id));
    await db.delete(folders).where(eq(folders.userId, id));
    await db.delete(tags).where(eq(tags.userId, id));
    await db.delete(projectRooms).where(eq(projectRooms.userId, id));
    const [deleted] = await db.delete(users).where(eq(users.id, id)).returning();
    return !!deleted;
  }

  async getUserByReferralCode(code: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.referralCode, code));
    return user;
  }

  async getReferralsByReferrerId(referrerId: string): Promise<Referral[]> {
    return db.select().from(referrals).where(eq(referrals.referrerId, referrerId));
  }

  async createReferral(referrerId: string, referredUserId: string): Promise<Referral> {
    const [ref] = await db.insert(referrals).values({ referrerId, referredUserId }).returning();
    return ref;
  }

  // Folder management methods
  async getFoldersByUserId(userId: string): Promise<Folder[]> {
    return db
      .select()
      .from(folders)
      .where(eq(folders.userId, userId))
      .orderBy(desc(folders.createdAt));
  }

  async getFolderById(id: string): Promise<Folder | undefined> {
    const [folder] = await db.select().from(folders).where(eq(folders.id, id));
    return folder;
  }

  async getFolderByShareId(shareId: string): Promise<Folder | undefined> {
    const [folder] = await db.select().from(folders).where(eq(folders.shareId, shareId));
    return folder;
  }

  async createFolder(folder: InsertFolder): Promise<Folder> {
    const shareId = generateShareId();
    const [newFolder] = await db
      .insert(folders)
      .values({ ...folder, shareId })
      .returning();
    return newFolder;
  }

  async updateFolder(id: string, data: Partial<InsertFolder>): Promise<Folder | undefined> {
    const [updatedFolder] = await db
      .update(folders)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(folders.id, id))
      .returning();
    return updatedFolder;
  }

  async deleteFolder(id: string): Promise<boolean> {
    // First, update documents to remove folder reference
    await db.update(documents).set({ folderId: null }).where(eq(documents.folderId, id));
    // Then delete the folder
    const result = await db.delete(folders).where(eq(folders.id, id)).returning();
    return result.length > 0;
  }

  async getDocumentsByFolderId(folderId: string): Promise<DocumentDB[]> {
    return db
      .select()
      .from(documents)
      .where(eq(documents.folderId, folderId))
      .orderBy(desc(documents.createdAt));
  }

  async getSignatureRecord(shareId: string, signerEmail: string): Promise<SignatureRecord | undefined> {
    const [record] = await db
      .select()
      .from(signatureRecords)
      .where(and(
        eq(signatureRecords.shareId, shareId),
        eq(signatureRecords.signerEmail, signerEmail),
        eq(signatureRecords.status, "completed")
      ));
    return record;
  }

  async getSignatureRecordByEnvelopeId(envelopeId: string): Promise<SignatureRecord | undefined> {
    const [record] = await db
      .select()
      .from(signatureRecords)
      .where(eq(signatureRecords.envelopeId, envelopeId));
    return record;
  }

  async createSignatureRecord(record: InsertSignatureRecord): Promise<SignatureRecord> {
    const [newRecord] = await db
      .insert(signatureRecords)
      .values(record)
      .returning();
    return newRecord;
  }

  async updateSignatureRecord(id: string, data: Partial<InsertSignatureRecord>): Promise<SignatureRecord | undefined> {
    const [updatedRecord] = await db
      .update(signatureRecords)
      .set(data)
      .where(eq(signatureRecords.id, id))
      .returning();
    return updatedRecord;
  }

  async getTagsByUserId(userId: string): Promise<Tag[]> {
    return db
      .select()
      .from(tags)
      .where(eq(tags.userId, userId))
      .orderBy(tags.name);
  }

  async getTagById(id: string): Promise<Tag | undefined> {
    const [tag] = await db.select().from(tags).where(eq(tags.id, id));
    return tag;
  }

  async createTag(tag: InsertTag): Promise<Tag> {
    const [newTag] = await db.insert(tags).values(tag).returning();
    return newTag;
  }

  async updateTag(id: string, data: Partial<InsertTag>): Promise<Tag | undefined> {
    const [updatedTag] = await db
      .update(tags)
      .set(data)
      .where(eq(tags.id, id))
      .returning();
    return updatedTag;
  }

  async deleteTag(id: string): Promise<boolean> {
    const result = await db.delete(tags).where(eq(tags.id, id)).returning();
    return result.length > 0;
  }

  async getDocumentTags(documentId: string): Promise<Tag[]> {
    const rows = await db
      .select({ tag: tags })
      .from(documentTags)
      .innerJoin(tags, eq(documentTags.tagId, tags.id))
      .where(eq(documentTags.documentId, documentId));
    return rows.map(r => r.tag);
  }

  async setDocumentTags(documentId: string, tagIds: string[]): Promise<void> {
    await db.delete(documentTags).where(eq(documentTags.documentId, documentId));
    if (tagIds.length > 0) {
      await db.insert(documentTags).values(
        tagIds.map(tagId => ({ documentId, tagId }))
      );
    }
  }

  async toggleDocumentFavorite(id: string, userId: string): Promise<DocumentDB | undefined> {
    const doc = await this.getDocumentById(id);
    if (!doc || doc.userId !== userId) return undefined;
    const [updated] = await db
      .update(documents)
      .set({ isFavorite: !doc.isFavorite })
      .where(eq(documents.id, id))
      .returning();
    return updated;
  }

  async toggleFolderFavorite(id: string, userId: string): Promise<Folder | undefined> {
    const folder = await this.getFolderById(id);
    if (!folder || folder.userId !== userId) return undefined;
    const [updated] = await db
      .update(folders)
      .set({ isFavorite: !folder.isFavorite })
      .where(eq(folders.id, id))
      .returning();
    return updated;
  }

  async getDocumentFields(documentId: string): Promise<DocumentField[]> {
    return db.select().from(documentFields).where(eq(documentFields.documentId, documentId)).orderBy(documentFields.sortOrder);
  }

  async createDocumentField(field: InsertDocumentField): Promise<DocumentField> {
    const [newField] = await db.insert(documentFields).values(field).returning();
    return newField;
  }

  async updateDocumentField(id: string, data: Partial<InsertDocumentField>): Promise<DocumentField | undefined> {
    const [updated] = await db.update(documentFields).set(data).where(eq(documentFields.id, id)).returning();
    return updated;
  }

  async deleteDocumentField(id: string): Promise<boolean> {
    const result = await db.delete(documentFields).where(eq(documentFields.id, id)).returning();
    return result.length > 0;
  }

  async deleteDocumentFields(documentId: string): Promise<void> {
    await db.delete(documentFields).where(eq(documentFields.documentId, documentId));
  }

  async getFieldSubmissions(documentId: string): Promise<FieldSubmission[]> {
    return db.select().from(fieldSubmissions).where(eq(fieldSubmissions.documentId, documentId)).orderBy(desc(fieldSubmissions.submittedAt));
  }

  async createFieldSubmission(submission: InsertFieldSubmission): Promise<FieldSubmission> {
    const [newSubmission] = await db.insert(fieldSubmissions).values(submission).returning();
    return newSubmission;
  }

  async createNdaAcceptance(data: InsertNdaAcceptance): Promise<NdaAcceptance> {
    const [record] = await db.insert(ndaAcceptances).values(data).returning();
    return record;
  }

  async getNdaAcceptancesByDocumentId(documentId: string): Promise<NdaAcceptance[]> {
    return db.select().from(ndaAcceptances).where(eq(ndaAcceptances.documentId, documentId)).orderBy(desc(ndaAcceptances.createdAt));
  }

  async getNdaAcceptancesByShareId(shareId: string): Promise<NdaAcceptance[]> {
    return db.select().from(ndaAcceptances).where(eq(ndaAcceptances.shareId, shareId)).orderBy(desc(ndaAcceptances.createdAt));
  }

  // Project Room methods
  async getPublicActiveProjectRooms(): Promise<ProjectRoom[]> {
    return db.select().from(projectRooms)
      .where(and(
        eq(projectRooms.status, "active"),
        eq(projectRooms.projectType, "funding"),
        eq(projectRooms.showInMarketplace, true),
      ))
      .orderBy(desc(projectRooms.createdAt));
  }

  async getPublicActiveMaRooms(): Promise<ProjectRoom[]> {
    return db.select().from(projectRooms)
      .where(and(
        eq(projectRooms.status, "active"),
        eq(projectRooms.projectType, "ma"),
        eq(projectRooms.showInMarketplace, true),
      ))
      .orderBy(desc(projectRooms.createdAt));
  }

  async getProjectRoomsByUserId(userId: string): Promise<ProjectRoom[]> {
    return db.select().from(projectRooms).where(eq(projectRooms.userId, userId)).orderBy(desc(projectRooms.createdAt));
  }

  async getProjectRoomById(id: string): Promise<ProjectRoom | undefined> {
    const [room] = await db.select().from(projectRooms).where(eq(projectRooms.id, id));
    return room;
  }

  async getProjectRoomByShareId(shareId: string): Promise<ProjectRoom | undefined> {
    const [room] = await db.select().from(projectRooms).where(eq(projectRooms.shareId, shareId));
    if (room) return room;
    const [bySlug] = await db.select().from(projectRooms).where(eq(projectRooms.customSlug, shareId));
    return bySlug;
  }

  async createProjectRoom(room: InsertProjectRoom): Promise<ProjectRoom> {
    const shareId = randomBytes(8).toString("base64url");
    const [newRoom] = await db.insert(projectRooms).values({ ...room, shareId }).returning();
    return newRoom;
  }

  async updateProjectRoom(id: string, data: Partial<InsertProjectRoom>): Promise<ProjectRoom | undefined> {
    const [updated] = await db.update(projectRooms).set({ ...data, updatedAt: new Date() }).where(eq(projectRooms.id, id)).returning();
    return updated;
  }

  async deleteProjectRoom(id: string): Promise<boolean> {
    const result = await db.delete(projectRooms).where(eq(projectRooms.id, id)).returning();
    return result.length > 0;
  }

  // Project Commitment methods
  async getCommitmentsByProjectId(projectRoomId: string): Promise<ProjectCommitment[]> {
    return db.select().from(projectCommitments).where(eq(projectCommitments.projectRoomId, projectRoomId)).orderBy(desc(projectCommitments.createdAt));
  }

  async getCommitmentById(id: string): Promise<ProjectCommitment | undefined> {
    const [commitment] = await db.select().from(projectCommitments).where(eq(projectCommitments.id, id));
    return commitment;
  }

  async createCommitment(commitment: InsertProjectCommitment): Promise<ProjectCommitment> {
    const [newCommitment] = await db.insert(projectCommitments).values(commitment).returning();
    return newCommitment;
  }

  async updateCommitment(id: string, data: Partial<InsertProjectCommitment>): Promise<ProjectCommitment | undefined> {
    const [updated] = await db.update(projectCommitments).set({ ...data, updatedAt: new Date() }).where(eq(projectCommitments.id, id)).returning();
    return updated;
  }

  async deleteCommitment(id: string): Promise<boolean> {
    const result = await db.delete(projectCommitments).where(eq(projectCommitments.id, id)).returning();
    return result.length > 0;
  }

  async getProjectRoomAnalytics(projectRoomId: string): Promise<{
    totalCommitments: number;
    totalAmount: number;
    commitmentsByStatus: { status: string; count: number; amount: number }[];
  }> {
    const commitments = await this.getCommitmentsByProjectId(projectRoomId);
    const activeCommitments = commitments.filter(c => c.status !== "cancelled");
    const statusMap = new Map<string, { count: number; amount: number }>();
    let totalAmount = 0;
    
    activeCommitments.forEach(c => {
      totalAmount += c.amount;
      const existing = statusMap.get(c.status) || { count: 0, amount: 0 };
      statusMap.set(c.status, { count: existing.count + 1, amount: existing.amount + c.amount });
    });

    return {
      totalCommitments: activeCommitments.length,
      totalAmount,
      commitmentsByStatus: Array.from(statusMap.entries()).map(([status, data]) => ({ status, ...data })),
    };
  }

  async createProjectRoomView(view: InsertProjectRoomView): Promise<ProjectRoomView> {
    const [created] = await db.insert(projectRoomViews).values(view).returning();
    return created;
  }

  async getProjectRoomViewAnalytics(projectRoomId: string, startDate?: Date, endDate?: Date): Promise<{
    totalViews: number;
    uniqueViews: number;
    dailyViews: { date: string; views: number }[];
    countries: { country: string; views: number }[];
    accessTypes: { type: string; count: number }[];
  }> {
    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const conditions: any[] = [
      eq(projectRoomViews.projectRoomId, projectRoomId),
      gte(projectRoomViews.createdAt, start)
    ];

    if (endDate) {
      conditions.push(lte(projectRoomViews.createdAt, endDate));
    }

    const views = await db
      .select()
      .from(projectRoomViews)
      .where(and(...conditions));

    const dailyMap = new Map<string, number>();
    const countryMap = new Map<string, number>();
    const accessTypeMap = new Map<string, number>();
    const uniqueIps = new Set<string>();

    views.forEach(v => {
      uniqueIps.add(v.viewerIp);

      const dateStr = v.createdAt?.toISOString().split('T')[0] || '';
      dailyMap.set(dateStr, (dailyMap.get(dateStr) || 0) + 1);

      if (v.country) {
        countryMap.set(v.country, (countryMap.get(v.country) || 0) + 1);
      }

      if (v.accessType) {
        accessTypeMap.set(v.accessType, (accessTypeMap.get(v.accessType) || 0) + 1);
      }
    });

    return {
      totalViews: views.length,
      uniqueViews: uniqueIps.size,
      dailyViews: Array.from(dailyMap.entries()).map(([date, views]) => ({ date, views })).sort((a, b) => a.date.localeCompare(b.date)),
      countries: Array.from(countryMap.entries()).map(([country, views]) => ({ country, views })).sort((a, b) => b.views - a.views),
      accessTypes: Array.from(accessTypeMap.entries()).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
    };
  }

  async getTeamMembersByProjectId(projectRoomId: string): Promise<TeamMember[]> {
    return db.select().from(teamMembersTable).where(eq(teamMembersTable.projectRoomId, projectRoomId)).orderBy(teamMembersTable.sortOrder);
  }

  async createTeamMember(member: InsertTeamMember): Promise<TeamMember> {
    const [created] = await db.insert(teamMembersTable).values(member).returning();
    return created;
  }

  async updateTeamMember(id: string, data: Partial<InsertTeamMember>): Promise<TeamMember | undefined> {
    const [updated] = await db.update(teamMembersTable).set(data).where(eq(teamMembersTable.id, id)).returning();
    return updated;
  }

  async deleteTeamMember(id: string): Promise<boolean> {
    const result = await db.delete(teamMembersTable).where(eq(teamMembersTable.id, id)).returning();
    return result.length > 0;
  }

  async createFolderView(view: InsertFolderView): Promise<FolderView> {
    const hashedIp = createHash('sha256').update(view.viewerIp).digest('hex').substring(0, 16);
    const [record] = await db.insert(folderViews).values({ ...view, viewerIp: hashedIp }).returning();

    const existingViews = await db
      .select()
      .from(folderViews)
      .where(and(
        eq(folderViews.folderId, view.folderId),
        eq(folderViews.viewerIp, hashedIp)
      ))
      .limit(2);

    const folder = await this.getFolderById(view.folderId);
    if (folder) {
      const updates: any = { viewCount: folder.viewCount + 1 };
      if (existingViews.length === 1) {
        updates.uniqueViewCount = folder.uniqueViewCount + 1;
      }
      await db.update(folders).set(updates).where(eq(folders.id, view.folderId));
    }

    return record;
  }

  async getFolderAnalytics(folderId: string, startDate?: Date, endDate?: Date): Promise<{
    totalViews: number;
    uniqueViews: number;
    dailyViews: { date: string; views: number }[];
    countries: { country: string; views: number }[];
    accessTypes: { type: string; count: number }[];
  }> {
    const folder = await this.getFolderById(folderId);
    if (!folder) {
      return { totalViews: 0, uniqueViews: 0, dailyViews: [], countries: [], accessTypes: [] };
    }

    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const conditions: any[] = [
      eq(folderViews.folderId, folderId),
      gte(folderViews.createdAt, start)
    ];

    if (endDate) {
      conditions.push(lte(folderViews.createdAt, endDate));
    }

    const views = await db
      .select()
      .from(folderViews)
      .where(and(...conditions));

    const dailyMap = new Map<string, number>();
    const countryMap = new Map<string, number>();
    const accessTypeMap = new Map<string, number>();
    const uniqueIps = new Set<string>();

    views.forEach(v => {
      uniqueIps.add(v.viewerIp);

      const dateStr = v.createdAt?.toISOString().split('T')[0] || '';
      dailyMap.set(dateStr, (dailyMap.get(dateStr) || 0) + 1);

      if (v.country) {
        countryMap.set(v.country, (countryMap.get(v.country) || 0) + 1);
      }

      if (v.accessType) {
        accessTypeMap.set(v.accessType, (accessTypeMap.get(v.accessType) || 0) + 1);
      }
    });

    return {
      totalViews: folder.viewCount,
      uniqueViews: folder.uniqueViewCount,
      dailyViews: Array.from(dailyMap.entries()).map(([date, views]) => ({ date, views })).sort((a, b) => a.date.localeCompare(b.date)),
      countries: Array.from(countryMap.entries()).map(([country, views]) => ({ country, views })).sort((a, b) => b.views - a.views),
      accessTypes: Array.from(accessTypeMap.entries()).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
    };
  }

  async getBrokersByProjectId(projectRoomId: string): Promise<ProjectBroker[]> {
    return db.select().from(projectBrokers).where(eq(projectBrokers.projectRoomId, projectRoomId)).orderBy(desc(projectBrokers.createdAt));
  }

  async getBrokerById(id: string): Promise<ProjectBroker | undefined> {
    const [broker] = await db.select().from(projectBrokers).where(eq(projectBrokers.id, id));
    return broker;
  }

  async getBrokerByReferralCode(code: string): Promise<ProjectBroker | undefined> {
    const [broker] = await db.select().from(projectBrokers).where(eq(projectBrokers.referralCode, code));
    return broker;
  }

  async createBroker(broker: InsertProjectBroker & { referralCode: string }): Promise<ProjectBroker> {
    const [created] = await db.insert(projectBrokers).values(broker).returning();
    return created;
  }

  async updateBroker(id: string, data: Partial<InsertProjectBroker>): Promise<ProjectBroker | undefined> {
    const [updated] = await db.update(projectBrokers).set(data).where(eq(projectBrokers.id, id)).returning();
    return updated;
  }

  async deleteBroker(id: string): Promise<boolean> {
    const result = await db.delete(projectBrokers).where(eq(projectBrokers.id, id)).returning();
    return result.length > 0;
  }

  async getCollaboratorsByProjectId(projectRoomId: string): Promise<ProjectCollaborator[]> {
    return db.select().from(projectCollaborators).where(eq(projectCollaborators.projectRoomId, projectRoomId)).orderBy(desc(projectCollaborators.createdAt));
  }

  async getCollaboratorByProjectAndUser(projectRoomId: string, userId: string): Promise<ProjectCollaborator | undefined> {
    const [collaborator] = await db.select().from(projectCollaborators).where(and(eq(projectCollaborators.projectRoomId, projectRoomId), eq(projectCollaborators.userId, userId)));
    return collaborator;
  }

  async getProjectRoomsByCollaboratorId(userId: string): Promise<ProjectRoom[]> {
    const rows = await db.select({ projectRoom: projectRooms }).from(projectCollaborators).innerJoin(projectRooms, eq(projectCollaborators.projectRoomId, projectRooms.id)).where(eq(projectCollaborators.userId, userId)).orderBy(desc(projectRooms.createdAt));
    return rows.map(r => r.projectRoom);
  }

  async createCollaborator(collaborator: InsertProjectCollaborator): Promise<ProjectCollaborator> {
    const [created] = await db.insert(projectCollaborators).values(collaborator).returning();
    return created;
  }

  async deleteCollaborator(id: string): Promise<boolean> {
    const result = await db.delete(projectCollaborators).where(eq(projectCollaborators.id, id)).returning();
    return result.length > 0;
  }

  async getMaOffersByProjectId(projectRoomId: string): Promise<MaOffer[]> {
    return db.select().from(maOffers).where(eq(maOffers.projectRoomId, projectRoomId)).orderBy(desc(maOffers.createdAt));
  }

  async createMaOffer(offer: InsertMaOffer & { brokerId?: string | null; brokerCode?: string | null }): Promise<MaOffer> {
    const [created] = await db.insert(maOffers).values({
      ...offer,
      brokerId: offer.brokerId || null,
      brokerCode: offer.brokerCode || null,
    }).returning();
    return created;
  }

  async updateMaOfferStatus(offerId: string, status: string): Promise<MaOffer | undefined> {
    const [updated] = await db.update(maOffers).set({ status, updatedAt: new Date() }).where(eq(maOffers.id, offerId)).returning();
    return updated;
  }

  async getMaOfferById(offerId: string): Promise<MaOffer | undefined> {
    const [offer] = await db.select().from(maOffers).where(eq(maOffers.id, offerId));
    return offer;
  }
}

export const storage = new DatabaseStorage();
