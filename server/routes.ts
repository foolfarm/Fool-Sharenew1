import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, registerAuthRoutes, hashPassword, comparePasswords } from "./auth";
import { 
  registerObjectStorageRoutes, 
  ObjectStorageService, 
  ObjectNotFoundError 
} from "./replit_integrations/object_storage";
import { sendDocumentInvitation, sendFolderInvitation, sendContactForm, sendCommitmentConfirmation, sendNewsletter } from "./sendgrid";
import { insertDocumentSchema, signatureRecords, ndaTokens, ndaAcceptances, accessTokens as accessTokensTable, insertProjectRoomSchema, insertProjectCommitmentSchema, projectCommitments, projectBrokers, insertProjectBrokerSchema, projectCollaborators, insertProjectCollaboratorSchema } from "@shared/schema";
import { z } from "zod";
import crypto, { randomUUID } from "crypto";
import Stripe from "stripe";
import { signatureApiService } from "./signatureapi";
import { convertToPdf, isConvertibleType } from "./pdf-converter";
import { extractTextFromPdf } from "./pdf-text-extractor";
import OpenAI from "openai";
import { objectStorageClient } from "./replit_integrations/object_storage/objectStorage";
import { db } from "./db";
import { cache, CACHE_TTL, CACHE_KEYS } from "./cache";
import { eq, and, gt, desc, isNull, isNotNull, inArray, sql } from "drizzle-orm";
import { users } from "@shared/models/auth";
import { documents, folders, projectRooms, projectBookmarks, votingRooms, votes } from "@shared/schema";
import rateLimit from "express-rate-limit";

const passwordVerifyRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: { message: "Troppi tentativi di accesso. Riprova tra 15 minuti." },
  standardHeaders: true,
  legacyHeaders: false,
});

const invitationRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  message: { message: "Limite invii raggiunto. Riprova più tardi." },
  standardHeaders: true,
  legacyHeaders: false,
});

const objectStorageService = new ObjectStorageService();

async function hashAccessPasswordIfPresent(data: Record<string, any>): Promise<Record<string, any>> {
  if (data.accessPassword && typeof data.accessPassword === "string" && data.accessPassword.length > 0) {
    data.accessPassword = await hashPassword(data.accessPassword);
  }
  return data;
}

function isHashedPassword(storedPassword: string): boolean {
  const parts = storedPassword.split(".");
  return parts.length === 2 && parts[0].length === 128 && /^[0-9a-f]+$/.test(parts[0]);
}

async function verifyAccessPassword(
  supplied: string,
  stored: string,
  rehashCallback?: (newHash: string) => Promise<void>
): Promise<boolean> {
  if (isHashedPassword(stored)) {
    return comparePasswords(supplied, stored);
  }
  if (supplied === stored) {
    if (rehashCallback) {
      const hashed = await hashPassword(supplied);
      await rehashCallback(hashed).catch(err => console.error("Error rehashing access password:", err));
    }
    return true;
  }
  return false;
}

function stripAccessPassword<T extends Record<string, any>>(obj: T): Omit<T, 'accessPassword'> {
  if (!obj) return obj;
  const { accessPassword, ...rest } = obj;
  return rest as Omit<T, 'accessPassword'>;
}

function getCountryFromRequest(req: any): string | null {
  return (req.headers["cf-ipcountry"] as string) ||
    (req.headers["x-vercel-ip-country"] as string) ||
    (req.headers["x-country"] as string) ||
    (req.headers["x-appengine-country"] as string) ||
    null;
}

const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

const STORAGE_LIMITS: Record<string, number> = {
  free: 10 * 1024 * 1024,
  default: 100 * 1024 * 1024,
  plus: 250 * 1024 * 1024,
  business: 1024 * 1024 * 1024,
};

const STORAGE_TIER_NAMES: Record<string, string> = {
  free: "10 MB",
  default: "100 MB",
  plus: "250 MB",
  business: "1 GB",
};

function checkIsPro(user: any): boolean {
  const isTrialActive = user?.subscriptionStatus === "trial" && user?.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) > new Date();
  return user?.subscriptionStatus === "premium" || user?.subscriptionStatus === "project_room" || isTrialActive;
}

function getUserStorageLimit(user: any): number {
  if (!checkIsPro(user)) {
    return STORAGE_LIMITS.free;
  }
  const tier = user?.storageTier || "default";
  return STORAGE_LIMITS[tier] || STORAGE_LIMITS.default;
}

const isAdmin = async (req: any, res: any, next: any) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const user = await storage.getUserById(req.user.id);
  if (!user || user.isAdmin !== "true") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

async function generateNdaToken(shareId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await db.insert(ndaTokens).values({ token, shareId, expiresAt });
  return token;
}

async function verifyNdaToken(token: string | undefined, shareId: string): Promise<boolean> {
  if (!token) return false;
  const [record] = await db.select().from(ndaTokens).where(
    and(
      eq(ndaTokens.token, token),
      eq(ndaTokens.shareId, shareId),
      gt(ndaTokens.expiresAt, new Date())
    )
  ).limit(1);
  if (!record) return false;
  return true;
}

// Helper to normalize document response with boolean allowEmbedding
function normalizeDocumentResponse(doc: any) {
  if (!doc) return doc;
  const { accessPassword, ...rest } = doc;
  return {
    ...rest,
    allowEmbedding: doc.allowEmbedding === "any" || doc.allowEmbedding === true,
    hasAccessPassword: !!accessPassword,
  };
}

async function generateAccessToken(shareId: string, type: "private" | "limited", email?: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await db.insert(accessTokensTable).values({ token, shareId, type, email: email || null, expiresAt });
  return token;
}

async function verifyAccessToken(token: string | undefined, shareId: string, type: string): Promise<boolean> {
  if (!token) return false;
  const [record] = await db.select().from(accessTokensTable).where(
    and(
      eq(accessTokensTable.token, token),
      eq(accessTokensTable.shareId, shareId),
      eq(accessTokensTable.type, type),
      gt(accessTokensTable.expiresAt, new Date())
    )
  ).limit(1);
  if (!record) return false;
  return true;
}

// Helper to get effective settings for a document (considering folder inheritance)
interface EffectiveSettings {
  visibility: string;
  accessPassword: string | null;
  allowedEmails: string[] | null;
  allowDownload: boolean;
  allowPrint: boolean;
  allowIndexing: boolean;
  allowCopying: boolean;
  allowEmbedding: boolean;
  requiresNda: boolean;
  requiresSignature: boolean;
  ndaText: string | null;
  ndaDocumentPath: string | null;
  signatureFields: string | null;
}

async function getEffectiveSettings(doc: any): Promise<EffectiveSettings> {
  const docAllowEmbedding = typeof doc.allowEmbedding === 'string' 
    ? doc.allowEmbedding === 'any' 
    : doc.allowEmbedding ?? false;

  // Document's own settings always take priority for feature toggles
  const docSettings: EffectiveSettings = {
    visibility: doc.visibility,
    accessPassword: doc.accessPassword,
    allowedEmails: doc.allowedEmails,
    allowDownload: doc.allowDownload,
    allowPrint: doc.allowPrint,
    allowIndexing: doc.allowIndexing,
    allowCopying: doc.allowCopying,
    allowEmbedding: docAllowEmbedding,
    requiresNda: doc.requiresNda,
    requiresSignature: doc.requiresSignature,
    ndaText: doc.ndaText,
    ndaDocumentPath: doc.ndaDocumentPath,
    signatureFields: doc.signatureFields,
  };

  // If document is in a folder, inherit only access-control settings (visibility, password, emails)
  // Document's own feature toggles (NDA, signature, download, print, etc.) always take priority
  if (doc.folderId) {
    const folder = await storage.getFolderById(doc.folderId);
    if (folder) {
      docSettings.visibility = folder.visibility;
      docSettings.accessPassword = folder.accessPassword;
      docSettings.allowedEmails = folder.allowedEmails;
      // Document's own requiresNda/requiresSignature take priority.
      // Only use folder NDA text/document/signatureFields as fallback content
      // when the document has NDA or signature enabled but lacks its own content.
      if (docSettings.requiresNda && !docSettings.ndaText && folder.ndaText) {
        docSettings.ndaText = folder.ndaText;
      }
      if (docSettings.requiresNda && !docSettings.ndaDocumentPath && folder.ndaDocumentPath) {
        docSettings.ndaDocumentPath = folder.ndaDocumentPath;
      }
      if (docSettings.requiresSignature && !docSettings.signatureFields && folder.signatureFields) {
        docSettings.signatureFields = folder.signatureFields;
      }
    }
  }

  return docSettings;
}

const CSRF_EXEMPT_PATHS = [
  "/api/stripe/webhook",
  "/api/auth/apple/callback",
];

const CSRF_COOKIE_NAME = "csrf_token";
const CSRF_HEADER_NAME = "x-csrf-token";

function ensureCsrfCookie(req: Request, res: Response): string {
  let token = req.cookies?.[CSRF_COOKIE_NAME];
  if (!token) {
    token = crypto.randomBytes(32).toString("hex");
    res.cookie(CSRF_COOKIE_NAME, token, {
      httpOnly: false,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  }
  return token;
}

function csrfProtection(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    ensureCsrfCookie(req, res);
    return next();
  }

  if (!req.path.startsWith("/api")) {
    return next();
  }

  if (CSRF_EXEMPT_PATHS.includes(req.path)) {
    return next();
  }

  const origin = req.get("origin");
  const referer = req.get("referer");
  const host = req.get("host");

  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).json({ message: "Richiesta non autorizzata (CSRF)" });
      }
    } catch {
      return res.status(403).json({ message: "Richiesta non autorizzata (CSRF)" });
    }
  } else if (!origin && referer && host) {
    try {
      const refererHost = new URL(referer).host;
      if (refererHost !== host) {
        return res.status(403).json({ message: "Richiesta non autorizzata (CSRF)" });
      }
    } catch {
      return res.status(403).json({ message: "Richiesta non autorizzata (CSRF)" });
    }
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);
  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ message: "Token CSRF non valido" });
  }

  return next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use(csrfProtection);

  setupAuth(app);
  registerAuthRoutes(app);
  registerObjectStorageRoutes(app);

  app.get("/api/referrals", isAuthenticated, async (req: any, res) => {
    try {
      const user = req.user!;
      const referralsList = await storage.getReferralsByReferrerId(user.id);
      res.json({
        referralCode: user.referralCode,
        freeMonthsEarned: parseInt(user.freeMonthsEarned || "0", 10),
        totalReferrals: referralsList.length,
        maxFreeMonths: 6,
      });
    } catch (error) {
      console.error("Referral stats error:", error);
      res.status(500).json({ message: "Error fetching referral data" });
    }
  });

  app.get("/api/user/storage", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUserById(req.user.id);
      if (!user) return res.status(404).json({ error: "User not found" });
      
      const docs = await storage.getDocumentsByUserId(user.id);
      const usedBytes = docs.reduce((sum, doc) => sum + (doc.fileSize || 0), 0);
      const isPro = checkIsPro(user);
      const limitBytes = getUserStorageLimit(user);
      const effectiveTier = !isPro ? "free" : (user.storageTier || "default");
      
      res.json({
        used: usedBytes,
        limit: limitBytes,
        usedBytes,
        limitBytes,
        tier: effectiveTier,
        tierName: STORAGE_TIER_NAMES[effectiveTier] || STORAGE_TIER_NAMES.free,
        documentCount: docs.length,
        isPro,
      });
    } catch (error) {
      console.error("Error fetching storage info:", error);
      res.status(500).json({ error: "Failed to fetch storage info" });
    }
  });

  app.get("/api/documents", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const docs = await storage.getDocumentsByUserId(userId);
      const docsWithTags = await Promise.all(
        docs.map(async (doc) => {
          const docTags = await storage.getDocumentTags(doc.id);
          return { ...normalizeDocumentResponse(doc), tags: docTags };
        })
      );
      res.json(docsWithTags);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.post("/api/documents", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      
      const user = await storage.getUserById(userId);
      const isPro = checkIsPro(user);
      
      const existingDocs = await storage.getDocumentsByUserId(userId);
      const currentUsage = existingDocs.reduce((sum, doc) => sum + (doc.fileSize || 0), 0);
      const newFileSize = req.body?.fileSize || 0;
      const storageLimit = getUserStorageLimit(user);
      if (currentUsage + newFileSize > storageLimit) {
        const effectiveTier = !isPro ? "free" : (user?.storageTier || "default");
        const tierName = STORAGE_TIER_NAMES[effectiveTier];
        return res.status(413).json({ 
          error: `Hai raggiunto il limite di storage di ${tierName}. Passa a un piano superiore per caricare altri documenti.`, 
          redirectTo: isPro ? "/add-ons" : "/pricing",
          storageFull: true,
        });
      }
      
      const createDocSchema = z.object({
        title: z.string().min(1),
        originalFilename: z.string().min(1),
        objectPath: z.string().min(1),
        fileSize: z.number().positive(),
        mimeType: z.string().default("application/pdf"),
        requiresNda: z.boolean().optional().default(false),
        ndaText: z.string().nullable().optional(),
        folderId: z.string().nullable().optional(),
      });

      const parsed = createDocSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      // Validate folder ownership if folderId is provided
      if (parsed.data.folderId) {
        const folder = await storage.getFolderById(parsed.data.folderId);
        if (!folder) {
          return res.status(404).json({ error: "Folder not found" });
        }
        if (folder.userId !== userId) {
          return res.status(403).json({ error: "You don't have permission to add documents to this folder" });
        }
      }

      const acceptedMimeTypes = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/msword",
      ];
      if (!acceptedMimeTypes.includes(parsed.data.mimeType)) {
        return res.status(400).json({ error: "Formato file non supportato. Formati accettati: PDF, PowerPoint, Excel, Word." });
      }

      let normalizedPath = objectStorageService.normalizeObjectEntityPath(parsed.data.objectPath);
      let finalMimeType = parsed.data.mimeType;

      if (isConvertibleType(parsed.data.mimeType)) {
        try {
          console.log(`[PDF Conversion] Converting ${parsed.data.originalFilename} (${parsed.data.mimeType}) to PDF...`);

          const originalFile = await objectStorageService.getObjectEntityFile(normalizedPath);
          const [downloadBuffer] = await originalFile.download();

          const pdfBuffer = await convertToPdf(Buffer.from(downloadBuffer), parsed.data.mimeType);

          let entityDir = objectStorageService.getPrivateObjectDir();
          if (!entityDir.endsWith("/")) entityDir += "/";
          const pdfObjectId = randomUUID();
          const fullPath = `${entityDir}uploads/${pdfObjectId}`;

          const pathWithSlash = fullPath.startsWith("/") ? fullPath : `/${fullPath}`;
          const pathParts = pathWithSlash.split("/");
          const bucketName = pathParts[1];
          const objectName = pathParts.slice(2).join("/");

          const bucket = objectStorageClient.bucket(bucketName);
          const pdfFile = bucket.file(objectName);
          await pdfFile.save(pdfBuffer, { contentType: "application/pdf" });

          normalizedPath = `/objects/uploads/${pdfObjectId}`;
          finalMimeType = "application/pdf";

          console.log(`[PDF Conversion] Successfully converted and uploaded PDF to ${normalizedPath}`);
        } catch (conversionError) {
          console.error("[PDF Conversion] Failed to convert file to PDF:", conversionError);
          return res.status(500).json({ error: "Failed to convert file to PDF. Please upload a PDF file directly." });
        }
      }

      const createDocData: any = {
        ...parsed.data,
        objectPath: normalizedPath,
        mimeType: finalMimeType,
        userId,
        shareId: "",
        visibility: "standard",
        folderId: parsed.data.folderId || null,
      };

      // For free users, restrict certain features
      if (!isPro) {
        createDocData.requiresNda = false;
        createDocData.requiresSignature = false;
      }

      const doc = await storage.createDocument(createDocData);

      (async () => {
        try {
          const normalizedDocPath = objectStorageService.normalizeObjectEntityPath(normalizedPath);
          const pdfFile = await objectStorageService.getObjectEntityFile(normalizedDocPath);
          const [pdfBuffer] = await pdfFile.download();
          const text = await extractTextFromPdf(Buffer.from(pdfBuffer));
          if (text.trim()) {
            await storage.updateDocument(doc.id, { extractedText: text.substring(0, 50000) });
          }
        } catch (err) {
          console.error("[Text Extraction] Failed for document", doc.id, err);
        }
      })();

      res.status(201).json(normalizeDocumentResponse(doc));
    } catch (error) {
      console.error("Error creating document:", error);
      res.status(500).json({ error: "Failed to create document" });
    }
  });

  app.get("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (doc.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      res.json(normalizeDocumentResponse(doc));
    } catch (error) {
      console.error("Error fetching document:", error);
      res.status(500).json({ error: "Failed to fetch document" });
    }
  });

  app.patch("/api/documents/:id/favorite", isAuthenticated, async (req: any, res) => {
    try {
      const doc = await storage.toggleDocumentFavorite(req.params.id, req.user.id);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      res.json(normalizeDocumentResponse(doc));
    } catch (error) {
      console.error("Error toggling favorite:", error);
      res.status(500).json({ error: "Failed to toggle favorite" });
    }
  });

  app.patch("/api/documents/bulk", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;

      const bulkSchema = z.object({
        ids: z.array(z.string()).min(1).max(100),
        update: z.object({
          folderId: z.string().nullable().optional(),
          visibility: z.enum(["standard", "public", "private", "limited", "link_only"]).optional(),
          requiresNda: z.boolean().optional(),
          ndaText: z.string().nullable().optional(),
        }),
      });

      const parsed = bulkSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      const { ids, update } = parsed.data;

      const user = await storage.getUserById(userId);
      const isPro = checkIsPro(user);

      const sanitizedUpdate: any = { ...update };
      if (!isPro) {
        delete sanitizedUpdate.visibility;
        delete sanitizedUpdate.requiresNda;
        delete sanitizedUpdate.ndaText;
      }

      if (Object.keys(sanitizedUpdate).length === 0) {
        return res.status(403).json({ error: "Piano Free: queste modifiche sono disponibili solo con Premium." });
      }

      if (sanitizedUpdate.folderId !== undefined && sanitizedUpdate.folderId !== null) {
        const folder = await storage.getFolderById(sanitizedUpdate.folderId);
        if (!folder || folder.userId !== userId) {
          return res.status(403).json({ error: "Cartella non trovata o non autorizzata" });
        }
      }

      const results = [];
      for (const id of ids) {
        const doc = await storage.getDocumentById(id);
        if (!doc || doc.userId !== userId) continue;
        const updated = await storage.updateDocument(id, sanitizedUpdate);
        if (updated) results.push(updated);
      }

      res.json({ updated: results.length });
    } catch (error) {
      console.error("Error bulk updating documents:", error);
      res.status(500).json({ error: "Failed to bulk update documents" });
    }
  });

  app.patch("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (doc.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      const updateSchema = z.object({
        title: z.string().min(1).optional(),
        originalFilename: z.string().min(1).optional(),
        folderId: z.string().nullable().optional(),
        visibility: z.enum(["standard", "public", "private", "limited", "link_only"]).optional(),
        accessPassword: z.string().nullable().optional(),
        allowedEmails: z.array(z.string().email()).nullable().optional(),
        requiresNda: z.boolean().optional(),
        requiresSignature: z.boolean().optional(),
        ndaText: z.string().nullable().optional(),
        ndaDocumentPath: z.string().nullable().optional(),
        signatureFields: z.string().nullable().optional(),
        ndaTemplateFields: z.string().nullable().optional(),
        allowDownload: z.boolean().optional(),
        allowPrint: z.boolean().optional(),
        allowIndexing: z.boolean().optional(),
        allowCopying: z.boolean().optional(),
        allowEmbedding: z.union([z.boolean(), z.enum(["any", "none"])]).optional(),
      });

      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      // Validate folder ownership if folderId is being changed
      if (parsed.data.folderId !== undefined && parsed.data.folderId !== null) {
        const folder = await storage.getFolderById(parsed.data.folderId);
        if (!folder) {
          return res.status(404).json({ error: "Folder not found" });
        }
        if (folder.userId !== userId) {
          return res.status(403).json({ error: "You don't have permission to move documents to this folder" });
        }
      }

      // Convert allowEmbedding to text for storage
      const updateData: any = { ...parsed.data };
      
      // Free user restrictions
      const user = await storage.getUserById(userId);
      const isPro = checkIsPro(user);
      if (!isPro) {
        if (updateData.requiresNda === true) delete updateData.requiresNda;
        if (updateData.requiresSignature === true) delete updateData.requiresSignature;
        if (updateData.ndaText !== undefined && updateData.ndaText !== null && updateData.ndaText !== "") delete updateData.ndaText;
        if (updateData.ndaDocumentPath !== undefined && updateData.ndaDocumentPath !== null && updateData.ndaDocumentPath !== "") delete updateData.ndaDocumentPath;
        if (updateData.signatureFields !== undefined && updateData.signatureFields !== null && updateData.signatureFields !== "") delete updateData.signatureFields;
        if (updateData.ndaTemplateFields !== undefined && updateData.ndaTemplateFields !== null && updateData.ndaTemplateFields !== "") delete updateData.ndaTemplateFields;
        delete updateData.visibility;
        delete updateData.accessPassword;
        delete updateData.allowedEmails;
        delete updateData.allowDownload;
        delete updateData.allowPrint;
        delete updateData.allowIndexing;
        delete updateData.allowCopying;
        delete updateData.allowEmbedding;
      }

      if (parsed.data.allowEmbedding !== undefined) {
        if (typeof parsed.data.allowEmbedding === 'boolean') {
          updateData.allowEmbedding = parsed.data.allowEmbedding ? "any" : "none";
        } else {
          updateData.allowEmbedding = parsed.data.allowEmbedding;
        }
      }

      await hashAccessPasswordIfPresent(updateData);
      const updated = await storage.updateDocument(req.params.id, updateData);

      if (updated && updated.visibility === "limited" && updated.allowedEmails?.length) {
        const previousEmails = (doc.allowedEmails || []).map((e: string) => e.toLowerCase().trim());
        const newEmails = updated.allowedEmails.filter(
          (email: string) => !previousEmails.includes(email.toLowerCase().trim())
        );
        
        if (newEmails.length > 0) {
          const senderName = user?.companyName || (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : null) || user?.email;
          const baseUrl = `${req.protocol}://${req.get('host')}`;
          const shareUrl = `${baseUrl}/d/${updated.shareId}`;
          
          Promise.all(
            newEmails.map((email: string) => sendDocumentInvitation(email, updated.title, shareUrl, senderName || undefined))
          ).then(results => {
            const sent = results.filter(Boolean).length;
            console.log(`Auto-sent ${sent}/${newEmails.length} invitations for document ${updated.id}`);
          }).catch(err => {
            console.error("Error auto-sending invitations:", err);
          });
        }
      }

      if (doc.shareId) cache.invalidate(CACHE_KEYS.sharedDocument(doc.shareId));
      res.json(normalizeDocumentResponse(updated));
    } catch (error) {
      console.error("Error updating document:", error);
      res.status(500).json({ error: "Failed to update document" });
    }
  });

  app.patch("/api/documents/:id/replace", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (doc.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      const replaceSchema = z.object({
        objectPath: z.string().min(1),
        originalFilename: z.string().min(1),
        fileSize: z.number().positive(),
        mimeType: z.string().min(1),
      });

      const parsed = replaceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      const acceptedMimeTypes = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/msword",
      ];
      if (!acceptedMimeTypes.includes(parsed.data.mimeType)) {
        return res.status(400).json({ error: "Formato file non supportato. Formati accettati: PDF, PowerPoint, Excel, Word." });
      }

      const replaceUser = await storage.getUserById(userId);
      if (replaceUser) {
        const limitBytes = getUserStorageLimit(replaceUser);
        const allDocs = await storage.getDocumentsByUserId(userId);
        const currentUsed = allDocs.reduce((sum, d) => sum + (d.fileSize || 0), 0);
        const newTotal = currentUsed - (doc.fileSize || 0) + parsed.data.fileSize;
        if (newTotal > limitBytes) {
          const isPro = checkIsPro(replaceUser);
          return res.status(413).json({
            error: "Spazio di archiviazione esaurito. Aggiorna il tuo piano storage per continuare.",
            redirectTo: isPro ? "/add-ons" : "/pricing",
            storageFull: true,
          });
        }
      }

      let normalizedPath = objectStorageService.normalizeObjectEntityPath(parsed.data.objectPath);
      let finalMimeType = parsed.data.mimeType;

      if (isConvertibleType(parsed.data.mimeType)) {
        try {
          console.log(`[PDF Conversion] Converting ${parsed.data.originalFilename} (${parsed.data.mimeType}) to PDF...`);

          const originalFile = await objectStorageService.getObjectEntityFile(normalizedPath);
          const [downloadBuffer] = await originalFile.download();

          const pdfBuffer = await convertToPdf(Buffer.from(downloadBuffer), parsed.data.mimeType);

          let entityDir = objectStorageService.getPrivateObjectDir();
          if (!entityDir.endsWith("/")) entityDir += "/";
          const pdfObjectId = randomUUID();
          const fullPath = `${entityDir}uploads/${pdfObjectId}`;

          const pathWithSlash = fullPath.startsWith("/") ? fullPath : `/${fullPath}`;
          const pathParts = pathWithSlash.split("/");
          const bucketName = pathParts[1];
          const objectName = pathParts.slice(2).join("/");

          const bucket = objectStorageClient.bucket(bucketName);
          const pdfFile = bucket.file(objectName);
          await pdfFile.save(pdfBuffer, { contentType: "application/pdf" });

          normalizedPath = `/objects/uploads/${pdfObjectId}`;
          finalMimeType = "application/pdf";

          console.log(`[PDF Conversion] Successfully converted and uploaded PDF to ${normalizedPath}`);
        } catch (conversionError) {
          console.error("[PDF Conversion] Failed to convert file to PDF:", conversionError);
          return res.status(500).json({ error: "Failed to convert file to PDF. Please upload a PDF file directly." });
        }
      }

      await storage.updateDocument(req.params.id, { extractedText: null });

      const updated = await storage.updateDocument(req.params.id, {
        objectPath: normalizedPath,
        originalFilename: parsed.data.originalFilename,
        fileSize: parsed.data.fileSize,
        mimeType: finalMimeType,
      });

      (async () => {
        try {
          const normalizedDocPath = objectStorageService.normalizeObjectEntityPath(normalizedPath);
          const pdfFile = await objectStorageService.getObjectEntityFile(normalizedDocPath);
          const [pdfBuffer] = await pdfFile.download();
          const text = await extractTextFromPdf(Buffer.from(pdfBuffer));
          if (text.trim()) {
            await storage.updateDocument(req.params.id, { extractedText: text.substring(0, 50000) });
          }
        } catch (err) {
          console.error("[Text Extraction] Failed for document", req.params.id, err);
        }
      })();

      res.json(normalizeDocumentResponse(updated));
    } catch (error) {
      console.error("Error replacing document file:", error);
      res.status(500).json({ error: "Failed to replace document file" });
    }
  });

  app.delete("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (doc.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      if (doc.shareId) cache.invalidate(CACHE_KEYS.sharedDocument(doc.shareId));
      await storage.deleteDocument(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });

  app.get("/api/documents/:id/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (doc.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      const user = await storage.getUserById(userId);
      const isPro = checkIsPro(user);
      if (!isPro) {
        return res.status(403).json({ error: "Analytics avanzate disponibili solo con Premium." });
      }

      const startDate = req.query.startDate ? new Date(req.query.startDate) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate) : undefined;

      const analytics = await storage.getDocumentAnalytics(req.params.id, startDate, endDate);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching document analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  app.get("/api/documents/:id/nda-acceptances", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      if (doc.userId !== userId) return res.status(403).json({ error: "Forbidden" });
      
      const acceptances = await storage.getNdaAcceptancesByDocumentId(req.params.id);
      res.json(acceptances);
    } catch (error) {
      console.error("Error fetching NDA acceptances:", error);
      res.status(500).json({ error: "Failed to fetch NDA acceptances" });
    }
  });

  app.get("/api/documents/:id/signatures", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      if (doc.userId !== userId) return res.status(403).json({ error: "Forbidden" });
      
      const signatures = await db.select().from(signatureRecords).where(eq(signatureRecords.documentId, req.params.id)).orderBy(desc(signatureRecords.createdAt));
      res.json(signatures);
    } catch (error) {
      console.error("Error fetching signatures:", error);
      res.status(500).json({ error: "Failed to fetch signatures" });
    }
  });

  // Folder CRUD routes
  app.get("/api/folders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const userFolders = await storage.getFoldersByUserId(userId);
      res.json(userFolders.map(f => stripAccessPassword(f)));
    } catch (error) {
      console.error("Error fetching folders:", error);
      res.status(500).json({ error: "Failed to fetch folders" });
    }
  });

  app.post("/api/folders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;

      // Only premium users can create folders
      const user = await storage.getUserById(userId);
      const isPro = checkIsPro(user);
      if (!isPro) {
        return res.status(403).json({ error: "Piano Free: le cartelle sono disponibili solo con Premium." });
      }

      const folderSchema = z.object({
        name: z.string().min(1),
        parentFolderId: z.string().nullable().optional(),
        visibility: z.enum(["standard", "public", "private", "limited", "link_only"]).optional(),
        accessPassword: z.string().nullable().optional(),
        allowedEmails: z.array(z.string().email()).nullable().optional(),
        allowDownload: z.boolean().optional(),
        allowPrint: z.boolean().optional(),
        allowIndexing: z.boolean().optional(),
        allowCopying: z.boolean().optional(),
        allowEmbedding: z.boolean().optional(),
        requiresNda: z.boolean().optional(),
        requiresSignature: z.boolean().optional(),
        ndaText: z.string().nullable().optional(),
        ndaDocumentPath: z.string().nullable().optional(),
        signatureFields: z.string().nullable().optional(),
      });

      const parsed = folderSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      const folderData = await hashAccessPasswordIfPresent({ ...parsed.data, userId }) as typeof parsed.data & { userId: string };
      const folder = await storage.createFolder(folderData);
      res.status(201).json(stripAccessPassword(folder));
    } catch (error) {
      console.error("Error creating folder:", error);
      res.status(500).json({ error: "Failed to create folder" });
    }
  });

  app.get("/api/folders/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const folder = await storage.getFolderById(req.params.id);

      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }

      if (folder.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      const docs = await storage.getDocumentsByFolderId(req.params.id);
      res.json({ ...stripAccessPassword(folder), documents: docs.map(normalizeDocumentResponse) });
    } catch (error) {
      console.error("Error fetching folder:", error);
      res.status(500).json({ error: "Failed to fetch folder" });
    }
  });

  app.patch("/api/folders/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;

      // Free user restrictions on folder settings
      const user = await storage.getUserById(userId);
      const isPro = checkIsPro(user);
      if (!isPro) {
        return res.status(403).json({ error: "Piano Free: la modifica delle cartelle è disponibile solo con Premium." });
      }

      const folder = await storage.getFolderById(req.params.id);

      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }

      if (folder.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      const updateSchema = z.object({
        name: z.string().min(1).optional(),
        visibility: z.enum(["standard", "public", "private", "limited", "link_only"]).optional(),
        accessPassword: z.string().nullable().optional(),
        allowedEmails: z.array(z.string().email()).nullable().optional(),
        allowDownload: z.boolean().optional(),
        allowPrint: z.boolean().optional(),
        allowIndexing: z.boolean().optional(),
        allowCopying: z.boolean().optional(),
        allowEmbedding: z.boolean().optional(),
        requiresNda: z.boolean().optional(),
        requiresSignature: z.boolean().optional(),
        ndaText: z.string().nullable().optional(),
        ndaDocumentPath: z.string().nullable().optional(),
        signatureFields: z.string().nullable().optional(),
        color: z.string().optional(),
        parentFolderId: z.string().nullable().optional(),
      });

      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      if (parsed.data.parentFolderId !== undefined) {
        if (parsed.data.parentFolderId === req.params.id) {
          return res.status(400).json({ error: "Una cartella non può essere spostata dentro se stessa" });
        }
        if (parsed.data.parentFolderId !== null) {
          const targetFolder = await storage.getFolderById(parsed.data.parentFolderId);
          if (!targetFolder) {
            return res.status(404).json({ error: "Cartella di destinazione non trovata" });
          }
          if (targetFolder.userId !== userId) {
            return res.status(403).json({ error: "Non hai i permessi per spostare in questa cartella" });
          }
          let current: any = targetFolder;
          while (current?.parentFolderId) {
            if (current.parentFolderId === req.params.id) {
              return res.status(400).json({ error: "Non puoi spostare una cartella dentro una sua sottocartella" });
            }
            current = await storage.getFolderById(current.parentFolderId);
          }
        }
      }

      const updatePayload = await hashAccessPasswordIfPresent({ ...parsed.data });
      const updated = await storage.updateFolder(req.params.id, updatePayload);

      // Cascade folder settings to all documents in the folder
      if (updated) {
        const folderDocs = await storage.getDocumentsByFolderId(req.params.id);
        if (folderDocs.length > 0) {
          const cascadeFields: any = {};
          if (parsed.data.visibility !== undefined) cascadeFields.visibility = parsed.data.visibility;
          if (updatePayload.accessPassword !== undefined) cascadeFields.accessPassword = updatePayload.accessPassword;
          if (parsed.data.allowedEmails !== undefined) cascadeFields.allowedEmails = parsed.data.allowedEmails;
          if (parsed.data.allowDownload !== undefined) cascadeFields.allowDownload = parsed.data.allowDownload;
          if (parsed.data.allowPrint !== undefined) cascadeFields.allowPrint = parsed.data.allowPrint;
          if (parsed.data.allowIndexing !== undefined) cascadeFields.allowIndexing = parsed.data.allowIndexing;
          if (parsed.data.allowCopying !== undefined) cascadeFields.allowCopying = parsed.data.allowCopying;
          if (parsed.data.allowEmbedding !== undefined) cascadeFields.allowEmbedding = parsed.data.allowEmbedding;
          if (parsed.data.requiresNda !== undefined) cascadeFields.requiresNda = parsed.data.requiresNda;
          if (parsed.data.requiresSignature !== undefined) cascadeFields.requiresSignature = parsed.data.requiresSignature;
          if (parsed.data.ndaText !== undefined) cascadeFields.ndaText = parsed.data.ndaText;
          if (parsed.data.ndaDocumentPath !== undefined) cascadeFields.ndaDocumentPath = parsed.data.ndaDocumentPath;
          if (parsed.data.signatureFields !== undefined) cascadeFields.signatureFields = parsed.data.signatureFields;

          if (Object.keys(cascadeFields).length > 0) {
            await Promise.all(
              folderDocs.map(doc => storage.updateDocument(doc.id, cascadeFields))
            );
            console.log(`Cascaded folder settings to ${folderDocs.length} documents in folder ${req.params.id}`);
          }
        }
      }

      if (updated && updated.visibility === "limited" && updated.allowedEmails?.length) {
        const previousEmails = (folder.allowedEmails || []).map((e: string) => e.toLowerCase().trim());
        const newEmails = updated.allowedEmails.filter(
          (email: string) => !previousEmails.includes(email.toLowerCase().trim())
        );
        
        if (newEmails.length > 0) {
          const senderName = user?.companyName || (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : null) || user?.email;
          const baseUrl = `${req.protocol}://${req.get('host')}`;
          const shareUrl = `${baseUrl}/d/${updated.shareId}`;
          
          Promise.all(
            newEmails.map((email: string) => sendFolderInvitation(email, updated.name, shareUrl, senderName || undefined))
          ).then(results => {
            const sent = results.filter(Boolean).length;
            console.log(`Auto-sent ${sent}/${newEmails.length} folder invitations for folder ${updated.id}`);
          }).catch(err => {
            console.error("Error auto-sending folder invitations:", err);
          });
        }
      }

      res.json(stripAccessPassword(updated || {}));
    } catch (error) {
      console.error("Error updating folder:", error);
      res.status(500).json({ error: "Failed to update folder" });
    }
  });

  app.patch("/api/folders/:id/favorite", isAuthenticated, async (req: any, res) => {
    try {
      const folder = await storage.toggleFolderFavorite(req.params.id, req.user.id);
      if (!folder) return res.status(404).json({ error: "Folder not found" });
      res.json(stripAccessPassword(folder));
    } catch (error) {
      console.error("Error toggling folder favorite:", error);
      res.status(500).json({ error: "Failed to toggle folder favorite" });
    }
  });

  app.delete("/api/folders/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const folder = await storage.getFolderById(req.params.id);

      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }

      if (folder.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      await storage.deleteFolder(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting folder:", error);
      res.status(500).json({ error: "Failed to delete folder" });
    }
  });

  // Public folder share routes
  app.get("/api/folders/share/:shareId", async (req: any, res) => {
    try {
      res.set("Cache-Control", "no-store");
      const folder = await storage.getFolderByShareId(req.params.shareId);
      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }

      const minimalInfo = {
        id: folder.id,
        name: folder.name,
        shareId: folder.shareId,
        visibility: folder.visibility,
        requiresNda: folder.requiresNda,
        requiresSignature: folder.requiresSignature,
        ndaText: folder.ndaText,
        ndaDocumentPath: folder.ndaDocumentPath,
        allowDownload: folder.allowDownload,
        allowPrint: folder.allowPrint,
        allowIndexing: folder.allowIndexing,
        allowCopying: folder.allowCopying,
        allowEmbedding: folder.allowEmbedding,
        signatureFields: folder.signatureFields,
      };

      if (folder.visibility === "standard" && !req.user) {
        return res.json({ ...minimalInfo, requiresAuth: true });
      }

      const queryAccessToken = req.query.accessToken as string | undefined;
      const queryNdaToken = req.query.token as string | undefined;

      if (folder.visibility === "private") {
        const valid = await verifyAccessToken(queryAccessToken, req.params.shareId, "private");
        if (!valid) {
          return res.json(minimalInfo);
        }
      }

      if (folder.visibility === "limited") {
        const valid = await verifyAccessToken(queryAccessToken, req.params.shareId, "limited");
        if (!valid) {
          return res.json(minimalInfo);
        }
      }

      if (folder.requiresNda) {
        const valid = await verifyNdaToken(queryNdaToken, req.params.shareId);
        if (!valid) {
          return res.json(minimalInfo);
        }
      }

      let accessType = "public";
      if (folder.requiresNda) {
        accessType = "nda";
      } else if (folder.visibility === "standard") {
        accessType = "standard";
      } else if (folder.visibility === "public") {
        accessType = "public";
      } else if (folder.visibility === "private") {
        accessType = "password";
      } else if (folder.visibility === "limited") {
        accessType = "email";
      }

      const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "unknown";

      storage.createFolderView({
        folderId: folder.id,
        viewerIp: ip,
        viewerEmail: null,
        country: null,
        accessType,
      }).catch(err => console.error("Error recording folder view:", err));

      const docs = await storage.getDocumentsByFolderId(folder.id);
      const documentsResponse = docs.map(doc => ({
        id: doc.id,
        title: doc.title,
        originalFilename: doc.originalFilename,
        shareId: doc.shareId,
        fileSize: doc.fileSize,
        mimeType: doc.mimeType,
        createdAt: doc.createdAt,
      }));

      res.json({
        ...minimalInfo,
        documents: documentsResponse,
      });
    } catch (error) {
      console.error("Error fetching shared folder:", error);
      res.status(500).json({ error: "Failed to fetch shared folder" });
    }
  });

  app.post("/api/folders/verify-password/:shareId", passwordVerifyRateLimit, async (req: any, res) => {
    try {
      const { password } = req.body;
      if (!password) {
        return res.status(400).json({ error: "Password is required" });
      }

      const folder = await storage.getFolderByShareId(req.params.shareId);
      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }

      if (!folder.accessPassword) {
        return res.status(400).json({ error: "No password set" });
      }

      const isValid = await verifyAccessPassword(password, folder.accessPassword, async (newHash) => {
        await storage.updateFolder(folder.id, { accessPassword: newHash });
      });
      if (!isValid) {
        return res.status(403).json({ error: "Invalid password" });
      }

      const accessToken = await generateAccessToken(req.params.shareId, "private");
      res.json({ accessToken });
    } catch (error) {
      console.error("Error verifying folder password:", error);
      res.status(500).json({ error: "Failed to verify password" });
    }
  });

  app.post("/api/folders/verify-email/:shareId", async (req: any, res) => {
    try {
      if (!req.isAuthenticated || !req.isAuthenticated()) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const userEmail = req.user?.email;
      if (!userEmail) {
        return res.status(400).json({ error: "User email not available" });
      }

      const folder = await storage.getFolderByShareId(req.params.shareId);
      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }

      const normalizedEmail = userEmail.toLowerCase().trim();
      const allowedEmails = (folder.allowedEmails || []).map((e: string) => e.toLowerCase().trim());

      if (!allowedEmails.includes(normalizedEmail)) {
        return res.status(403).json({ error: "email_not_allowed" });
      }

      const accessToken = await generateAccessToken(req.params.shareId, "limited", normalizedEmail);
      res.json({ accessToken });
    } catch (error) {
      console.error("Error verifying folder email:", error);
      res.status(500).json({ error: "Failed to verify email" });
    }
  });

  app.post("/api/folders/accept-nda/:shareId", async (req: any, res) => {
    try {
      const ndaSchema = z.object({
        name: z.string().min(1),
        email: z.string().email(),
        phone: z.string().min(1),
      });

      const parsed = ndaSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      const folder = await storage.getFolderByShareId(req.params.shareId);
      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }

      if (!folder.requiresNda) {
        return res.status(400).json({ error: "This folder does not require NDA acceptance" });
      }

      const ipAddress = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.ip || req.connection?.remoteAddress || "unknown";

      await storage.createNdaAcceptance({
        shareId: req.params.shareId,
        documentId: null,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        ipAddress,
      });

      const token = await generateNdaToken(req.params.shareId);
      res.json({ token });
    } catch (error) {
      console.error("Error accepting folder NDA:", error);
      res.status(500).json({ error: "Failed to accept NDA" });
    }
  });

  app.get("/api/folders/:id/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const folder = await storage.getFolderById(req.params.id);

      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }

      if (folder.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      const user = await storage.getUserById(userId);
      const isPro = checkIsPro(user);
      if (!isPro) {
        return res.status(403).json({ error: "Analytics avanzate disponibili solo con Premium." });
      }

      const startDate = req.query.startDate ? new Date(req.query.startDate) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate) : undefined;

      const analytics = await storage.getFolderAnalytics(req.params.id, startDate, endDate);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching folder analytics:", error);
      res.status(500).json({ error: "Failed to fetch folder analytics" });
    }
  });

  app.get("/api/folders/:id/nda-acceptances", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const folder = await storage.getFolderById(req.params.id);
      if (!folder) return res.status(404).json({ error: "Folder not found" });
      if (folder.userId !== userId) return res.status(403).json({ error: "Forbidden" });

      const acceptances = await storage.getNdaAcceptancesByShareId(folder.shareId);
      res.json(acceptances);
    } catch (error) {
      console.error("Error fetching folder NDA acceptances:", error);
      res.status(500).json({ error: "Failed to fetch NDA acceptances" });
    }
  });

  app.get("/api/folders/:id/signatures", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const folder = await storage.getFolderById(req.params.id);
      if (!folder) return res.status(404).json({ error: "Folder not found" });
      if (folder.userId !== userId) return res.status(403).json({ error: "Forbidden" });

      const signatures = await db.select().from(signatureRecords).where(eq(signatureRecords.shareId, folder.shareId)).orderBy(desc(signatureRecords.createdAt));
      res.json(signatures);
    } catch (error) {
      console.error("Error fetching folder signatures:", error);
      res.status(500).json({ error: "Failed to fetch signatures" });
    }
  });

  // Tag CRUD routes
  app.get("/api/tags", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const userTags = await storage.getTagsByUserId(userId);
      res.json(userTags);
    } catch (error) {
      console.error("Error fetching tags:", error);
      res.status(500).json({ error: "Failed to fetch tags" });
    }
  });

  app.post("/api/tags", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const tagSchema = z.object({
        name: z.string().min(1),
        color: z.string().optional().default("#6366f1"),
      });
      const parsed = tagSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }
      const tag = await storage.createTag({ ...parsed.data, userId });
      res.status(201).json(tag);
    } catch (error) {
      console.error("Error creating tag:", error);
      res.status(500).json({ error: "Failed to create tag" });
    }
  });

  app.patch("/api/tags/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const tag = await storage.getTagById(req.params.id);
      if (!tag) return res.status(404).json({ error: "Tag not found" });
      if (tag.userId !== userId) return res.status(403).json({ error: "Forbidden" });

      const updateSchema = z.object({
        name: z.string().min(1).optional(),
        color: z.string().optional(),
      });
      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }
      const updated = await storage.updateTag(req.params.id, parsed.data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating tag:", error);
      res.status(500).json({ error: "Failed to update tag" });
    }
  });

  app.delete("/api/tags/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const tag = await storage.getTagById(req.params.id);
      if (!tag) return res.status(404).json({ error: "Tag not found" });
      if (tag.userId !== userId) return res.status(403).json({ error: "Forbidden" });

      await storage.deleteTag(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting tag:", error);
      res.status(500).json({ error: "Failed to delete tag" });
    }
  });

  app.get("/api/documents/:id/tags", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      if (doc.userId !== userId) return res.status(403).json({ error: "Forbidden" });

      const docTags = await storage.getDocumentTags(req.params.id);
      res.json(docTags);
    } catch (error) {
      console.error("Error fetching document tags:", error);
      res.status(500).json({ error: "Failed to fetch document tags" });
    }
  });

  app.put("/api/documents/:id/tags", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      if (doc.userId !== userId) return res.status(403).json({ error: "Forbidden" });

      const bodySchema = z.object({
        tagIds: z.array(z.string()),
      });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      // Verify all tagIds belong to the authenticated user
      if (parsed.data.tagIds.length > 0) {
        const userTags = await storage.getTagsByUserId(userId);
        const userTagIds = new Set(userTags.map(t => t.id));
        const invalidTagIds = parsed.data.tagIds.filter(id => !userTagIds.has(id));
        if (invalidTagIds.length > 0) {
          return res.status(403).json({ error: "Some tags do not belong to you" });
        }
      }

      await storage.setDocumentTags(req.params.id, parsed.data.tagIds);
      const updatedTags = await storage.getDocumentTags(req.params.id);
      res.json(updatedTags);
    } catch (error) {
      console.error("Error setting document tags:", error);
      res.status(500).json({ error: "Failed to set document tags" });
    }
  });

  app.post("/api/documents/:id/send-invitations", isAuthenticated, invitationRateLimit, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const doc = await storage.getDocumentById(req.params.id);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (doc.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      if (doc.visibility !== "limited" || !doc.allowedEmails?.length) {
        return res.status(400).json({ error: "Document must have limited visibility with allowed emails" });
      }

      const user = await storage.getUserById(userId);
      const senderName = user?.companyName || (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : null) || user?.email;
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const shareUrl = `${baseUrl}/d/${doc.shareId}`;

      const results = await Promise.all(
        doc.allowedEmails.map(email => 
          sendDocumentInvitation(email, doc.title, shareUrl, senderName || undefined)
        )
      );

      const successCount = results.filter(Boolean).length;
      res.json({ 
        success: true, 
        sent: successCount, 
        total: doc.allowedEmails.length 
      });
    } catch (error) {
      console.error("Error sending invitations:", error);
      res.status(500).json({ error: "Failed to send invitations" });
    }
  });

  app.post("/api/folders/:id/send-invitations", isAuthenticated, invitationRateLimit, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const folder = await storage.getFolderById(req.params.id);

      if (!folder) {
        return res.status(404).json({ error: "Folder not found" });
      }

      if (folder.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      if (folder.visibility !== "limited" || !folder.allowedEmails?.length) {
        return res.status(400).json({ error: "Folder must have limited visibility with allowed emails" });
      }

      const user = await storage.getUserById(userId);
      const senderName = user?.companyName || (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : null) || user?.email;
      const baseUrl = `${req.protocol}://${req.get('host')}`;
      const shareUrl = `${baseUrl}/d/${folder.shareId}`;

      const results = await Promise.all(
        folder.allowedEmails.map(email => 
          sendFolderInvitation(email, folder.name, shareUrl, senderName || undefined)
        )
      );

      const successCount = results.filter(Boolean).length;
      res.json({ 
        success: true, 
        sent: successCount, 
        total: folder.allowedEmails.length 
      });
    } catch (error) {
      console.error("Error sending folder invitations:", error);
      res.status(500).json({ error: "Failed to send invitations" });
    }
  });

  app.get("/api/documents/share/:shareId", async (req, res) => {
    try {
      const cacheKey = CACHE_KEYS.sharedDocument(req.params.shareId);
      const isAuthed = !!(req as any).user;

      const doc = await storage.getDocumentByShareId(req.params.shareId);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      const effectiveSettings = await getEffectiveSettings(doc);

      if (effectiveSettings.visibility === "standard" && !isAuthed) {
        return res.json({
          id: doc.id,
          title: doc.title,
          shareId: doc.shareId,
          visibility: effectiveSettings.visibility,
          requiresAuth: true,
        });
      }

      const cached = cache.get<any>(cacheKey);
      if (cached) {
        res.setHeader("X-Cache", "HIT");
        res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        return res.json(cached);
      }

      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      if (!effectiveSettings.allowIndexing) {
        res.setHeader("X-Robots-Tag", "noindex, nofollow");
      }
      if (!effectiveSettings.allowEmbedding) {
        res.setHeader("X-Frame-Options", "DENY");
        res.setHeader("Content-Security-Policy", "frame-ancestors 'none'");
      }
      const { accessPassword: _ap, ...docWithoutPassword } = doc;
      const responseData = {
        ...docWithoutPassword,
        visibility: effectiveSettings.visibility,
        allowDownload: effectiveSettings.visibility === "link_only" ? true : effectiveSettings.allowDownload,
        allowPrint: effectiveSettings.allowPrint,
        allowIndexing: effectiveSettings.allowIndexing,
        allowCopying: effectiveSettings.allowCopying,
        allowEmbedding: effectiveSettings.allowEmbedding,
        requiresNda: effectiveSettings.requiresNda,
        requiresSignature: effectiveSettings.requiresSignature,
        ndaText: effectiveSettings.ndaText,
        ndaTemplateFields: (doc as any).ndaTemplateFields || (effectiveSettings as any).ndaTemplateFields || null,
        useStandardTemplate: effectiveSettings.requiresSignature && !effectiveSettings.ndaDocumentPath,
      };
      cache.set(cacheKey, responseData, CACHE_TTL.SHARED_DOCUMENT);
      res.setHeader("X-Cache", "MISS");
      res.json(responseData);
    } catch (error) {
      console.error("Error fetching shared document:", error);
      res.status(500).json({ error: "Failed to fetch document" });
    }
  });

  // NDA acceptance endpoint - returns token for accessing protected document
  app.post("/api/documents/accept-nda/:shareId", async (req, res) => {
    try {
      const doc = await storage.getDocumentByShareId(req.params.shareId);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      const effectiveSettings = await getEffectiveSettings(doc);

      if (!effectiveSettings.requiresNda) {
        return res.status(400).json({ error: "Document does not require NDA" });
      }

      const { name, email, phone } = req.body;
      if (!name || !email || !phone) {
        return res.status(400).json({ error: "Name, email and phone are required" });
      }

      await storage.createNdaAcceptance({
        shareId: req.params.shareId,
        documentId: doc.id,
        name,
        email,
        phone,
        ipAddress: (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket.remoteAddress || null,
      });

      const token = await generateNdaToken(req.params.shareId);

      res.json({ token });
    } catch (error) {
      console.error("Error accepting NDA:", error);
      res.status(500).json({ error: "Failed to accept NDA" });
    }
  });

  // Password verification for private visibility documents
  app.post("/api/documents/verify-password/:shareId", passwordVerifyRateLimit, async (req, res) => {
    try {
      const { password } = req.body;
      const doc = await storage.getDocumentByShareId(req.params.shareId);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      const effectiveSettings = await getEffectiveSettings(doc);

      if (effectiveSettings.visibility !== "private") {
        return res.status(400).json({ error: "Document does not require password" });
      }

      if (!effectiveSettings.accessPassword) {
        return res.status(400).json({ error: "No password set" });
      }

      const docId = doc.id;
      const folderId = doc.folderId;
      const isFromFolder = effectiveSettings.accessPassword !== doc.accessPassword;
      const isValid = await verifyAccessPassword(password, effectiveSettings.accessPassword, async (newHash) => {
        if (isFromFolder && folderId) {
          await storage.updateFolder(folderId, { accessPassword: newHash });
        } else {
          await storage.updateDocument(docId, { accessPassword: newHash });
        }
      });
      if (!isValid) {
        return res.status(403).json({ error: "Invalid password" });
      }

      const accessToken = await generateAccessToken(req.params.shareId, "private");
      res.json({ accessToken });
    } catch (error) {
      console.error("Error verifying password:", error);
      res.status(500).json({ error: "Failed to verify password" });
    }
  });

  // Email verification for limited visibility documents (requires authentication)
  app.post("/api/documents/verify-email/:shareId", async (req, res) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ error: "auth_required", message: "Login required" });
      }

      const userEmail = req.user.email;
      if (!userEmail) {
        return res.status(403).json({ error: "No email associated with your account" });
      }

      const doc = await storage.getDocumentByShareId(req.params.shareId);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      const effectiveSettings = await getEffectiveSettings(doc);

      if (effectiveSettings.visibility !== "limited") {
        return res.status(400).json({ error: "Document is not restricted by email" });
      }

      const allowedEmails = effectiveSettings.allowedEmails || [];
      const normalizedEmail = userEmail.toLowerCase().trim();
      const isAllowed = allowedEmails.some(e => e.toLowerCase().trim() === normalizedEmail);

      if (!isAllowed) {
        return res.status(403).json({ error: "email_not_allowed", email: normalizedEmail, message: "Email not authorized to access this document" });
      }

      const accessToken = await generateAccessToken(req.params.shareId, "limited", normalizedEmail);
      res.json({ accessToken });
    } catch (error) {
      console.error("Error verifying email:", error);
      res.status(500).json({ error: "Failed to verify email" });
    }
  });

  app.get("/api/documents/view/:shareId", async (req, res) => {
    try {
      const doc = await storage.getDocumentByShareId(req.params.shareId);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (req.query.projectEmbed === "true") {
        const rooms = await db.select().from(projectRooms).where(
          and(
            eq(projectRooms.pitchDeckId, doc.id),
            sql`${projectRooms.status} != 'draft'`
          )
        ).limit(1);
        if (rooms.length > 0) {
          const signedUrl = await objectStorageService.getSignedReadUrl(doc.objectPath, 3600);
          try {
            const pdfResp = await fetch(signedUrl);
            if (!pdfResp.ok) return res.redirect(signedUrl);
            res.setHeader("Content-Type", pdfResp.headers.get("content-type") || "application/pdf");
            res.setHeader("Cache-Control", "private, max-age=3600");
            const arrayBuf = await pdfResp.arrayBuffer();
            return res.send(Buffer.from(arrayBuf));
          } catch {
            return res.redirect(signedUrl);
          }
        }
      }

      const effectiveSettings = await getEffectiveSettings(doc);

      const sessionUser = (req as any).user;
      const isOwner = sessionUser && sessionUser.id === doc.userId;

      if (!isOwner) {
        if (effectiveSettings.visibility === "standard" && !sessionUser) {
          return res.status(403).json({ error: "Authentication required", visibility: "standard" });
        }

        const accessToken = req.query.accessToken as string | undefined;
        
        if (effectiveSettings.visibility === "private") {
          if (!accessToken || !(await verifyAccessToken(accessToken, req.params.shareId, "private"))) {
            return res.status(403).json({ error: "Password required", visibility: "private" });
          }
        } else if (effectiveSettings.visibility === "limited") {
          if (!accessToken || !(await verifyAccessToken(accessToken, req.params.shareId, "limited"))) {
            return res.status(403).json({ error: "Access restricted", visibility: "limited" });
          }
        }

        let verifiedSignerEmail: string | null = null;
        if (effectiveSettings.requiresSignature) {
          const signerEmail = req.query.signerEmail as string;
          if (!signerEmail) {
            return res.status(403).json({ error: "Signature required to view this document" });
          }
          const signatureRecord = await storage.getSignatureRecord(req.params.shareId, signerEmail);
          if (!signatureRecord || signatureRecord.status !== "completed") {
            return res.status(403).json({ error: "Signature required to view this document" });
          }
          verifiedSignerEmail = signerEmail;
        } else if (effectiveSettings.requiresNda) {
          const token = req.query.token as string | undefined;
          if (!(await verifyNdaToken(token, req.params.shareId))) {
            return res.status(403).json({ error: "NDA acceptance required" });
          }
        }

        const viewerIp = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "unknown";
        const viewerEmail = sessionUser?.email || verifiedSignerEmail || null;
        const viewerCountry = getCountryFromRequest(req);
        await storage.incrementViewCount(req.params.shareId);
        storage.recordView(doc.id, viewerIp, viewerCountry || undefined, undefined, viewerEmail).catch(err => console.error("Error recording view:", err));
      }

      if (!effectiveSettings.allowIndexing) {
        res.setHeader("X-Robots-Tag", "noindex, nofollow");
      }
      if (!effectiveSettings.allowEmbedding) {
        res.setHeader("X-Frame-Options", "DENY");
        res.setHeader("Content-Security-Policy", "frame-ancestors 'none'");
      }

      const signedUrl = await objectStorageService.getSignedReadUrl(doc.objectPath, 3600);
      res.redirect(signedUrl);
    } catch (error) {
      console.error("Error viewing document:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "File not found" });
      }
      res.status(500).json({ error: "Failed to view document" });
    }
  });

  app.get("/api/documents/download/:shareId", async (req, res) => {
    try {
      const doc = await storage.getDocumentByShareId(req.params.shareId);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      const effectiveSettings = await getEffectiveSettings(doc);

      const sessionUser = (req as any).user;
      const isOwner = sessionUser && sessionUser.id === doc.userId;
      let verifiedSignerEmailDl: string | null = null;

      if (!isOwner) {
        if (!effectiveSettings.allowDownload && effectiveSettings.visibility !== "link_only") {
          return res.status(403).json({ error: "Download not allowed for this document" });
        }

        if (effectiveSettings.visibility === "standard" && !sessionUser) {
          return res.status(403).json({ error: "Authentication required", visibility: "standard" });
        }

        const accessToken = req.query.accessToken as string | undefined;
        
        if (effectiveSettings.visibility === "private") {
          if (!accessToken || !(await verifyAccessToken(accessToken, req.params.shareId, "private"))) {
            return res.status(403).json({ error: "Password required", visibility: "private" });
          }
        } else if (effectiveSettings.visibility === "limited") {
          if (!accessToken || !(await verifyAccessToken(accessToken, req.params.shareId, "limited"))) {
            return res.status(403).json({ error: "Access restricted", visibility: "limited" });
          }
        }

        if (effectiveSettings.requiresSignature) {
          const signerEmail = req.query.signerEmail as string;
          if (!signerEmail) {
            return res.status(403).json({ error: "Signature required to download this document" });
          }
          const signatureRecord = await storage.getSignatureRecord(req.params.shareId, signerEmail);
          if (!signatureRecord || signatureRecord.status !== "completed") {
            return res.status(403).json({ error: "Signature required to download this document" });
          }
          verifiedSignerEmailDl = signerEmail;
        } else if (effectiveSettings.requiresNda) {
          const token = req.query.token as string | undefined;
          if (!(await verifyNdaToken(token, req.params.shareId))) {
            return res.status(403).json({ error: "NDA acceptance required" });
          }
        }
      }

      const viewerIpDl = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "unknown";
      const viewerEmailDl = sessionUser?.email || verifiedSignerEmailDl || null;
      const dlCountry = getCountryFromRequest(req);
      await storage.incrementDownloadCount(req.params.shareId);
      storage.recordDownload(doc.id, viewerIpDl, dlCountry || undefined, viewerEmailDl).catch(err => console.error("Error recording download:", err));

      const signedUrl = await objectStorageService.getSignedReadUrl(doc.objectPath, 3600);
      res.redirect(signedUrl);
    } catch (error) {
      console.error("Error downloading document:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "File not found" });
      }
      res.status(500).json({ error: "Failed to download document" });
    }
  });

  // ============ DOCUMENT FIELDS (Fillable Forms) ============

  app.get("/api/documents/:id/fields", isAuthenticated, async (req: any, res) => {
    try {
      const doc = await storage.getDocumentById(req.params.id);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      if (doc.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
      const fields = await storage.getDocumentFields(req.params.id);
      res.json(fields);
    } catch (error) {
      console.error("Error fetching document fields:", error);
      res.status(500).json({ error: "Failed to fetch fields" });
    }
  });

  app.put("/api/documents/:id/fields", isAuthenticated, async (req: any, res) => {
    try {
      const doc = await storage.getDocumentById(req.params.id);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      if (doc.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });

      const fieldsSchema = z.array(z.object({
        id: z.string().optional(),
        type: z.enum(["text", "email", "date", "signature", "checkbox", "textarea"]),
        label: z.string().min(1),
        required: z.boolean().optional().default(false),
        page: z.number().int().min(1),
        x: z.number().min(0).max(100),
        y: z.number().min(0).max(100),
        width: z.number().min(1).max(100),
        height: z.number().min(1).max(100),
        sortOrder: z.number().int().optional().default(0),
      }));

      const parsed = fieldsSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid fields", details: parsed.error });

      await storage.deleteDocumentFields(req.params.id);

      const created = [];
      for (const field of parsed.data) {
        const newField = await storage.createDocumentField({
          documentId: req.params.id,
          type: field.type,
          label: field.label,
          required: field.required,
          page: field.page,
          x: Math.round(field.x),
          y: Math.round(field.y),
          width: Math.round(field.width),
          height: Math.round(field.height),
          sortOrder: field.sortOrder,
        });
        created.push(newField);
      }

      res.json(created);
    } catch (error) {
      console.error("Error saving document fields:", error);
      res.status(500).json({ error: "Failed to save fields" });
    }
  });

  app.get("/api/documents/share/:shareId/fields", async (req, res) => {
    try {
      const doc = await storage.getDocumentByShareId(req.params.shareId);
      if (!doc) return res.status(404).json({ error: "Document not found" });

      const effectiveSettings = await getEffectiveSettings(doc);
      const accessToken = req.query.accessToken as string | undefined;

      if (effectiveSettings.visibility === "private") {
        if (!accessToken || !(await verifyAccessToken(accessToken, req.params.shareId, "private"))) {
          return res.status(403).json({ error: "Access restricted", visibility: "private" });
        }
      } else if (effectiveSettings.visibility === "limited") {
        if (!accessToken || !(await verifyAccessToken(accessToken, req.params.shareId, "limited"))) {
          return res.status(403).json({ error: "Access restricted", visibility: "limited" });
        }
      }

      const fields = await storage.getDocumentFields(doc.id);
      res.json(fields);
    } catch (error) {
      console.error("Error fetching public fields:", error);
      res.status(500).json({ error: "Failed to fetch fields" });
    }
  });

  app.post("/api/documents/share/:shareId/submit", async (req, res) => {
    try {
      const doc = await storage.getDocumentByShareId(req.params.shareId);
      if (!doc) return res.status(404).json({ error: "Document not found" });

      const effectiveSettings = await getEffectiveSettings(doc);
      const accessToken = req.query.accessToken as string | undefined;

      if (effectiveSettings.visibility === "private") {
        if (!accessToken || !(await verifyAccessToken(accessToken, req.params.shareId, "private"))) {
          return res.status(403).json({ error: "Access restricted" });
        }
      } else if (effectiveSettings.visibility === "limited") {
        if (!accessToken || !(await verifyAccessToken(accessToken, req.params.shareId, "limited"))) {
          return res.status(403).json({ error: "Access restricted" });
        }
      }

      const submitSchema = z.object({
        submitterName: z.string().optional(),
        submitterEmail: z.string().email().optional(),
        data: z.record(z.string(), z.any()),
      });

      const parsed = submitSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "Invalid submission", details: parsed.error });

      const fields = await storage.getDocumentFields(doc.id);
      const requiredFields = fields.filter(f => f.required);
      for (const rf of requiredFields) {
        const val = parsed.data.data[rf.id];
        if (val === undefined || val === null || val === "") {
          return res.status(400).json({ error: `Il campo "${rf.label}" è obbligatorio` });
        }
      }

      const submission = await storage.createFieldSubmission({
        documentId: doc.id,
        submitterName: parsed.data.submitterName || null,
        submitterEmail: parsed.data.submitterEmail || null,
        data: JSON.stringify(parsed.data.data),
      });

      res.status(201).json(submission);
    } catch (error) {
      console.error("Error submitting fields:", error);
      res.status(500).json({ error: "Failed to submit" });
    }
  });

  app.get("/api/documents/:id/submissions", isAuthenticated, async (req: any, res) => {
    try {
      const doc = await storage.getDocumentById(req.params.id);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      if (doc.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
      const submissions = await storage.getFieldSubmissions(req.params.id);
      res.json(submissions);
    } catch (error) {
      console.error("Error fetching submissions:", error);
      res.status(500).json({ error: "Failed to fetch submissions" });
    }
  });

  // ============ ADMIN ROUTES ============

  // Get current user info (with admin status)
  app.get("/api/me", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUserById(req.user.id);
      if (!user) return res.status(404).json({ error: "User not found" });
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // Get all users (admin only)
  app.get("/api/admin/users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Update user (admin only)
  app.patch("/api/admin/users/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const updateSchema = z.object({
        firstName: z.string().optional(),
        lastName: z.string().optional(),
        email: z.string().email().optional(),
        isAdmin: z.string().optional(),
        subscriptionStatus: z.string().optional(),
        storageTier: z.enum(["default", "plus", "business"]).optional(),
        trialDays: z.number().optional(),
      });

      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      const updateData: any = { ...parsed.data };
      delete updateData.trialDays;
      if (parsed.data.subscriptionStatus === "trial" && parsed.data.trialDays) {
        updateData.subscriptionExpiresAt = new Date(Date.now() + parsed.data.trialDays * 24 * 60 * 60 * 1000);
      } else if (parsed.data.subscriptionStatus && parsed.data.subscriptionStatus !== "trial") {
        updateData.subscriptionExpiresAt = null;
      }

      const updated = await storage.updateUser(req.params.id, updateData);
      if (!updated) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  app.get("/api/admin/platform-stats", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allUsers = await storage.getAllUsers();

      const lastRegistered = allUsers.length > 0
        ? allUsers.reduce((latest, u) => {
            const d = u.createdAt ? new Date(u.createdAt).getTime() : 0;
            const ld = latest.createdAt ? new Date(latest.createdAt).getTime() : 0;
            return d > ld ? u : latest;
          })
        : null;

      const lastActive = allUsers.length > 0
        ? allUsers.reduce((latest, u) => {
            const d = u.updatedAt ? new Date(u.updatedAt).getTime() : 0;
            const ld = latest.updatedAt ? new Date(latest.updatedAt).getTime() : 0;
            return d > ld ? u : latest;
          })
        : null;

      const [totalDocs] = await db.select({
        count: sql<number>`count(*)::int`,
        totalSize: sql<number>`coalesce(sum(${documents.fileSize}), 0)::bigint`,
      }).from(documents);

      const [totalFolders] = await db.select({
        count: sql<number>`count(*)::int`,
      }).from(folders);

      const [totalFundingRooms] = await db.select({
        count: sql<number>`count(*)::int`,
      }).from(projectRooms).where(eq(projectRooms.projectType, "funding"));

      const [totalMaRooms] = await db.select({
        count: sql<number>`count(*)::int`,
      }).from(projectRooms).where(eq(projectRooms.projectType, "ma"));

      const lastFolder = await db.select({
        name: folders.name,
        userId: folders.userId,
        createdAt: folders.createdAt,
      }).from(folders).orderBy(desc(folders.createdAt)).limit(1);

      const lastFundingRoom = await db.select({
        name: projectRooms.name,
        userId: projectRooms.userId,
        createdAt: projectRooms.createdAt,
      }).from(projectRooms).where(eq(projectRooms.projectType, "funding")).orderBy(desc(projectRooms.createdAt)).limit(1);

      const lastMaRoom = await db.select({
        name: projectRooms.name,
        userId: projectRooms.userId,
        createdAt: projectRooms.createdAt,
      }).from(projectRooms).where(eq(projectRooms.projectType, "ma")).orderBy(desc(projectRooms.createdAt)).limit(1);

      const lastDocument = await db.select({
        title: documents.title,
        userId: documents.userId,
        createdAt: documents.createdAt,
      }).from(documents).orderBy(desc(documents.createdAt)).limit(1);

      const topUploaders = await db.select({
        userId: documents.userId,
        count: sql<number>`count(*)::int`,
        totalSize: sql<number>`coalesce(sum(${documents.fileSize}), 0)::bigint`,
      }).from(documents).groupBy(documents.userId).orderBy(desc(sql`count(*)`)).limit(5);

      const userMap: Record<string, { firstName: string | null; lastName: string | null; email: string | null }> = {};
      for (const u of allUsers) {
        userMap[u.id] = { firstName: u.firstName, lastName: u.lastName, email: u.email };
      }

      const enrichUser = (userId: string) => userMap[userId] || { firstName: null, lastName: null, email: null };

      res.json({
        totals: {
          documents: totalDocs.count,
          totalFileSize: Number(totalDocs.totalSize),
          folders: totalFolders.count,
          fundingRooms: totalFundingRooms.count,
          maRooms: totalMaRooms.count,
        },
        lastRegisteredUser: lastRegistered ? { firstName: lastRegistered.firstName, lastName: lastRegistered.lastName, email: lastRegistered.email, createdAt: lastRegistered.createdAt } : null,
        lastActiveUser: lastActive ? { firstName: lastActive.firstName, lastName: lastActive.lastName, email: lastActive.email, updatedAt: lastActive.updatedAt } : null,
        lastFolder: lastFolder[0] ? { ...lastFolder[0], user: enrichUser(lastFolder[0].userId) } : null,
        lastFundingRoom: lastFundingRoom[0] ? { ...lastFundingRoom[0], user: enrichUser(lastFundingRoom[0].userId) } : null,
        lastMaRoom: lastMaRoom[0] ? { ...lastMaRoom[0], user: enrichUser(lastMaRoom[0].userId) } : null,
        lastDocument: lastDocument[0] ? { ...lastDocument[0], user: enrichUser(lastDocument[0].userId) } : null,
        topUploaders: topUploaders.map(t => ({
          ...enrichUser(t.userId),
          documentsCount: t.count,
          totalSize: Number(t.totalSize),
        })),
      });
    } catch (error) {
      console.error("Error fetching platform stats:", error);
      res.status(500).json({ error: "Failed to fetch platform stats" });
    }
  });

  app.get("/api/admin/users/:id/stats", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const userId = req.params.id;

      const [docsResult] = await db.select({
        count: sql<number>`count(*)::int`,
        totalSize: sql<number>`coalesce(sum(${documents.fileSize}), 0)::bigint`,
      }).from(documents).where(eq(documents.userId, userId));

      const [foldersResult] = await db.select({
        count: sql<number>`count(*)::int`,
      }).from(folders).where(eq(folders.userId, userId));

      const [fundingResult] = await db.select({
        count: sql<number>`count(*)::int`,
      }).from(projectRooms).where(and(eq(projectRooms.userId, userId), eq(projectRooms.projectType, "funding")));

      const [maResult] = await db.select({
        count: sql<number>`count(*)::int`,
      }).from(projectRooms).where(and(eq(projectRooms.userId, userId), eq(projectRooms.projectType, "ma")));

      const targetUser = await storage.getUserById(userId);

      res.json({
        documentsCount: docsResult.count,
        totalFileSize: Number(docsResult.totalSize),
        foldersCount: foldersResult.count,
        fundingRoomsCount: fundingResult.count,
        maRoomsCount: maResult.count,
        lastLogin: targetUser?.updatedAt || targetUser?.createdAt || null,
        createdAt: targetUser?.createdAt || null,
      });
    } catch (error) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ error: "Failed to fetch user stats" });
    }
  });

  app.delete("/api/admin/users/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      if (req.params.id === req.user.id) {
        return res.status(400).json({ error: "Non puoi eliminare il tuo stesso account" });
      }
      const deleted = await storage.deleteUser(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  app.post("/api/admin/newsletter", isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.isAdmin !== "true") {
        return res.status(403).json({ error: "Admin access required" });
      }

      const { subject, htmlBody, testEmail } = req.body;
      if (!subject || !htmlBody) {
        return res.status(400).json({ error: "Subject and body are required" });
      }

      if (testEmail) {
        const success = await sendNewsletter(testEmail, subject, htmlBody);
        return res.json({ success, sent: success ? 1 : 0, failed: success ? 0 : 1, test: true });
      }

      const allUsers = await storage.getAllUsers();
      const emails = allUsers.filter(u => u.email).map(u => u.email);
      
      let sent = 0;
      let failed = 0;
      
      for (const email of emails) {
        try {
          const success = await sendNewsletter(email, subject, htmlBody);
          if (success) sent++;
          else failed++;
        } catch (e) {
          failed++;
          console.error(`Newsletter send failed for ${email}:`, e);
        }
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      console.log(`Newsletter sent: ${sent} success, ${failed} failed out of ${emails.length} total`);
      res.json({ success: true, sent, failed, total: emails.length });
    } catch (error) {
      console.error("Error sending newsletter:", error);
      res.status(500).json({ error: "Failed to send newsletter" });
    }
  });

  // ============ STRIPE ROUTES ============

  // Create portal session for managing subscription
  app.post("/api/stripe/create-portal-session", isAuthenticated, async (req: any, res) => {
    if (!stripe) {
      return res.status(503).json({ error: "Stripe not configured" });
    }

    try {
      const user = await storage.getUserById(req.user.id);
      if (!user || !user.stripeCustomerId) {
        return res.status(400).json({ error: "No Stripe customer found" });
      }

      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${req.headers.origin || `https://${req.get("host")}`}/settings`,
      });

      res.json({ url: session.url });
    } catch (error) {
      console.error("Error creating portal session:", error);
      res.status(500).json({ error: "Failed to create portal session" });
    }
  });

  // Create checkout session for subscription
  app.post("/api/stripe/create-checkout", isAuthenticated, async (req: any, res) => {
    if (!stripe) {
      return res.status(503).json({ error: "Stripe not configured" });
    }

    try {
      const bodySchema = z.object({
        plan: z.enum(["premium", "storage_plus", "storage_business"]).default("premium"),
      });
      const { plan } = bodySchema.parse(req.body || {});

      const user = await storage.getUserById(req.user.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      let priceId: string | undefined;
      let isStorageAddon = false;
      if (plan === "storage_plus") {
        priceId = process.env.STRIPE_PRICE_ID_STORAGE_PLUS;
        isStorageAddon = true;
      } else if (plan === "storage_business") {
        priceId = process.env.STRIPE_PRICE_ID_STORAGE_BUSINESS;
        isStorageAddon = true;
      } else {
        priceId = process.env.STRIPE_PRICE_ID;
      }
      if (!priceId) {
        return res.status(503).json({ error: "Stripe price not configured" });
      }

      if (isStorageAddon && !checkIsPro(user)) {
        return res.status(403).json({ error: "Gli add-on storage sono disponibili solo per utenti Premium." });
      }

      const sessionParams: any = {
        mode: "subscription",
        payment_method_types: ["card"],
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${req.headers.origin || `https://${req.get("host")}`}/${isStorageAddon ? "add-ons" : "dashboard"}?success=true`,
        cancel_url: `${req.headers.origin || `https://${req.get("host")}`}/${isStorageAddon ? "add-ons" : "dashboard"}?canceled=true`,
        customer_email: user.email || undefined,
        metadata: { userId: user.id, plan },
      };
      if (!isStorageAddon) {
        sessionParams.subscription_data = { trial_period_days: 7 };
      }

      const session = await stripe.checkout.sessions.create(sessionParams);

      res.json({ url: session.url });
    } catch (error) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  // Stripe webhook
  app.post("/api/stripe/webhook", async (req: any, res) => {
    if (!stripe) {
      return res.status(503).json({ error: "Stripe not configured" });
    }

    const sig = req.headers["stripe-signature"] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      return res.status(503).json({ error: "Webhook secret not configured" });
    }

    let event: Stripe.Event;

    try {
      // Use rawBody for signature verification (captured in server/index.ts)
      const rawBody = req.rawBody as Buffer;
      event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
    } catch (err: any) {
      console.error("Webhook signature verification failed:", err.message);
      return res.status(400).json({ error: `Webhook Error: ${err.message}` });
    }

    try {
      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object as Stripe.Checkout.Session;
          const userId = session.metadata?.userId;
          if (userId) {
            const metaPlan = session.metadata?.plan;
            if (metaPlan === "storage_plus" || metaPlan === "storage_business") {
              const storageTier = metaPlan === "storage_plus" ? "plus" : "business";
              await storage.updateUser(userId, {
                storageTier,
                stripeCustomerId: session.customer as string,
              });
              console.log(`[Webhook] Storage add-on ${storageTier} activated for userId=${userId}`);
            } else {
              const tier = "premium";
              let retrievedSub: Stripe.Subscription | null = null;
              if (session.subscription) {
                try {
                  retrievedSub = await stripe.subscriptions.retrieve(session.subscription as string);
                } catch (e) {
                  console.error("Error retrieving subscription:", e);
                }
              }
              const updateData: any = {
                subscriptionStatus: tier,
                stripeCustomerId: session.customer as string,
                stripeSubscriptionId: session.subscription as string,
              };
              if (retrievedSub && retrievedSub.status === "trialing" && retrievedSub.trial_end) {
                updateData.subscriptionExpiresAt = new Date(retrievedSub.trial_end * 1000);
              }
              await storage.updateUser(userId, updateData);
            }
          }
          break;
        }
        case "customer.subscription.updated": {
          const subscription = event.data.object as Stripe.Subscription;
          const customerId = subscription.customer as string;
          const subUser = await storage.getUserByStripeCustomerId(customerId);
          if (subUser) {
            const currentPriceId = subscription.items.data[0]?.price?.id;
            const isStorageSub = currentPriceId && (
              (process.env.STRIPE_PRICE_ID_STORAGE_PLUS && currentPriceId === process.env.STRIPE_PRICE_ID_STORAGE_PLUS) ||
              (process.env.STRIPE_PRICE_ID_STORAGE_BUSINESS && currentPriceId === process.env.STRIPE_PRICE_ID_STORAGE_BUSINESS)
            );

            if (isStorageSub) {
              if (subscription.status === "canceled" || subscription.status === "unpaid" || subscription.status === "past_due") {
                await storage.updateUser(subUser.id, { storageTier: "default" });
                console.log(`[Webhook] Storage add-on canceled for userId=${subUser.id}, reset to default`);
              }
            } else {
              const subUpdateData: any = { subscriptionStatus: "premium" };
              if (subscription.status === "trialing" && subscription.trial_end) {
                subUpdateData.subscriptionExpiresAt = new Date(subscription.trial_end * 1000);
              } else if (subscription.status === "active") {
                subUpdateData.subscriptionExpiresAt = null;
              } else if (subscription.status === "canceled" || subscription.status === "unpaid" || subscription.status === "past_due") {
                subUpdateData.subscriptionStatus = "free";
                subUpdateData.subscriptionExpiresAt = null;
              }
              await storage.updateUser(subUser.id, subUpdateData);
            }
          }
          break;
        }
        case "customer.subscription.deleted": {
          const subscription = event.data.object as Stripe.Subscription;
          const customerId = subscription.customer as string;
          const delUser = await storage.getUserByStripeCustomerId(customerId);
          if (delUser) {
            const deletedPriceId = subscription.items.data[0]?.price?.id;
            const isStorageSub = deletedPriceId && (
              (process.env.STRIPE_PRICE_ID_STORAGE_PLUS && deletedPriceId === process.env.STRIPE_PRICE_ID_STORAGE_PLUS) ||
              (process.env.STRIPE_PRICE_ID_STORAGE_BUSINESS && deletedPriceId === process.env.STRIPE_PRICE_ID_STORAGE_BUSINESS)
            );

            if (isStorageSub) {
              await storage.updateUser(delUser.id, { storageTier: "default" });
              console.log(`[Webhook] Storage subscription deleted for userId=${delUser.id}, reset to default`);
            } else {
              await storage.updateUser(delUser.id, {
                subscriptionStatus: "free",
                stripeSubscriptionId: null,
                subscriptionExpiresAt: null,
              });
            }
          }
          break;
        }
      }

      res.json({ received: true });
    } catch (error) {
      console.error("Error processing webhook:", error);
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  app.post("/api/user/accept-disclaimer", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      await storage.updateUser(userId, { disclaimerAcceptedAt: new Date() });
      res.json({ success: true });
    } catch (error) {
      console.error("Error accepting disclaimer:", error);
      res.status(500).json({ error: "Failed to accept disclaimer" });
    }
  });

  app.post("/api/user/welcome-seen", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      await storage.updateUser(userId, { welcomeSeenAt: new Date() });
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking welcome as seen:", error);
      res.status(500).json({ error: "Failed to mark welcome as seen" });
    }
  });

  app.patch("/api/user/settings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUserById(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Check if user has premium access for pro features
      const isTrialActive = user.subscriptionStatus === "trial" && user.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) > new Date();
      const isPro = user.subscriptionStatus === "premium" || user.subscriptionStatus === "project_room" || isTrialActive;
      
      const updateSchema = z.object({
        // Default upload settings (Pro)
        defaultVisibility: z.enum(["standard", "public", "private", "limited", "link_only"]).optional(),
        defaultAllowDownload: z.enum(["true", "false"]).optional(),
        defaultAllowIndexing: z.enum(["true", "false"]).optional(),
        defaultAllowCopying: z.enum(["true", "false"]).optional(),
        defaultAllowEmbedding: z.enum(["any", "none"]).optional(),
        applyToExisting: z.boolean().optional(),
        // Appearance settings (Pro)
        colorTheme: z.enum(["dark", "bright"]).optional(),
        logoType: z.enum(["default", "none", "custom"]).optional(),
        customLogoUrl: z.string().nullable().optional(),
        hideShareButton: z.enum(["true", "false"]).optional(),
        hideDownloadButton: z.enum(["true", "false"]).optional(),
        hideEmbedLink: z.enum(["true", "false"]).optional(),
        // Domain settings (Pro)
        subdomain: z.string().nullable().optional(),
        // Account settings (available to all users)
        firstName: z.string().nullable().optional(),
        lastName: z.string().nullable().optional(),
        profileImageUrl: z.string().nullable().optional(),
        nickname: z.string().nullable().optional(),
        visibleInCommunity: z.enum(["true", "false"]).optional(),
        // Company / NDA settings (available to all users)
        companyName: z.string().nullable().optional(),
        companyAddress: z.string().nullable().optional(),
        companyVat: z.string().nullable().optional(),
        companyPec: z.string().nullable().optional(),
        companyRole: z.string().nullable().optional(),
        companyTaxCode: z.string().nullable().optional(),
        companyLegalRep: z.string().nullable().optional(),
        companyEmail: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
      });

      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      // Extract settings to update
      const { applyToExisting, ...settings } = parsed.data;

      // Only allow Pro users to update pro settings
      if (!isPro) {
        const proFields = [
          "defaultVisibility", "defaultAllowDownload", "defaultAllowIndexing",
          "defaultAllowCopying", "defaultAllowEmbedding", "colorTheme", "logoType",
          "customLogoUrl", "hideShareButton", "hideDownloadButton", "hideEmbedLink", "subdomain"
        ];
        const hasProFields = proFields.some(f => (settings as any)[f] !== undefined);
        if (hasProFields) {
          return res.status(403).json({ error: "Premium subscription required for these settings" });
        }
      }

      // Update user
      const updatedUser = await storage.updateUser(userId, settings);

      // Apply settings to all existing documents if requested
      if (applyToExisting && isPro) {
        const docs = await storage.getDocumentsByUserId(userId);
        for (const doc of docs) {
          const docUpdate: any = {};
          if (settings.defaultVisibility) {
            docUpdate.visibility = settings.defaultVisibility;
          }
          if (settings.defaultAllowDownload) {
            docUpdate.allowDownload = settings.defaultAllowDownload === "true";
          }
          if (settings.defaultAllowIndexing) {
            docUpdate.allowIndexing = settings.defaultAllowIndexing === "true";
          }
          if (settings.defaultAllowCopying) {
            docUpdate.allowCopying = settings.defaultAllowCopying === "true";
          }
          if (settings.defaultAllowEmbedding) {
            docUpdate.allowEmbedding = settings.defaultAllowEmbedding;
          }
          if (Object.keys(docUpdate).length > 0) {
            await storage.updateDocument(doc.id, docUpdate);
          }
        }
      }

      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user settings:", error);
      res.status(500).json({ error: "Failed to update settings" });
    }
  });

  app.post("/api/user/change-password", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUserById(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const schema = z.object({
        currentPassword: z.string().optional(),
        newPassword: z.string().min(6),
        confirmPassword: z.string().min(6),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      if (parsed.data.newPassword !== parsed.data.confirmPassword) {
        return res.status(400).json({ error: "Le password non corrispondono" });
      }

      if (user.password) {
        if (!parsed.data.currentPassword) {
          return res.status(400).json({ error: "La password attuale è obbligatoria" });
        }
        const isValid = await comparePasswords(parsed.data.currentPassword, user.password);
        if (!isValid) {
          return res.status(400).json({ error: "La password attuale non è corretta" });
        }
      }

      const hashedPassword = await hashPassword(parsed.data.newPassword);
      await storage.updateUser(userId, { password: hashedPassword });

      res.json({ success: true });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(500).json({ error: "Failed to change password" });
    }
  });

  app.get("/api/users/directory", isAuthenticated, async (req: any, res) => {
    try {
      const fantasyAdjectives = [
        "Astuto", "Veloce", "Bianco", "Dorato", "Argento",
        "Furbo", "Rosso", "Bravo", "Nero", "Agile",
        "Forte", "Saggio", "Rapido", "Fiero", "Audace",
        "Nobile", "Scuro", "Lucente", "Selvaggio", "Antico",
        "Celeste", "Magico", "Vivace", "Elegante", "Silente",
      ];
      const fantasyNouns = [
        "Lupo", "Falco", "Orso", "Aquila", "Tigre",
        "Dragone", "Volpe", "Leone", "Panthera", "Cervo",
        "Gufo", "Corvo", "Fenice", "Grifone", "Pegaso",
        "Unicorno", "Serpente", "Delfino", "Lince", "Condor",
        "Cinghiale", "Toro", "Civetta", "Gatto", "Cavallo",
      ];

      const generateFantasyNickname = (userId: string): string => {
        let hash = 0;
        for (let i = 0; i < userId.length; i++) {
          hash = ((hash << 5) - hash) + userId.charCodeAt(i);
          hash = hash & hash;
        }
        const positiveHash = Math.abs(hash);
        const noun = fantasyNouns[positiveHash % fantasyNouns.length];
        const adj = fantasyAdjectives[Math.floor(positiveHash / fantasyNouns.length) % fantasyAdjectives.length];
        const suffix = String(positiveHash % 100).padStart(2, "0");
        return `${noun}${adj}${suffix}`;
      };

      const allUsers = await db.select({
        id: users.id,
        nickname: users.nickname,
        profileImageUrl: users.profileImageUrl,
        companyName: users.companyName,
      }).from(users).where(sql`(${users.visibleInCommunity} = 'true' OR ${users.visibleInCommunity} IS NULL)`);

      const result = allUsers.map((u) => ({
        ...u,
        nickname: u.nickname || generateFantasyNickname(u.id),
      }));

      res.json(result);
    } catch (error) {
      console.error("Error fetching user directory:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.post("/api/documents/share-to-user", isAuthenticated, async (req: any, res) => {
    try {
      const { documentId, recipientUserId } = req.body;
      if (!documentId || !recipientUserId) {
        return res.status(400).json({ error: "documentId and recipientUserId are required" });
      }
      const doc = await storage.getDocumentById(documentId);
      if (!doc) return res.status(404).json({ error: "Document not found" });
      if (doc.userId !== req.user.id) return res.status(403).json({ error: "Not your document" });

      const recipient = await storage.getUserById(recipientUserId);
      if (!recipient) return res.status(404).json({ error: "Recipient not found" });

      res.json({
        success: true,
        shareLink: `/d/${doc.shareId}`,
        recipientNickname: recipient.nickname,
      });
    } catch (error) {
      console.error("Error sharing document:", error);
      res.status(500).json({ error: "Failed to share document" });
    }
  });

  // Cancel subscription
  app.post("/api/stripe/cancel-subscription", isAuthenticated, async (req: any, res) => {
    if (!stripe) {
      return res.status(503).json({ error: "Stripe not configured" });
    }

    try {
      const user = await storage.getUserById(req.user.id);
      if (!user?.stripeSubscriptionId) {
        return res.status(400).json({ error: "No active subscription" });
      }

      await stripe.subscriptions.cancel(user.stripeSubscriptionId);
      
      await storage.updateUser(user.id, {
        subscriptionStatus: "free",
        stripeSubscriptionId: null,
        subscriptionExpiresAt: null,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Error canceling subscription:", error);
      res.status(500).json({ error: "Failed to cancel subscription" });
    }
  });

  app.post("/api/documents/detect-nda-fields", isAuthenticated, async (req: any, res) => {
    try {
      const bodySchema = z.object({
        ndaDocumentPath: z.string().min(1),
      });
      const parsed = bodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "ndaDocumentPath is required" });
      }

      if (!parsed.data.ndaDocumentPath.startsWith("/objects/")) {
        return res.status(400).json({ error: "Invalid document path" });
      }

      const { detectTemplateFields } = await import("./pdf-template-detector");
      const file = await objectStorageService.getObjectEntityFile(parsed.data.ndaDocumentPath);
      const [pdfBuffer] = await file.download();

      const fields = await detectTemplateFields(Buffer.from(pdfBuffer));
      res.json({ fields });
    } catch (error) {
      console.error("Error detecting NDA template fields:", error);
      res.status(500).json({ error: "Failed to detect template fields" });
    }
  });

  app.post("/api/documents/request-signature/:shareId", async (req, res) => {
    try {
      const { shareId } = req.params;
      const schema = z.object({
        email: z.string().email(),
        name: z.string().min(1),
        templateData: z.record(z.string(), z.string()).optional(),
        receivingCompany: z.string().optional(),
        receivingAddress: z.string().optional(),
        receivingVat: z.string().optional(),
        receivingRole: z.string().optional(),
        signingPlace: z.string().optional(),
        receivingPec: z.string().optional(),
      });

      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body" });
      }

      const doc = await storage.getDocumentByShareId(shareId);
      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      const settings = await getEffectiveSettings(doc);
      if (!settings.requiresSignature) {
        return res.status(400).json({ error: "This document does not require a signature" });
      }

      const existingSignature = await storage.getSignatureRecord(shareId, parsed.data.email);
      if (existingSignature) {
        return res.json({ alreadySigned: true });
      }

      let ndaDocumentUrl: string | undefined;
      let ndaDocumentPathForEnvelope = settings.ndaDocumentPath;

      if (settings.ndaDocumentPath) {
        const templateFieldsStr = (doc as any).ndaTemplateFields || (settings as any).ndaTemplateFields;
        const hasTemplateData = parsed.data.templateData && Object.keys(parsed.data.templateData).length > 0;

        if (hasTemplateData && templateFieldsStr) {
          try {
            const { detectTemplateFields } = await import("./pdf-template-detector");
            const { fillPdfTemplate } = await import("./pdf-template-filler");

            const templateFields = JSON.parse(templateFieldsStr);
            const ndaFile = await objectStorageService.getObjectEntityFile(settings.ndaDocumentPath!);
            const [pdfBuffer] = await ndaFile.download();
            const filledPdf = await fillPdfTemplate(Buffer.from(pdfBuffer), templateFields, parsed.data.templateData!);

            let entityDir = objectStorageService.getPrivateObjectDir();
            if (!entityDir.endsWith("/")) entityDir += "/";
            const filledObjectId = randomUUID();
            const fullFilledPath = `${entityDir}filled-nda/${filledObjectId}`;
            const pathWithSlash = fullFilledPath.startsWith("/") ? fullFilledPath : `/${fullFilledPath}`;
            const pathParts = pathWithSlash.split("/");
            const bucketName = pathParts[1];
            const objectName = pathParts.slice(2).join("/");
            const bucket = objectStorageClient.bucket(bucketName);
            const filledFile = bucket.file(objectName);
            await filledFile.save(filledPdf, { contentType: "application/pdf" });
            const filledPath = `/objects/filled-nda/${filledObjectId}`;

            ndaDocumentUrl = await objectStorageService.getSignedReadUrl(filledPath, 3600);
            ndaDocumentPathForEnvelope = filledPath;
          } catch (fillError) {
            console.error("Error filling PDF template, using original:", fillError);
            ndaDocumentUrl = await objectStorageService.getSignedReadUrl(settings.ndaDocumentPath, 3600);
          }
        } else {
          ndaDocumentUrl = await objectStorageService.getSignedReadUrl(settings.ndaDocumentPath, 3600);
        }
      } else if (settings.requiresSignature) {
        try {
          const owner = await storage.getUserById(doc.userId);
          const { generateStandardNdaPdf } = await import("./nda-standard-template");
          type NdaTemplateData = import("./nda-standard-template").NdaTemplateData;

          const todayFormatted = new Date().toLocaleDateString('it-IT', { day: '2-digit', month: 'long', year: 'numeric' });

          const standardTemplateData: NdaTemplateData = {
            disclosingCompany: owner?.companyName || `${owner?.firstName || ''} ${owner?.lastName || ''}`.trim() || 'N/A',
            disclosingAddress: owner?.companyAddress || 'N/A',
            disclosingVat: owner?.companyVat || 'N/A',
            disclosingTaxCode: owner?.companyTaxCode || 'N/A',
            disclosingRepresentative: owner?.companyLegalRep || `${owner?.firstName || ''} ${owner?.lastName || ''}`.trim() || 'N/A',
            disclosingRole: owner?.companyRole || 'N/A',
            disclosingEmail: owner?.companyEmail || owner?.email || 'N/A',
            disclosingPec: owner?.companyPec || 'N/A',
            receivingFullname: parsed.data.name,
            receivingCompany: parsed.data.receivingCompany || 'N/A',
            receivingAddress: parsed.data.receivingAddress || 'N/A',
            receivingVat: parsed.data.receivingVat || 'N/A',
            receivingEmail: parsed.data.email,
            receivingRole: parsed.data.receivingRole || 'N/A',
            receivingPec: parsed.data.receivingPec || 'N/A',
            effectiveDate: todayFormatted,
            signingDate: todayFormatted,
            signingPlace: parsed.data.signingPlace || 'N/A',
          };

          const pdfBuffer = await generateStandardNdaPdf(standardTemplateData);

          let entityDir = objectStorageService.getPrivateObjectDir();
          if (!entityDir.endsWith("/")) entityDir += "/";
          const filledObjectId = randomUUID();
          const fullFilledPath = `${entityDir}standard-nda/${filledObjectId}`;
          const pathWithSlash = fullFilledPath.startsWith("/") ? fullFilledPath : `/${fullFilledPath}`;
          const pathParts = pathWithSlash.split("/");
          const bucketName = pathParts[1];
          const objectName = pathParts.slice(2).join("/");
          const bucket = objectStorageClient.bucket(bucketName);
          const file = bucket.file(objectName);
          await file.save(pdfBuffer, { contentType: "application/pdf" });
          const filledPath = `/objects/standard-nda/${filledObjectId}`;
          ndaDocumentUrl = await objectStorageService.getSignedReadUrl(filledPath, 3600);
          ndaDocumentPathForEnvelope = filledPath;
        } catch (standardNdaError) {
          console.error("Error generating standard NDA template:", standardNdaError);
        }
      }

      const protocol = req.headers['x-forwarded-proto'] || 'https';
      const host = req.get('host') || 'localhost:5000';
      const appDomain = `${protocol}://${host}`;

      const ndaText = settings.ndaText || "This document is confidential. By signing, you agree not to disclose, copy, or distribute its content to any third party without prior written consent.";

      const isStandardTemplate = settings.requiresSignature && !settings.ndaDocumentPath;

      const result = await signatureApiService.createNdaEnvelope({
        signerEmail: parsed.data.email,
        signerName: parsed.data.name,
        ndaText,
        ndaDocumentUrl,
        ndaDocumentPath: ndaDocumentPathForEnvelope,
        signatureFields: settings.signatureFields,
        shareId,
        appDomain,
        useStandardTemplate: isStandardTemplate,
      });

      await storage.createSignatureRecord({
        documentId: doc.id,
        shareId,
        signerEmail: parsed.data.email,
        signerName: parsed.data.name,
        envelopeId: result.envelopeId,
        status: "pending",
      });

      res.json({
        ceremonyUrl: result.ceremonyUrl,
        envelopeId: result.envelopeId,
      });
    } catch (error) {
      console.error("Error requesting signature:", error);
      res.status(500).json({ error: "Failed to create signature request" });
    }
  });

  app.post("/api/webhooks/signatureapi", async (req, res) => {
    try {
      const event = req.body;
      console.log("SignatureAPI webhook received:", event.type, event.data?.envelope_id);

      if (event.type === "recipient.completed" || event.type === "envelope.completed") {
        const envelopeId = event.data?.envelope_id;
        if (envelopeId) {
          const record = await storage.getSignatureRecordByEnvelopeId(envelopeId);
          if (record) {
            await storage.updateSignatureRecord(record.id, {
              status: "completed",
              signedAt: new Date(),
            });
            console.log(`Signature completed for envelope ${envelopeId}`);
          }
        }
      }

      res.status(200).json({ received: true });
    } catch (error) {
      console.error("Webhook error:", error);
      res.status(200).json({ received: true });
    }
  });

  app.get("/api/documents/signature-status/:shareId", async (req, res) => {
    try {
      const { shareId } = req.params;
      const email = req.query.email as string;

      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      const record = await storage.getSignatureRecord(shareId, email);
      res.json({ signed: !!record });
    } catch (error) {
      console.error("Error checking signature status:", error);
      res.status(500).json({ error: "Failed to check signature status" });
    }
  });

  // ==========================================
  // PROJECT ROOMS
  // ==========================================

  // Public: get all active funding project rooms for the marketplace
  async function ensureDemoProjectsExist() {
    try {
      const rooms = await storage.getPublicActiveProjectRooms();
      const existingNames = rooms.map(r => r.name);

      const demoUserId = "demo-system";
      const demoProjects = getDemoProjectsData(demoUserId);
      const demoNames = demoProjects.projects.map(p => p.name);
      const allDemoExist = demoNames.every(name => existingNames.includes(name));
      if (allDemoExist) return;

      console.log("[demo-seed] Seeding missing demo projects...", { existingNames, demoNames });

      for (const project of demoProjects.projects) {
        if (existingNames.includes(project.name)) continue;
        console.log("[demo-seed] Creating project:", project.name);
        const room = await storage.createProjectRoom(project);
        const commitments = demoProjects.commitments[project.name] || [];
        for (const c of commitments) {
          await storage.createCommitment({
            projectRoomId: room.id,
            investorName: c.investorName,
            investorEmail: c.investorEmail,
            amount: c.amount,
            status: c.status,
            displayPreference: c.displayPreference,
            note: c.note || "",
          });
        }
        console.log("[demo-seed] Created project:", project.name, "with", commitments.length, "commitments");
      }
      console.log("[demo-seed] Seeding complete");
    } catch (error) {
      console.error("[demo-seed] Error seeding demo projects:", error);
    }
  }

  function getDemoProjectsData(userId: string) {
    type CommitmentData = { investorName: string; investorEmail: string; amount: number; status: "interested" | "soft_committed" | "confirmed"; displayPreference: "full_name" | "anonymous" | "founder_only"; note?: string };
    const projects = [
      {
        userId,
        projectType: "funding" as const,
        name: "GreenVolt Energy",
        oneLiner: "Energia rinnovabile decentralizzata per condomini e PMI italiane",
        description: "GreenVolt Energy sta rivoluzionando il mercato energetico italiano con una piattaforma SaaS che consente a condomini e piccole-medie imprese di creare, gestire e monetizzare comunita energetiche rinnovabili (CER). La nostra tecnologia proprietaria ottimizza la distribuzione dell'energia solare prodotta localmente, riducendo i costi energetici fino al 35% e accelerando la transizione green.",
        problem: "L'Italia ha oltre 1.2 milioni di condomini e 4.4 milioni di PMI che pagano bollette energetiche sempre piu elevate. Le comunita energetiche rinnovabili rappresentano una soluzione concreta ma la complessita burocratica, tecnica e gestionale ne rallenta l'adozione. Solo il 2% dei potenziali partecipanti ha aderito a una CER.",
        solution: "GreenVolt offre una piattaforma all-in-one che semplifica l'intero processo: dalla simulazione del risparmio alla gestione amministrativa, dal monitoraggio in tempo reale alla distribuzione automatica degli incentivi GSE. Il nostro algoritmo AI prevede la produzione solare e ottimizza i consumi condominiali.",
        businessModel: "SaaS B2B con abbonamento mensile per condominio/PMI (da 99 a 499 EUR/mese in base alla dimensione). Revenue share del 5% sugli incentivi GSE gestiti. Margine lordo atteso: 78%.",
        market: "TAM: 8.5 miliardi EUR (mercato CER europeo al 2030). SAM: 1.2 miliardi EUR (Italia). SOM: 120 milioni EUR (primi 5 anni, target 10% quota mercato italiano).",
        traction: "47 CER attive gestite, 2.300 utenti sulla piattaforma, 180K EUR ARR, crescita MoM del 22%. Partnership con 3 utility regionali e 12 amministratori condominiali.",
        stage: "Seed",
        sector: "CleanTech / Energy",
        website: "https://greenvolt.energy",
        registrationDate: "2024-03-15",
        currency: "EUR",
        teamMembers: JSON.stringify([{name:"Marco Bellini",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/marcobellini"},{name:"Sara Conti",role:"CTO & Co-Founder",linkedIn:"https://linkedin.com/in/saraconti"},{name:"Luca Ferretti",role:"COO",linkedIn:"https://linkedin.com/in/lucaferretti"},{name:"Giulia Marchetti",role:"Head of Sales",linkedIn:"https://linkedin.com/in/giuliamarchetti"}]),
        kpis: JSON.stringify([{label:"ARR",value:"180.000 EUR"},{label:"CER Attive",value:"47"},{label:"Utenti",value:"2.300"},{label:"Crescita MoM",value:"22%"},{label:"Churn Rate",value:"2.1%"},{label:"CAC Payback",value:"4 mesi"}]),
        targetRaise: 150000000,
        instrument: "SAFE",
        valuationType: "pre-money",
        valuation: 800000000,
        capDiscount: JSON.stringify({cap:"8000000",discount:"20"}),
        minTicket: 2500000,
        maxTicket: 25000000,
        useOfFunds: JSON.stringify([{category:"Sviluppo Prodotto",percentage:35},{category:"Sales & Marketing",percentage:30},{category:"Team",percentage:25},{category:"Operations",percentage:10}]),
        visibility: "public" as const,
        showCommitments: true,
        commitmentVisibility: "amount_only" as const,
        status: "active" as const,
        commitmentDeadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      },
      {
        userId,
        projectType: "funding" as const,
        name: "MediScan AI",
        oneLiner: "Diagnostica medica potenziata dall'intelligenza artificiale per cliniche e ospedali",
        description: "MediScan AI sviluppa software di diagnostica per immagini basato su deep learning che assiste radiologi e medici nell'identificazione precoce di patologie. Il nostro sistema analizza radiografie, TAC e risonanze magnetiche con una precisione del 97.3%, riducendo i tempi di refertazione del 60%.",
        problem: "In Italia mancano circa 3.000 radiologi rispetto al fabbisogno. I tempi di attesa per una refertazione possono superare le 3 settimane nel pubblico. Gli errori diagnostici costano al SSN oltre 2.8 miliardi di euro l'anno.",
        solution: "MediScan AI non sostituisce il medico ma lo potenzia: il nostro algoritmo pre-analizza le immagini, evidenzia le anomalie con heatmap e suggerisce diagnosi differenziali con livello di confidenza. Il radiologo conferma o corregge in pochi minuti invece che in ore.",
        businessModel: "SaaS B2B con licenza annuale per postazione (12.000 - 36.000 EUR/anno). Pay-per-scan per cliniche con volumi variabili (8-15 EUR/scan). Margine lordo: 82%.",
        market: "TAM: 15 miliardi EUR (AI diagnostica globale al 2028). SAM: 1.8 miliardi EUR (Europa). SOM: 90 milioni EUR (Italia e DACH nei primi 5 anni).",
        traction: "12 ospedali pilota attivi (8 pubblici, 4 privati), 890K immagini analizzate, 320K EUR ARR, 3 pubblicazioni scientifiche peer-reviewed.",
        stage: "Pre-Series A",
        sector: "HealthTech / AI",
        website: "https://mediscan.ai",
        registrationDate: "2023-09-01",
        currency: "EUR",
        teamMembers: JSON.stringify([{name:"Dr. Alessandro Russo",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/alessandrorusso"},{name:"Dr.ssa Elena Vitali",role:"Chief Medical Officer",linkedIn:"https://linkedin.com/in/elenavitali"},{name:"Davide Colombo",role:"CTO",linkedIn:"https://linkedin.com/in/davidecolombo"},{name:"Francesca Rizzo",role:"VP Business Dev",linkedIn:"https://linkedin.com/in/francescarizzo"},{name:"Prof. Roberto Mancini",role:"Scientific Advisor",linkedIn:"https://linkedin.com/in/robertomancini"}]),
        kpis: JSON.stringify([{label:"ARR",value:"320.000 EUR"},{label:"Ospedali Pilota",value:"12"},{label:"Immagini Analizzate",value:"890K+"},{label:"Precisione",value:"97.3%"},{label:"Riduzione Tempi",value:"-60%"},{label:"NPS",value:"78"}]),
        targetRaise: 200000000,
        instrument: "Equity",
        valuationType: "pre-money",
        valuation: 1500000000,
        minTicket: 5000000,
        maxTicket: 50000000,
        useOfFunds: JSON.stringify([{category:"R&D e Certificazione",percentage:40},{category:"Espansione Commerciale",percentage:25},{category:"Team",percentage:20},{category:"Regulatory & Legal",percentage:15}]),
        visibility: "public" as const,
        showCommitments: true,
        commitmentVisibility: "full" as const,
        status: "active" as const,
        commitmentDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
      {
        userId,
        projectType: "funding" as const,
        name: "Tastify",
        oneLiner: "La piattaforma che digitalizza la filiera enogastronomica italiana",
        description: "Tastify connette produttori artigianali italiani di eccellenza con ristoranti, enoteche e negozi gourmet attraverso un marketplace B2B intelligente. La nostra piattaforma utilizza AI per matchare domanda e offerta, gestire la logistica a temperatura controllata e garantire tracciabilita completa dal campo alla tavola.",
        problem: "I produttori artigianali italiani (oltre 45.000) faticano ad accedere al mercato HoReCa, dominato da grandi distributori con margini compressi. Il 68% dei ristoratori dichiara difficolta nel trovare prodotti artigianali di qualita con consegne affidabili.",
        solution: "Tastify elimina gli intermediari con un marketplace B2B che offre: catalogo curato con oltre 8.000 prodotti DOP/IGP/Bio, logistica integrata con cold chain tracking, pagamenti a 30gg per i ristoratori e anticipo a 7gg per i produttori.",
        businessModel: "Commissione del 12-18% sulle transazioni. Abbonamento Premium per produttori (149 EUR/mese) con analytics avanzate e visibilita prioritaria. Margine lordo: 45% (inclusa logistica).",
        market: "TAM: 28 miliardi EUR (distribuzione food B2B Italia). SAM: 4.2 miliardi EUR (segmento artigianale/premium). SOM: 210 milioni EUR GMV entro 5 anni.",
        traction: "GMV cumulativo 2.8M EUR, 420 produttori attivi, 1.100 ristoranti/buyer registrati, AOV 380 EUR, tasso di riordino 72%, operativi in 4 regioni.",
        stage: "Seed",
        sector: "FoodTech / Marketplace",
        website: "https://tastify.it",
        registrationDate: "2024-01-20",
        currency: "EUR",
        teamMembers: JSON.stringify([{name:"Chiara Bianchi",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/chiarabianchi"},{name:"Paolo Moretti",role:"CTO & Co-Founder",linkedIn:"https://linkedin.com/in/paolomoretti"},{name:"Andrea Galli",role:"Head of Operations",linkedIn:"https://linkedin.com/in/andreagalli"}]),
        kpis: JSON.stringify([{label:"GMV Cumulativo",value:"2.8M EUR"},{label:"Produttori Attivi",value:"420"},{label:"Buyer Registrati",value:"1.100"},{label:"Tasso Riordino",value:"72%"},{label:"AOV",value:"380 EUR"},{label:"Regioni Attive",value:"4"}]),
        targetRaise: 180000000,
        instrument: "SAFE",
        valuationType: "post-money",
        valuation: 1000000000,
        capDiscount: JSON.stringify({cap:"10000000",discount:"15"}),
        minTicket: 2000000,
        maxTicket: 30000000,
        useOfFunds: JSON.stringify([{category:"Espansione Geografica",percentage:30},{category:"Tecnologia",percentage:25},{category:"Logistica",percentage:25},{category:"Team & Marketing",percentage:20}]),
        visibility: "public" as const,
        showCommitments: true,
        commitmentVisibility: "amount_only" as const,
        status: "active" as const,
        commitmentDeadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
      },
      {
        userId,
        projectType: "funding" as const,
        name: "LegalMind",
        oneLiner: "L'assistente AI per studi legali e direzioni affari legali",
        description: "LegalMind e una piattaforma di Legal AI che automatizza l'analisi documentale, la redazione contrattuale e la ricerca giurisprudenziale per studi legali e corporate legal departments. Il nostro LLM proprietario, addestrato su 2 milioni di documenti legali italiani ed europei, comprende il linguaggio giuridico con precisione senza precedenti.",
        problem: "Gli avvocati italiani dedicano il 65% del loro tempo ad attivita ripetitive: ricerca giurisprudenziale, analisi di contratti e due diligence documentale. In Italia operano oltre 240.000 avvocati e 5.000 studi legali strutturati.",
        solution: "LegalMind offre tre moduli: (1) Contract Analyzer - analisi automatica di contratti con identificazione di clausole critiche; (2) Legal Research - ricerca giurisprudenziale intelligente con sintesi automatica; (3) Draft Assistant - generazione assistita di bozze contrattuali.",
        businessModel: "SaaS con abbonamento per utente (290-590 EUR/mese per avvocato). Enterprise per studi con 10+ utenti. Pay-per-use per due diligence massive. Margine lordo: 85%.",
        market: "TAM: 12 miliardi EUR (Legal Tech globale al 2027). SAM: 1.5 miliardi EUR (Europa Occidentale). SOM: 75 milioni EUR (Italia nei primi 5 anni).",
        traction: "38 studi legali clienti (tra cui 5 top-50 italiani), 420 utenti attivi, 85K documenti analizzati, 510K EUR ARR, NPS 82, retention 96%.",
        stage: "Series A",
        sector: "LegalTech / AI",
        website: "https://legalmind.ai",
        registrationDate: "2023-04-10",
        currency: "EUR",
        teamMembers: JSON.stringify([{name:"Avv. Stefano De Luca",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/stefanodeluca"},{name:"Maria Fontana",role:"CTO & Co-Founder",linkedIn:"https://linkedin.com/in/mariafontana"},{name:"Avv. Giovanni Rossi",role:"Chief Legal Officer",linkedIn:"https://linkedin.com/in/giovannirossi"},{name:"Laura Benedetti",role:"VP Sales",linkedIn:"https://linkedin.com/in/laurabenedetti"},{name:"Dr. Tommaso Ricci",role:"Head of AI Research",linkedIn:"https://linkedin.com/in/tommasoricci"}]),
        kpis: JSON.stringify([{label:"ARR",value:"510.000 EUR"},{label:"Studi Clienti",value:"38"},{label:"Utenti Attivi",value:"420"},{label:"Documenti Analizzati",value:"85K+"},{label:"Retention",value:"96%"},{label:"NPS",value:"82"}]),
        targetRaise: 400000000,
        instrument: "Equity",
        valuationType: "pre-money",
        valuation: 2000000000,
        minTicket: 10000000,
        maxTicket: 80000000,
        useOfFunds: JSON.stringify([{category:"AI & Prodotto",percentage:35},{category:"Go-to-Market",percentage:30},{category:"Team",percentage:20},{category:"Infrastruttura",percentage:15}]),
        visibility: "public" as const,
        showCommitments: true,
        commitmentVisibility: "full" as const,
        status: "active" as const,
        commitmentDeadline: new Date(Date.now() + 38 * 24 * 60 * 60 * 1000),
      },
      {
        userId,
        projectType: "funding" as const,
        name: "AgroSense",
        oneLiner: "Agricoltura di precisione con sensori IoT e AI per ottimizzare rese e risorse idriche",
        description: "AgroSense sta trasformando l'agricoltura italiana con una rete di sensori IoT proprietari e algoritmi di intelligenza artificiale che monitorano in tempo reale suolo, microclima e salute delle colture. La piattaforma fornisce raccomandazioni predittive su irrigazione, fertilizzazione e trattamenti, permettendo agli agricoltori di aumentare le rese del 25% riducendo il consumo idrico del 40%.",
        problem: "L'agricoltura italiana consuma il 50% delle risorse idriche nazionali, con sprechi stimati al 30%. Il cambiamento climatico sta rendendo le stagioni sempre piu imprevedibili: nel 2024, la siccita ha causato perdite per 6 miliardi di euro al settore primario. L'80% delle aziende agricole italiane non utilizza ancora tecnologie digitali.",
        solution: "AgroSense installa stazioni di monitoraggio wireless a basso costo (299 EUR/unita) che rilevano 14 parametri ambientali. Il nostro motore AI integra dati satellitari, previsioni meteo e storico colturale per generare piani d'azione giornalieri via app mobile. Il sistema e plug-and-play: installazione in 15 minuti senza competenze tecniche.",
        businessModel: "Hardware-as-a-Service con canone mensile (49-199 EUR/mese per ettaro monitorato). Margine lordo hardware: 55%. Margine lordo SaaS: 88%. Revenue ricorrente al 92%. Upselling su consulenza agronomica AI premium.",
        market: "TAM: 12.8 miliardi EUR (precision farming Europa al 2030). SAM: 2.1 miliardi EUR (Italia e Spagna). SOM: 150 milioni EUR (primi 5 anni, focus vite, olivo, ortofrutta).",
        traction: "380 aziende agricole attive, 12.000 ettari monitorati, 720K EUR ARR, crescita trimestrale del 35%. Partnership con Coldiretti e 2 consorzi di bonifica. Risultati misurati: +25% resa media, -40% consumo acqua.",
        stage: "Seed",
        sector: "AgriTech / IoT",
        website: "https://agrosense.it",
        registrationDate: "2024-06-01",
        currency: "EUR",
        teamMembers: JSON.stringify([{name:"Dr. Federico Moro",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/federicomoro"},{name:"Ing. Valentina Greco",role:"CTO & Co-Founder",linkedIn:"https://linkedin.com/in/valentinagreco"},{name:"Marco Ferrara",role:"VP Hardware Engineering",linkedIn:"https://linkedin.com/in/marcoferrara"},{name:"Dr.ssa Silvia Colombo",role:"Head of Agronomy AI",linkedIn:"https://linkedin.com/in/silviacolombo"}]),
        kpis: JSON.stringify([{label:"ARR",value:"720.000 EUR"},{label:"Aziende Attive",value:"380"},{label:"Ettari Monitorati",value:"12.000"},{label:"Crescita QoQ",value:"35%"},{label:"Risparmio Idrico",value:"-40%"},{label:"Aumento Resa",value:"+25%"}]),
        targetRaise: 200000000,
        instrument: "SAFE",
        valuationType: "pre-money",
        valuation: 1200000000,
        capDiscount: JSON.stringify({cap:"12000000",discount:"20"}),
        minTicket: 2500000,
        maxTicket: 30000000,
        useOfFunds: JSON.stringify([{category:"R&D Hardware & AI",percentage:30},{category:"Go-to-Market Italia",percentage:25},{category:"Espansione Spagna",percentage:20},{category:"Team",percentage:15},{category:"Operations",percentage:10}]),
        visibility: "public" as const,
        showCommitments: true,
        commitmentVisibility: "full" as const,
        status: "active" as const,
        commitmentDeadline: new Date(Date.now() + 55 * 24 * 60 * 60 * 1000),
      },
      {
        userId,
        projectType: "funding" as const,
        name: "FinFlow",
        oneLiner: "Open banking e gestione finanziaria automatizzata per PMI italiane",
        description: "FinFlow e la piattaforma di gestione finanziaria next-gen per le piccole e medie imprese italiane. Aggreghiamo conti bancari, fatture elettroniche e flussi di cassa in un'unica dashboard intelligente. Il nostro motore AI prevede la liquidita a 90 giorni, automatizza la riconciliazione bancaria e suggerisce le migliori opzioni di finanziamento in tempo reale tramite un marketplace di lender integrato.",
        problem: "Le PMI italiane (3.9 milioni di imprese) gestiscono ancora la tesoreria con Excel nel 72% dei casi. Il 45% subisce crisi di liquidita evitabili per mancanza di visibilita sui flussi di cassa. L'accesso al credito richiede in media 47 giorni con documentazione cartacea e processi frammentati.",
        solution: "FinFlow si collega in 2 minuti a qualsiasi banca italiana via PSD2 Open Banking. Importa automaticamente fatture dal Sistema di Interscambio (SDI), riconcilia movimenti con AI (precisione 99.2%), e genera previsioni di cassa predittive. Il marketplace finanziario confronta offerte di 18 istituti per anticipo fatture, prestiti e linee di credito.",
        businessModel: "Freemium SaaS: piano gratuito fino a 2 conti bancari, Pro 79 EUR/mese, Business 199 EUR/mese, Enterprise custom. Revenue share del 0.3-0.8% su finanziamenti intermediati via marketplace. Margine lordo SaaS: 90%. Margine marketplace: 75%.",
        market: "TAM: 22 miliardi EUR (financial management software PMI Europa). SAM: 3.8 miliardi EUR (Italia). SOM: 190 milioni EUR (primi 5 anni).",
        traction: "4.200 PMI registrate, 1.800 utenti attivi mensili, 480K EUR ARR, 38M EUR di finanziamenti intermediati, NPS 74, crescita MoM del 18%. Integrazione con 95% delle banche italiane.",
        stage: "Pre-Series A",
        sector: "FinTech / B2B SaaS",
        website: "https://finflow.it",
        registrationDate: "2023-11-15",
        currency: "EUR",
        teamMembers: JSON.stringify([{name:"Andrea Martini",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/andreamartini"},{name:"Dr.ssa Claudia Neri",role:"CTO & Co-Founder",linkedIn:"https://linkedin.com/in/claudianeri"},{name:"Roberto Bassi",role:"Chief Revenue Officer",linkedIn:"https://linkedin.com/in/robertobassi"},{name:"Elisa Caruso",role:"Head of Product",linkedIn:"https://linkedin.com/in/elisacaruso"},{name:"Dott. Fabio Rinaldi",role:"Head of Risk & Compliance",linkedIn:"https://linkedin.com/in/fabiorinaldi"}]),
        kpis: JSON.stringify([{label:"ARR",value:"480.000 EUR"},{label:"PMI Registrate",value:"4.200"},{label:"MAU",value:"1.800"},{label:"Finanziamenti Intermediati",value:"38M EUR"},{label:"Crescita MoM",value:"18%"},{label:"NPS",value:"74"}]),
        targetRaise: 300000000,
        instrument: "Equity",
        valuationType: "pre-money",
        valuation: 1800000000,
        minTicket: 5000000,
        maxTicket: 50000000,
        useOfFunds: JSON.stringify([{category:"Prodotto & Tecnologia",percentage:35},{category:"Sales & Marketing",percentage:25},{category:"Licenze Bancarie & Compliance",percentage:20},{category:"Team",percentage:15},{category:"Operations",percentage:5}]),
        visibility: "public" as const,
        showCommitments: true,
        commitmentVisibility: "amount_only" as const,
        status: "active" as const,
        commitmentDeadline: new Date(Date.now() + 42 * 24 * 60 * 60 * 1000),
      },
      {
        userId,
        projectType: "funding" as const,
        name: "EduVerse",
        oneLiner: "Formazione professionale immersiva in realta virtuale per aziende e istituti tecnici",
        description: "EduVerse crea ambienti di formazione in realta virtuale per settori ad alto rischio e alta complessita: manifatturiero, energia, healthcare e costruzioni. I nostri simulatori VR permettono ai lavoratori di esercitarsi in scenari realistici senza rischi, riducendo gli infortuni del 68% e i tempi di formazione del 45%. La piattaforma include un LMS completo con analytics avanzate sulle performance.",
        problem: "In Italia si verificano oltre 560.000 infortuni sul lavoro all'anno (INAIL 2024), con costi diretti e indiretti stimati in 45 miliardi di euro. La formazione tradizionale (aula + on-the-job) e costosa, lenta e spesso inefficace: il 60% dei contenuti viene dimenticato entro 48 ore.",
        solution: "EduVerse offre una libreria di oltre 200 scenari VR pre-costruiti per i settori piu critici, piu un editor no-code che permette alle aziende di creare scenari custom in 48 ore. I visori vengono forniti in comodato d'uso. Il sistema traccia ogni azione dell'allievo e genera report di competenza certificabili per la compliance normativa.",
        businessModel: "SaaS B2B con licenza per utente (35-85 EUR/utente/mese). Setup e personalizzazione scenari: 5.000-25.000 EUR una tantum. Noleggio hardware VR: 120 EUR/visore/mese. Margine lordo software: 82%. Margine lordo complessivo: 65%.",
        market: "TAM: 18 miliardi EUR (corporate VR training globale al 2028). SAM: 2.4 miliardi EUR (Europa). SOM: 120 milioni EUR (Italia, DACH, Francia nei primi 5 anni).",
        traction: "62 clienti enterprise (tra cui Enel, Leonardo, Humanitas), 8.500 utenti formati, 890K EUR ARR, riduzione infortuni misurata -68% nei clienti attivi da 12+ mesi, 3 brevetti depositati.",
        stage: "Series A",
        sector: "EdTech / VR / Enterprise",
        website: "https://eduverse.tech",
        registrationDate: "2023-06-20",
        currency: "EUR",
        teamMembers: JSON.stringify([{name:"Ing. Lorenzo Pellegrini",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/lorenzopellegrini"},{name:"Dr.ssa Marta Savoia",role:"CTO & Co-Founder",linkedIn:"https://linkedin.com/in/martasavoia"},{name:"Prof. Giorgio Amato",role:"Chief Learning Officer",linkedIn:"https://linkedin.com/in/giorgioamato"},{name:"Simone Valenti",role:"VP Enterprise Sales",linkedIn:"https://linkedin.com/in/simonev"},{name:"Anna Costanzo",role:"Head of Content",linkedIn:"https://linkedin.com/in/annacostanzo"}]),
        kpis: JSON.stringify([{label:"ARR",value:"890.000 EUR"},{label:"Clienti Enterprise",value:"62"},{label:"Utenti Formati",value:"8.500"},{label:"Scenari VR",value:"200+"},{label:"Riduzione Infortuni",value:"-68%"},{label:"Brevetti",value:"3"}]),
        targetRaise: 350000000,
        instrument: "Equity",
        valuationType: "pre-money",
        valuation: 2000000000,
        minTicket: 10000000,
        maxTicket: 70000000,
        useOfFunds: JSON.stringify([{category:"R&D e Contenuti VR",percentage:30},{category:"Espansione Internazionale",percentage:25},{category:"Sales Enterprise",percentage:20},{category:"Team",percentage:15},{category:"Hardware & Infrastruttura",percentage:10}]),
        visibility: "public" as const,
        showCommitments: true,
        commitmentVisibility: "full" as const,
        status: "active" as const,
        commitmentDeadline: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000),
      },
      {
        userId,
        projectType: "funding" as const,
        name: "LogiChain",
        oneLiner: "Ottimizzazione last-mile delivery con AI predittiva per e-commerce e GDO",
        description: "LogiChain rivoluziona la logistica dell'ultimo miglio in Italia con una piattaforma AI che ottimizza in tempo reale percorsi, carichi e orari di consegna. Il nostro algoritmo proprietario combina dati di traffico, meteo, storico consegne e preferenze dei destinatari per ridurre i costi logistici del 32% e le emissioni di CO2 del 28%. Integrazione nativa con tutti i principali e-commerce e gestionale di magazzino.",
        problem: "Il last-mile delivery rappresenta il 53% del costo totale di spedizione. In Italia, il 23% delle consegne e-commerce fallisce al primo tentativo (destinatario assente), generando costi di ri-consegna di 8-15 EUR per pacco. I corrieri percorrono in media il 30% di km in piu del necessario per inefficienze di routing.",
        solution: "LogiChain ottimizza l'intera catena: (1) Predictive Delivery - prevede la finestra oraria ottimale per ogni destinatario con 94% di accuratezza; (2) Smart Routing - calcola percorsi dinamici che si aggiornano in tempo reale; (3) Load Optimizer - massimizza il carico di ogni veicolo; (4) Green Dashboard - traccia e certifica la riduzione di CO2.",
        businessModel: "Pay-per-delivery: 0.15-0.35 EUR per pacco ottimizzato. Piano Enterprise: abbonamento mensile da 2.000 EUR per flotte dedicate. API per integrazioni custom: 0.02 EUR/chiamata. Margine lordo: 72%.",
        market: "TAM: 25 miliardi EUR (last-mile logistics tech Europa al 2029). SAM: 3.5 miliardi EUR (Italia e Sud Europa). SOM: 175 milioni EUR (primi 5 anni).",
        traction: "18 clienti attivi (tra cui BRT, Poste Italiane, 3 top e-commerce italiani), 2.8M pacchi ottimizzati/mese, 1.1M EUR ARR, -32% costi medi per i clienti, -28% emissioni CO2 certificate, crescita MoM del 25%.",
        stage: "Series A",
        sector: "LogiTech / AI / Sustainability",
        website: "https://logichain.io",
        registrationDate: "2023-08-10",
        currency: "EUR",
        teamMembers: JSON.stringify([{name:"Dr. Matteo Barbieri",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/matteobarbieri"},{name:"Ing. Sofia Romano",role:"CTO & Co-Founder",linkedIn:"https://linkedin.com/in/sofiaromano"},{name:"Luca De Angelis",role:"COO",linkedIn:"https://linkedin.com/in/lucadeangelis"},{name:"Dr.ssa Giulia Ferretti",role:"Head of AI",linkedIn:"https://linkedin.com/in/giuliaferretti"},{name:"Marco Santini",role:"VP Partnerships",linkedIn:"https://linkedin.com/in/marcosantini"}]),
        kpis: JSON.stringify([{label:"ARR",value:"1.1M EUR"},{label:"Pacchi/Mese",value:"2.8M"},{label:"Clienti Attivi",value:"18"},{label:"Risparmio Costi",value:"-32%"},{label:"Riduzione CO2",value:"-28%"},{label:"Crescita MoM",value:"25%"}]),
        targetRaise: 500000000,
        instrument: "Equity",
        valuationType: "pre-money",
        valuation: 2100000000,
        minTicket: 15000000,
        maxTicket: 100000000,
        useOfFunds: JSON.stringify([{category:"AI & Tecnologia",percentage:30},{category:"Espansione Europea",percentage:25},{category:"Team Engineering",percentage:20},{category:"Sales & Partnerships",percentage:15},{category:"Infrastruttura Cloud",percentage:10}]),
        visibility: "public" as const,
        showCommitments: true,
        commitmentVisibility: "full" as const,
        status: "active" as const,
        commitmentDeadline: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
      },
    ];

    const commitments: Record<string, CommitmentData[]> = {
      "GreenVolt Energy": [
        { investorName: "Fondazione Compagnia di San Paolo", investorEmail: "investimenti@compagniadisanpaolo.it", amount: 30000000, status: "soft_committed", displayPreference: "full_name", note: "Molto interessati al settore CER" },
        { investorName: "CDP Venture Capital", investorEmail: "deals@cdpventure.it", amount: 50000000, status: "soft_committed", displayPreference: "full_name" },
        { investorName: "Italian Angels for Growth", investorEmail: "deal@iag.it", amount: 25000000, status: "soft_committed", displayPreference: "full_name" },
      ],
      "MediScan AI": [
        { investorName: "Innogest Capital", investorEmail: "investments@innogest.it", amount: 80000000, status: "confirmed", displayPreference: "full_name", note: "Forte conviction sul team" },
        { investorName: "LifeGate Way", investorEmail: "vc@lifegateway.com", amount: 40000000, status: "soft_committed", displayPreference: "full_name" },
        { investorName: "Panakes Partners", investorEmail: "info@panakes.it", amount: 60000000, status: "interested", displayPreference: "full_name" },
      ],
      "Tastify": [
        { investorName: "P101 Ventures", investorEmail: "deal@p101.it", amount: 50000000, status: "soft_committed", displayPreference: "full_name" },
        { investorName: "Five Seasons Ventures", investorEmail: "team@fiveseasons.vc", amount: 40000000, status: "interested", displayPreference: "full_name" },
      ],
      "LegalMind": [
        { investorName: "360 Capital Partners", investorEmail: "deals@360capital.vc", amount: 120000000, status: "confirmed", displayPreference: "full_name", note: "Lead round" },
        { investorName: "United Ventures", investorEmail: "invest@unitedventures.it", amount: 80000000, status: "soft_committed", displayPreference: "full_name" },
        { investorName: "Primo Ventures", investorEmail: "team@primo.vc", amount: 50000000, status: "soft_committed", displayPreference: "full_name" },
      ],
      "AgroSense": [
        { investorName: "Cassa Depositi e Prestiti", investorEmail: "agritech@cdp.it", amount: 60000000, status: "confirmed", displayPreference: "full_name", note: "Focus su transizione ecologica agricola" },
        { investorName: "Oltre Venture", investorEmail: "impact@oltreventure.com", amount: 35000000, status: "soft_committed", displayPreference: "full_name" },
        { investorName: "Indaco Venture Partners", investorEmail: "deals@indacosgr.com", amount: 40000000, status: "soft_committed", displayPreference: "full_name", note: "IoT e hardware sono nel nostro sweet spot" },
        { investorName: "Azimut Libera Impresa", investorEmail: "ventures@azimut.it", amount: 25000000, status: "interested", displayPreference: "full_name" },
      ],
      "FinFlow": [
        { investorName: "Banca Sella Ventures", investorEmail: "ventures@sella.it", amount: 80000000, status: "confirmed", displayPreference: "full_name", note: "Strategico per il nostro ecosistema open banking" },
        { investorName: "Algebris Investments", investorEmail: "fintech@algebris.com", amount: 70000000, status: "soft_committed", displayPreference: "full_name" },
        { investorName: "Endeavor Catalyst", investorEmail: "europe@endeavor.org", amount: 50000000, status: "soft_committed", displayPreference: "full_name" },
        { investorName: "Plug and Play Italy", investorEmail: "italy@plugandplaytechcenter.com", amount: 20000000, status: "interested", displayPreference: "full_name" },
      ],
      "EduVerse": [
        { investorName: "Vertis SGR", investorEmail: "deals@vertis.it", amount: 100000000, status: "confirmed", displayPreference: "full_name", note: "Lead investor - forte allineamento con portfolio EdTech" },
        { investorName: "Tim Ventures", investorEmail: "ventures@telecomitalia.it", amount: 70000000, status: "soft_committed", displayPreference: "full_name", note: "Sinergie con 5G e cloud" },
        { investorName: "LVenture Group", investorEmail: "invest@lventuregroup.com", amount: 30000000, status: "soft_committed", displayPreference: "full_name" },
        { investorName: "Digital Magics", investorEmail: "deal@digitalmagics.com", amount: 25000000, status: "interested", displayPreference: "full_name" },
      ],
      "LogiChain": [
        { investorName: "Clessidra SGR", investorEmail: "growth@clessidra.it", amount: 150000000, status: "confirmed", displayPreference: "full_name", note: "Lead round - logistics e il futuro" },
        { investorName: "A11 Venture", investorEmail: "deals@a11venture.com", amount: 80000000, status: "soft_committed", displayPreference: "full_name" },
        { investorName: "FII Tech Growth", investorEmail: "europe@fiitech.com", amount: 100000000, status: "soft_committed", displayPreference: "full_name", note: "Espansione paneuropea" },
        { investorName: "Exor Ventures", investorEmail: "ventures@exor.com", amount: 60000000, status: "interested", displayPreference: "full_name" },
      ],
    };

    return { projects, commitments };
  }

  function getDemoMaProjectsData(userId: string) {
    return [
      {
        userId,
        projectType: "ma" as const,
        name: "CloudKitchen Italia",
        oneLiner: "Rete di dark kitchen automatizzate per food delivery in 12 citta italiane",
        description: "CloudKitchen Italia gestisce 18 cucine fantasma completamente automatizzate nelle principali citta italiane. Ogni location e ottimizzata per massimizzare la produzione con costi operativi minimi grazie a sistemi IoT proprietari per gestione inventario, cottura automatizzata e logistica integrata con Glovo, Deliveroo e Just Eat.",
        problem: "Il mercato del food delivery in Italia vale 2.3 miliardi di euro ma i ristoranti tradizionali hanno margini troppo bassi (5-8%) per essere sostenibili su piattaforme di delivery. Le dark kitchen risolvono il problema eliminando i costi di sala e ottimizzando la produzione.",
        solution: "18 cucine operative con tecnologia proprietaria di automazione, 8 brand virtuali con menu ottimizzati per delivery, partnership dirette con le 3 principali piattaforme di consegna. Sistema centralizzato di gestione qualita e supply chain.",
        businessModel: "Revenue da vendita diretta tramite piattaforme delivery. Margine lordo per ordine: 42%. Revenue media per cucina: 35.000 EUR/mese. Costi fissi ammortizzati su volumi crescenti.",
        market: "TAM: 2.3 miliardi EUR (food delivery Italia). SAM: 800 milioni EUR (dark kitchen Italia). SOM attuale: 18 milioni EUR/anno.",
        traction: "18 cucine attive, 8 brand, 45.000 ordini/mese, 1.8M EUR ARR, crescita YoY +65%. Rating medio 4.6/5 su tutte le piattaforme. Team di 52 persone.",
        stage: "Growth",
        sector: "FoodTech / Dark Kitchen",
        website: "https://cloudkitchen.it",
        currency: "EUR",
        askingPrice: 800000000,
        saleType: "equity_sale",
        equityPercentage: "100%",
        anonymousDescription: "Rete di dark kitchen automatizzate con 18 location operative in 12 città italiane. Tecnologia IoT proprietaria per automazione cucina e gestione inventario. 8 brand virtuali con 45.000 ordini mensili.",
        monthlyRevenue: 15000000,
        monthlyProfit: 3500000,
        revenueMultiple: "4.4x",
        employeeCount: "52",
        foundedYear: "2021",
        reasonForSale: "I fondatori desiderano dedicarsi a un nuovo progetto nel settore AgriTech. L'azienda e profittevole e in crescita, ideale per un operatore strategico nel food delivery o per un fondo di PE interessato al settore.",
        assets: JSON.stringify(["18 cucine attrezzate con contratti di locazione a lungo termine", "8 brand registrati con ricettari proprietari", "Software di gestione cucina e inventario proprietario", "Database clienti: 180.000 utenti attivi", "Partnership esclusive con Glovo, Deliveroo, Just Eat"]),
        teamMembers: JSON.stringify([{name:"Marco Vitale",role:"CEO & Founder",linkedIn:"https://linkedin.com/in/marcovitale"},{name:"Chef Laura Esposito",role:"Head of Culinary",linkedIn:"https://linkedin.com/in/lauraesposito"},{name:"Ing. Paolo Marchetti",role:"CTO",linkedIn:"https://linkedin.com/in/paolomarchetti"}]),
        kpis: JSON.stringify([{label:"Cucine Attive",value:"18"},{label:"Ordini/Mese",value:"45.000"},{label:"ARR",value:"1.8M EUR"},{label:"Margine Lordo",value:"42%"},{label:"Crescita YoY",value:"+65%"},{label:"Rating Medio",value:"4.6/5"}]),
        visibility: "public" as const,
        showCommitments: false,
        status: "active" as const,
      },
      {
        userId,
        projectType: "ma" as const,
        name: "DataPulse Analytics",
        oneLiner: "Piattaforma SaaS di business intelligence per il retail fisico italiano",
        description: "DataPulse Analytics offre una piattaforma di analisi dati in tempo reale per catene retail, centri commerciali e negozi indipendenti. Utilizzando sensori IoT, computer vision e AI, tracciamo flussi di clienti, comportamenti d'acquisto e performance di vendita, fornendo insight azionabili per ottimizzare layout, personale e promozioni.",
        problem: "Il retail fisico italiano (180 miliardi EUR) compete con l'e-commerce senza avere gli stessi strumenti di analisi dati. I retailer prendono decisioni basate su intuizioni anziche su dati, perdendo opportunita di ottimizzazione stimabili in 15-20% di fatturato aggiuntivo.",
        solution: "Piattaforma plug-and-play con sensori proprietari che si installano in 2 ore. Dashboard real-time con AI che genera raccomandazioni automatiche su staffing, layout e pricing. Integrazione nativa con i principali POS e ERP italiani.",
        businessModel: "SaaS con abbonamento mensile: 199-999 EUR/mese per punto vendita. Setup una tantum: 500 EUR. Contratti medi: 18 mesi. Churn rate: 4.2% annuo.",
        market: "TAM: 5.2 miliardi EUR (retail analytics Europa). SAM: 780 milioni EUR (Italia). SOM attuale: 6.8 milioni EUR/anno.",
        traction: "148 punti vendita attivi, 23 catene clienti (tra cui OVS, Coin, Eataly), 680K EUR ARR, NPS 72. Team di 18 persone. 3 brevetti su algoritmi di computer vision.",
        stage: "Scale-up",
        sector: "RetailTech / AI / SaaS",
        website: "https://datapulse.it",
        currency: "EUR",
        askingPrice: 500000000,
        saleType: "equity_sale",
        equityPercentage: "100%",
        anonymousDescription: "Piattaforma SaaS di business intelligence per il retail fisico con 3 brevetti su algoritmi di computer vision. 148 punti vendita attivi e 23 catene clienti tra i principali retailer italiani.",
        monthlyRevenue: 5700000,
        monthlyProfit: 1200000,
        revenueMultiple: "7.3x",
        employeeCount: "18",
        foundedYear: "2020",
        reasonForSale: "Il CTO e co-founder vuole trasferirsi all'estero. L'altro founder cerca un partner industriale che possa accelerare l'espansione europea. Disponibili a restare in azienda per 12 mesi di transizione.",
        assets: JSON.stringify(["Piattaforma SaaS con 148 installazioni attive", "3 brevetti su algoritmi di computer vision per retail", "Hardware sensori proprietari (design e firmware)", "Contratti pluriennali con 23 catene retail", "Dataset anonimizzato di 2+ anni di dati comportamentali retail"]),
        teamMembers: JSON.stringify([{name:"Dr. Alessio Ferraro",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/alessioferraro"},{name:"Ing. Serena Galli",role:"CTO & Co-Founder",linkedIn:"https://linkedin.com/in/serenagalli"},{name:"Dott. Luca Morandi",role:"Head of Data Science",linkedIn:"https://linkedin.com/in/lucamorandi"}]),
        kpis: JSON.stringify([{label:"Punti Vendita",value:"148"},{label:"Catene Clienti",value:"23"},{label:"ARR",value:"680K EUR"},{label:"NPS",value:"72"},{label:"Churn Annuo",value:"4.2%"},{label:"Brevetti",value:"3"}]),
        visibility: "public" as const,
        showCommitments: false,
        status: "active" as const,
      },
      {
        userId,
        projectType: "ma" as const,
        name: "PetCare360",
        oneLiner: "Marketplace verticale per servizi pet care con rete di 400+ professionisti verificati",
        description: "PetCare360 e il principale marketplace italiano per servizi dedicati agli animali domestici: dog sitting, toelettatura, veterinari a domicilio, addestramento e pet taxi. La piattaforma connette proprietari di animali con professionisti verificati, gestendo prenotazioni, pagamenti e recensioni con un'app mobile nativa.",
        problem: "In Italia ci sono 65 milioni di animali domestici e il mercato pet care vale 3.5 miliardi EUR, ma e frammentato e non digitalizzato. Il 78% dei proprietari trova servizi tramite passaparola, senza garanzie di qualita o disponibilita.",
        solution: "App mobile (iOS e Android) con prenotazione istantanea, pagamento sicuro, tracking GPS per dog walker, videochiamate veterinarie. Tutti i professionisti sono verificati con background check, assicurazione e certificazioni.",
        businessModel: "Commissione del 18-22% su ogni transazione. Abbonamento premium per proprietari: 9.99 EUR/mese (sconti e priorita). Abbonamento pro per professionisti: 29.99 EUR/mese (visibilita e strumenti).",
        market: "TAM: 3.5 miliardi EUR (pet care Italia). SAM: 1.1 miliardi EUR (servizi prenotabili). SOM attuale: 4.2 milioni EUR/anno.",
        traction: "85.000 utenti registrati, 420 professionisti attivi, 12.000 prenotazioni/mese, 350K EUR ARR. App rating: 4.8 iOS, 4.6 Android. Presente in 15 citta.",
        stage: "Growth",
        sector: "Marketplace / PetTech",
        website: "https://petcare360.it",
        currency: "EUR",
        askingPrice: 300000000,
        saleType: "equity_sale",
        equityPercentage: "80%",
        anonymousDescription: "Marketplace verticale per servizi pet care con app mobile nativa (iOS/Android). 85.000 utenti registrati e rete di 420 professionisti verificati in 15 città italiane.",
        monthlyRevenue: 3500000,
        monthlyProfit: 800000,
        revenueMultiple: "7.1x",
        employeeCount: "14",
        foundedYear: "2022",
        reasonForSale: "La fondatrice ha ricevuto un'offerta per un ruolo C-level in una multinazionale del pet food. L'azienda ha una base utenti solida e in crescita, perfetta per un player strategico nel settore pet o per un marketplace operator.",
        assets: JSON.stringify(["App iOS e Android native con 85K utenti", "Rete di 420 professionisti verificati e assicurati", "Brand riconosciuto nel pet care italiano", "Database proprietari e animali con storico servizi", "Algoritmo di matching e pricing dinamico"]),
        teamMembers: JSON.stringify([{name:"Giulia Bianchi",role:"CEO & Founder",linkedIn:"https://linkedin.com/in/giuliabianchi"},{name:"Tommaso Ricci",role:"CTO",linkedIn:"https://linkedin.com/in/tommasoricci"},{name:"Dr.ssa Elena Conti",role:"Head of Vet Network",linkedIn:"https://linkedin.com/in/elenaconti"}]),
        kpis: JSON.stringify([{label:"Utenti",value:"85.000"},{label:"Professionisti",value:"420"},{label:"Prenotazioni/Mese",value:"12.000"},{label:"ARR",value:"350K EUR"},{label:"App Rating",value:"4.8 iOS"},{label:"Citta",value:"15"}]),
        visibility: "public" as const,
        showCommitments: false,
        status: "active" as const,
      },
      {
        userId,
        projectType: "ma" as const,
        name: "SecureDoc Pro",
        oneLiner: "Software di gestione documentale con firma digitale qualificata per studi professionali",
        description: "SecureDoc Pro e un software desktop e cloud per la gestione documentale avanzata, specifico per commercialisti, notai e avvocati italiani. Include firma digitale qualificata integrata (eIDAS), conservazione sostitutiva a norma, workflow di approvazione e integrazione con il Sistema di Interscambio per fatturazione elettronica.",
        problem: "Gli studi professionali italiani (280.000+) gestiscono milioni di documenti con processi ancora semi-manuali. La compliance normativa (conservazione sostitutiva, GDPR, fatturazione elettronica) richiede soluzioni specializzate che i software generalisti non offrono.",
        solution: "Suite completa: gestione documentale con OCR intelligente, firma digitale qualificata one-click, conservazione sostitutiva certificata AgID, fatturazione elettronica, workflow personalizzabili. Installazione on-premise o cloud, con migrazione assistita dagli archivi esistenti.",
        businessModel: "Licenza annuale: 480-2.400 EUR/studio (in base al numero di utenti). Servizi di conservazione: 0.05 EUR/documento. Firme digitali: 0.15 EUR/firma. Margine lordo: 68%.",
        market: "TAM: 2.8 miliardi EUR (document management professionisti Europa). SAM: 420 milioni EUR (Italia). SOM attuale: 3.8 milioni EUR/anno.",
        traction: "1.200 studi clienti, 4.800 utenti attivi, 380K EUR ARR, retention rate 94%. Certificazione AgID per conservazione sostitutiva. Partnership con CNDCEC (Commercialisti).",
        stage: "Mature",
        sector: "LegalTech / Document Management",
        website: "https://securedocpro.it",
        currency: "EUR",
        askingPrice: 400000000,
        saleType: "asset_sale",
        equityPercentage: "100%",
        anonymousDescription: "Software di gestione documentale con firma digitale qualificata per studi professionali. 1.200 studi clienti, certificazione AgID e partnership istituzionale con ordine nazionale commercialisti.",
        monthlyRevenue: 3200000,
        monthlyProfit: 1500000,
        revenueMultiple: "10.4x",
        employeeCount: "22",
        foundedYear: "2017",
        reasonForSale: "I due soci fondatori si avvicinano alla pensione e cercano un acquirente che possa portare il prodotto al livello successivo con investimenti in AI e automazione. Disponibili per transizione di 24 mesi.",
        assets: JSON.stringify(["Codebase completa (desktop + cloud) con 8 anni di sviluppo", "1.200 clienti con contratti annuali ricorrenti", "Certificazione AgID per conservazione sostitutiva", "Partnership istituzionale con CNDCEC", "Team tecnico esperto (8 sviluppatori senior)", "Brevetto su sistema di classificazione documentale AI"]),
        teamMembers: JSON.stringify([{name:"Dott. Roberto Sala",role:"CEO & Co-Founder",linkedIn:"https://linkedin.com/in/robertosala"},{name:"Ing. Franco Parisi",role:"CTO & Co-Founder",linkedIn:"https://linkedin.com/in/francoparisi"},{name:"Avv. Maria Lombardi",role:"Head of Compliance",linkedIn:"https://linkedin.com/in/marialombardi"}]),
        kpis: JSON.stringify([{label:"Studi Clienti",value:"1.200"},{label:"Utenti Attivi",value:"4.800"},{label:"ARR",value:"380K EUR"},{label:"Retention",value:"94%"},{label:"Certificazione",value:"AgID"},{label:"Anni di Attivita",value:"8"}]),
        visibility: "public" as const,
        showCommitments: false,
        status: "active" as const,
      },
    ];
  }

  async function ensureMaColumnsExist() {
    try {
      const { pool } = await import("./db");
      const cols = [
        { name: "asking_price", type: "INTEGER" },
        { name: "sale_type", type: "TEXT" },
        { name: "monthly_revenue", type: "INTEGER" },
        { name: "monthly_profit", type: "INTEGER" },
        { name: "revenue_multiple", type: "TEXT" },
        { name: "employee_count", type: "TEXT" },
        { name: "founded_year", type: "TEXT" },
        { name: "reason_for_sale", type: "TEXT" },
        { name: "assets", type: "TEXT" },
        { name: "equity_percentage", type: "TEXT" },
        { name: "anonymous_description", type: "TEXT" },
        { name: "accepts_offers", type: "BOOLEAN DEFAULT false" },
      ];
      for (const col of cols) {
        await pool.query(`ALTER TABLE project_rooms ADD COLUMN IF NOT EXISTS ${col.name} ${col.type}`).catch(() => {});
      }
      await pool.query(`
        CREATE TABLE IF NOT EXISTS ma_offers (
          id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
          project_room_id VARCHAR NOT NULL REFERENCES project_rooms(id) ON DELETE CASCADE,
          buyer_name TEXT NOT NULL,
          buyer_email TEXT NOT NULL,
          amount INTEGER NOT NULL,
          note TEXT,
          status TEXT NOT NULL DEFAULT 'pending',
          broker_id VARCHAR,
          broker_code TEXT,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `).catch(() => {});
    } catch (error) {
      console.error("[migration] Error ensuring M&A columns:", error);
    }
  }

  async function ensureDemoMaProjectsExist() {
    try {
      await ensureMaColumnsExist();
      const rooms = await storage.getPublicActiveMaRooms();
      const existingNames = rooms.map(r => r.name);
      const demoUserId = "demo-system";
      const demoProjects = getDemoMaProjectsData(demoUserId);
      const demoNames = demoProjects.map(p => p.name);
      const allExist = demoNames.every(name => existingNames.includes(name));
      if (allExist) return;

      console.log("[demo-seed-ma] Seeding missing M&A demo projects...", { existingNames, demoNames });
      for (const project of demoProjects) {
        if (existingNames.includes(project.name)) continue;
        console.log("[demo-seed-ma] Creating M&A project:", project.name);
        await storage.createProjectRoom(project);
        console.log("[demo-seed-ma] Created M&A project:", project.name);
      }
      console.log("[demo-seed-ma] M&A seeding complete");
    } catch (error) {
      console.error("[demo-seed-ma] Error seeding M&A demo projects:", error);
    }
  }

  app.get("/api/project-rooms/public", async (_req, res) => {
    try {
      const cached = cache.get<any[]>(CACHE_KEYS.PUBLIC_PROJECTS);
      if (cached) {
        res.setHeader("X-Cache", "HIT");
        return res.json(cached);
      }

      await ensureDemoProjectsExist();
      const rooms = await storage.getPublicActiveProjectRooms();
      const commitmentsByRoom = await Promise.all(
        rooms.map(async (room) => {
          const commitments = await storage.getCommitmentsByProjectId(room.id);
          const totalCommitted = commitments
            .filter(c => c.status === "soft_committed" || c.status === "confirmed")
            .reduce((sum, c) => sum + c.amount, 0);
          return {
            id: room.id,
            name: room.name,
            oneLiner: room.oneLiner,
            sector: room.sector,
            stage: room.stage,
            shareId: room.shareId,
            customSlug: room.customSlug,
            targetRaise: room.targetRaise,
            totalCommitted,
            totalCommitments: commitments.filter(c => c.status === "soft_committed" || c.status === "confirmed").length,
            instrument: room.instrument,
            valuation: room.valuation,
            valuationType: room.valuationType,
            currency: room.currency,
            createdAt: room.createdAt,
            status: room.status,
            commitmentDeadline: room.commitmentDeadline,
          };
        })
      );
      cache.set(CACHE_KEYS.PUBLIC_PROJECTS, commitmentsByRoom, CACHE_TTL.PUBLIC_PROJECTS);
      res.setHeader("X-Cache", "MISS");
      res.json(commitmentsByRoom);
    } catch (error) {
      console.error("Error fetching public project rooms:", error);
      res.status(500).json({ error: "Failed to fetch project rooms" });
    }
  });

  app.get("/api/project-rooms/ma/public", async (_req, res) => {
    try {
      const cached = cache.get<any[]>(CACHE_KEYS.PUBLIC_MA);
      if (cached) {
        res.setHeader("X-Cache", "HIT");
        return res.json(cached);
      }

      await ensureDemoMaProjectsExist();
      const rooms = await storage.getPublicActiveMaRooms();
      const result = rooms.map((room) => ({
        id: room.id,
        anonymousDescription: room.anonymousDescription,
        sector: room.sector,
        stage: room.stage,
        shareId: room.shareId,
        askingPrice: room.askingPrice,
        saleType: room.saleType,
        equityPercentage: room.equityPercentage,
        monthlyRevenue: room.monthlyRevenue,
        monthlyProfit: room.monthlyProfit,
        revenueMultiple: room.revenueMultiple,
        employeeCount: room.employeeCount,
        foundedYear: room.foundedYear,
        currency: room.currency,
        createdAt: room.createdAt,
        status: room.status,
      }));
      cache.set(CACHE_KEYS.PUBLIC_MA, result, CACHE_TTL.PUBLIC_MA);
      res.setHeader("X-Cache", "MISS");
      res.json(result);
    } catch (error) {
      console.error("Error fetching public M&A rooms:", error);
      res.status(500).json({ error: "Failed to fetch M&A rooms" });
    }
  });

  // Get all project rooms for the authenticated user
  app.get("/api/project-rooms", isAuthenticated, async (req: any, res) => {
    try {
      const rooms = await storage.getProjectRoomsByUserId(req.user.id);
      const enriched = await Promise.all(rooms.map(async (r) => {
        const stats = await db.select({
          totalCommitted: sql<number>`COALESCE(SUM(${projectCommitments.amount}), 0)`,
          totalCommitments: sql<number>`COUNT(*)`,
        }).from(projectCommitments).where(and(
          eq(projectCommitments.projectRoomId, r.id),
          sql`${projectCommitments.status} != 'cancelled'`
        ));
        const recentCommitments = await db.select({
          investorName: projectCommitments.investorName,
          amount: projectCommitments.amount,
          createdAt: projectCommitments.createdAt,
          displayPreference: projectCommitments.displayPreference,
        }).from(projectCommitments).where(and(
          eq(projectCommitments.projectRoomId, r.id),
          sql`${projectCommitments.status} != 'cancelled'`
        )).orderBy(sql`${projectCommitments.createdAt} DESC`).limit(3);
        return {
          ...stripAccessPassword(r),
          totalCommitted: Number(stats[0]?.totalCommitted || 0),
          totalCommitments: Number(stats[0]?.totalCommitments || 0),
          recentCommitments: recentCommitments.map(c => ({
            investorName: c.displayPreference === "anonymous" ? "Investitore Anonimo" : c.investorName,
            amount: c.amount,
            createdAt: c.createdAt,
          })),
        };
      }));
      res.json(enriched);
    } catch (error) {
      console.error("Error fetching project rooms:", error);
      res.status(500).json({ error: "Failed to fetch project rooms" });
    }
  });

  app.get("/api/project-rooms/collaborative", isAuthenticated, async (req: any, res) => {
    try {
      const rooms = await storage.getProjectRoomsByCollaboratorId(req.user.id);
      const enrichedRooms = await Promise.all(rooms.map(async (room) => {
        const owner = await storage.getUserById(room.userId);
        return {
          ...stripAccessPassword(room),
          ownerEmail: owner?.email || null,
          ownerFirstName: owner?.firstName || null,
          ownerLastName: owner?.lastName || null,
          isCollaborator: true,
        };
      }));
      res.json(enrichedRooms);
    } catch (error) {
      console.error("Error fetching collaborative project rooms:", error);
      res.status(500).json({ error: "Failed to fetch collaborative project rooms" });
    }
  });

  app.get("/api/project-rooms/bookmarks", isAuthenticated, async (req: any, res) => {
    try {
      const bookmarks = await db.select().from(projectBookmarks).where(eq(projectBookmarks.userId, req.user.id));
      const rooms = await Promise.all(bookmarks.map(async (b) => {
        const room = await storage.getProjectRoomById(b.projectRoomId);
        if (!room || room.status === "draft") return null;
        const owner = await storage.getUserById(room.userId);
        return {
          id: room.id,
          name: room.name,
          shareId: room.shareId,
          status: room.status,
          projectType: room.projectType,
          targetRaise: room.targetRaise,
          currency: room.currency,
          ownerName: owner?.companyName || owner?.firstName || "Unknown",
          bookmarkId: b.id,
          createdAt: b.createdAt,
        };
      }));
      res.json(rooms.filter(Boolean));
    } catch (error) {
      console.error("Error fetching bookmarks:", error);
      res.status(500).json({ error: "Failed to fetch bookmarks" });
    }
  });

  app.post("/api/project-rooms/bookmarks/:projectRoomId", isAuthenticated, async (req: any, res) => {
    try {
      const existing = await db.select().from(projectBookmarks).where(
        and(eq(projectBookmarks.userId, req.user.id), eq(projectBookmarks.projectRoomId, req.params.projectRoomId))
      ).limit(1);
      if (existing.length > 0) return res.json({ bookmarked: true });
      await db.insert(projectBookmarks).values({
        userId: req.user.id,
        projectRoomId: req.params.projectRoomId,
      });
      res.json({ bookmarked: true });
    } catch (error) {
      console.error("Error creating bookmark:", error);
      res.status(500).json({ error: "Failed to create bookmark" });
    }
  });

  app.delete("/api/project-rooms/bookmarks/:projectRoomId", isAuthenticated, async (req: any, res) => {
    try {
      await db.delete(projectBookmarks).where(
        and(eq(projectBookmarks.userId, req.user.id), eq(projectBookmarks.projectRoomId, req.params.projectRoomId))
      );
      res.json({ bookmarked: false });
    } catch (error) {
      console.error("Error deleting bookmark:", error);
      res.status(500).json({ error: "Failed to delete bookmark" });
    }
  });

  app.get("/api/project-rooms/bookmarks/check/:projectRoomId", isAuthenticated, async (req: any, res) => {
    try {
      const existing = await db.select().from(projectBookmarks).where(
        and(eq(projectBookmarks.userId, req.user.id), eq(projectBookmarks.projectRoomId, req.params.projectRoomId))
      ).limit(1);
      res.json({ bookmarked: existing.length > 0 });
    } catch (error) {
      res.status(500).json({ error: "Failed to check bookmark" });
    }
  });

  app.get("/api/project-rooms/manifest/:shareId", async (req, res) => {
    try {
      const room = await storage.getProjectRoomByShareId(req.params.shareId);
      if (!room || room.status === "draft") {
        return res.status(404).json({ error: "Not found" });
      }

      const startUrl = `/p/${room.customSlug || room.shareId}`;
      const projectName = room.name || "FoolShare";

      let icons: any[] = [
        { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
        { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
        { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ];

      if (room.galleryImages) {
        try {
          const gallery = JSON.parse(room.galleryImages);
          if (Array.isArray(gallery) && gallery.length > 0 && gallery[0].url) {
            icons = [
              { src: gallery[0].url, sizes: "512x512", type: "image/png" },
              { src: gallery[0].url, sizes: "192x192", type: "image/png" },
              { src: gallery[0].url, sizes: "512x512", type: "image/png", purpose: "maskable" },
            ];
          }
        } catch {}
      }

      const manifest = {
        name: projectName,
        short_name: projectName.length > 12 ? projectName.substring(0, 12) : projectName,
        description: room.oneLiner || room.description?.substring(0, 200) || `${projectName} su FoolShare`,
        start_url: startUrl,
        scope: startUrl,
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#1a1a1a",
        icons,
      };

      res.setHeader("Content-Type", "application/manifest+json");
      res.json(manifest);
    } catch (error) {
      console.error("Error generating project manifest:", error);
      res.status(500).json({ error: "Internal error" });
    }
  });

  // Public view of a project room (for investors) - MUST be before :id route
  app.get("/api/project-rooms/share/:shareId", async (req, res) => {
    try {
      const room = await storage.getProjectRoomByShareId(req.params.shareId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.status === "draft") return res.status(404).json({ error: "Project room not found" });

      const minimalRoom = {
        id: room.id,
        name: room.name,
        shareId: room.shareId,
        visibility: room.visibility,
        status: room.status,
        requiresNda: room.requiresNda,
        requiresSignature: room.requiresSignature,
      };

      if (room.visibility === "standard") {
        if (!(req as any).user) {
          return res.json({ ...minimalRoom, requiresAuth: true });
        }
      }

      if (room.visibility === "private") {
        const token = req.query.token as string;
        if (!token || !(await verifyAccessToken(token, room.shareId, "private"))) {
          return res.json({ ...minimalRoom, requiresPassword: true });
        }
      }

      if (room.visibility === "limited") {
        const token = req.query.token as string;
        if (!token || !(await verifyAccessToken(token, room.shareId, "limited"))) {
          return res.json({ ...minimalRoom, requiresEmail: true });
        }
      }

      const owner = await storage.getUserById(room.userId);
      const isOwnerUser = !!(req.user && (req.user as any).id === room.userId);

      if (room.requiresNda && !isOwnerUser) {
        const ndaToken = req.query.ndaToken as string;
        if (!ndaToken) {
          return res.json({ ...minimalRoom, requiresNdaAcceptance: true, ndaText: room.ndaText });
        }
        const validToken = await db.select().from(ndaTokens).where(
          and(
            eq(ndaTokens.token, ndaToken),
            eq(ndaTokens.shareId, room.shareId),
            gt(ndaTokens.expiresAt, new Date())
          )
        ).limit(1);
        if (validToken.length === 0) {
          return res.json({ ...minimalRoom, requiresNdaAcceptance: true, ndaText: room.ndaText });
        }
      }

      // Record project room view
      let accessType = "public";
      if (room.visibility === "standard") accessType = "standard";
      else if (room.visibility === "private") accessType = "password";
      else if (room.visibility === "limited") accessType = "email";
      if (room.requiresNda) accessType = "nda";
      
      const viewerIp = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.socket?.remoteAddress || "unknown";
      storage.createProjectRoomView({
        projectRoomId: room.id,
        viewerIp,
        viewerEmail: null,
        country: null,
        accessType,
      }).catch(err => console.error("Error recording project room view:", err));
      
      let documents: any[] = [];
      let folder: any = null;
      if (room.folderId) {
        folder = await storage.getFolderById(room.folderId);
        const docs = await storage.getDocumentsByFolderId(room.folderId);
        const folderRequiresNda = folder?.requiresNda || folder?.requiresSignature;
        documents = docs.map(d => ({
          id: d.id,
          title: d.title,
          originalFilename: d.originalFilename,
          shareId: d.shareId,
          requiresNda: d.requiresNda || folderRequiresNda,
          requiresSignature: d.requiresSignature || (folder?.requiresSignature ?? false),
          fileSize: d.fileSize,
          mimeType: d.mimeType,
          gated: !!(folderRequiresNda || d.requiresNda || d.requiresSignature),
        }));
      }

      if (room.pitchDeckId) {
        const deckDoc = await storage.getDocumentById(room.pitchDeckId);
        if (deckDoc) {
          const existingIdx = documents.findIndex(d => d.id === deckDoc.id);
          if (existingIdx >= 0) {
            documents[existingIdx].shareId = deckDoc.shareId;
          } else {
            documents.push({
              id: deckDoc.id,
              title: deckDoc.title,
              originalFilename: deckDoc.originalFilename,
              shareId: deckDoc.shareId,
              requiresNda: deckDoc.requiresNda,
              requiresSignature: deckDoc.requiresSignature,
              fileSize: deckDoc.fileSize,
              mimeType: deckDoc.mimeType,
              gated: false,
            });
          }
        }
      }

      const allCommitments = await storage.getCommitmentsByProjectId(room.id);
      const analytics = await storage.getProjectRoomAnalytics(room.id);
      
      const isOwner = isOwnerUser;
      const viewerEmail = req.user ? (req.user as any).email : null;
      const viewerUserId = req.user ? (req.user as any).id : null;
      let visibleCommitments: any[] = [];
      if (room.showCommitments) {
        visibleCommitments = allCommitments
          .filter(c => (isOwner || c.displayPreference !== "founder_only") && c.status !== "cancelled")
          .map(c => {
            const isOwn = !!(
              (viewerUserId && c.userId && c.userId === viewerUserId) ||
              (viewerEmail && c.investorEmail.toLowerCase() === viewerEmail.toLowerCase())
            );
            return {
              id: c.id,
              investorName: c.displayPreference === "full_name" ? c.investorName : "Investitore Anonimo",
              amount: room.commitmentVisibility !== "hidden" ? c.amount : undefined,
              status: c.status,
              cancellationReason: isOwner ? c.cancellationReason : undefined,
              isOwnCommitment: isOwn,
              cancellationToken: isOwn ? c.cancellationToken : undefined,
              createdAt: c.createdAt,
            };
          });
      }

      const dbTeamMembers = await storage.getTeamMembersByProjectId(room.id);

      const publicRoom = {
        id: room.id,
        name: room.name,
        oneLiner: room.oneLiner,
        description: room.description,
        fundingObjective: room.fundingObjective,
        fundingObjectiveTitle: room.fundingObjectiveTitle,
        problem: room.problem,
        solution: room.solution,
        businessModel: room.businessModel,
        market: room.market,
        traction: room.traction,
        stage: room.stage,
        sector: room.sector,
        website: room.website,
        registrationDate: room.registrationDate,
        primaryContacts: room.primaryContacts,
        currency: room.currency,
        projectType: room.projectType,
        teamMembers: room.teamMembers,
        kpis: room.kpis,
        targetRaise: room.targetRaise,
        instrument: room.instrument,
        valuationType: room.valuationType,
        valuation: room.valuation,
        capDiscount: room.capDiscount,
        minTicket: room.minTicket,
        maxTicket: room.maxTicket,
        useOfFunds: room.useOfFunds,
        pitchDeckId: room.pitchDeckId ?? null,
        youtubeUrl: room.youtubeUrl ?? null,
        videoLinks: room.videoLinks ?? null,
        galleryImages: room.galleryImages ?? null,
        commitmentDeadline: room.commitmentDeadline ? room.commitmentDeadline.toISOString() : null,
        shareId: room.shareId,
        customSlug: room.customSlug,
        showCommitments: room.showCommitments,
        commitmentVisibility: room.commitmentVisibility,
        allowDisplayPreference: room.allowDisplayPreference,
        allowCommitmentSelfManage: room.allowCommitmentSelfManage,
        colorTheme: room.colorTheme || "default",
        requiresNda: room.requiresNda,
        requiresSignature: room.requiresSignature,
        ndaText: room.ndaText,
        status: room.status,
        isOwner,
        ownerName: owner?.companyName || owner?.firstName || "Unknown",
        ownerEmail: owner?.email || null,
        folder: folder ? { id: folder.id, name: folder.name, requiresNda: folder.requiresNda, requiresSignature: folder.requiresSignature, shareId: folder.shareId } : null,
        documents,
        commitments: visibleCommitments,
        totalCommitted: room.showCommitments && room.commitmentVisibility !== "hidden" ? analytics.totalAmount : undefined,
        totalCommitments: room.showCommitments ? analytics.totalCommitments : undefined,
        dbTeamMembers: dbTeamMembers.map(m => ({
          id: m.id,
          name: m.name,
          role: m.role,
          experience: m.experience,
          email: m.email,
          photoUrl: m.photoUrl,
          linkedIn: m.linkedIn,
        })),
      };

      res.json(publicRoom);
    } catch (error) {
      console.error("Error fetching public project room:", error);
      res.status(500).json({ error: "Failed to fetch project room" });
    }
  });

  app.post("/api/project-rooms/verify-password/:shareId", passwordVerifyRateLimit, async (req, res) => {
    try {
      const room = await storage.getProjectRoomByShareId(req.params.shareId);
      if (!room) return res.status(404).json({ error: "Not found" });
      if (room.visibility !== "private" || !room.accessPassword) {
        return res.status(400).json({ error: "Password not required" });
      }
      const isValid = await verifyAccessPassword(req.body.password, room.accessPassword, async (newHash) => {
        await storage.updateProjectRoom(room.id, { accessPassword: newHash });
      });
      if (!isValid) {
        return res.status(403).json({ error: "Incorrect password" });
      }
      const token = await generateAccessToken(room.shareId, "private");
      res.json({ token });
    } catch (error) {
      console.error("Error verifying project room password:", error);
      res.status(500).json({ error: "Failed to verify password" });
    }
  });

  app.post("/api/project-rooms/verify-email/:shareId", async (req, res) => {
    try {
      const room = await storage.getProjectRoomByShareId(req.params.shareId);
      if (!room) return res.status(404).json({ error: "Not found" });
      if (room.visibility !== "limited" || !room.allowedEmails) {
        return res.status(400).json({ error: "Email verification not required" });
      }
      const email = req.body.email?.toLowerCase();
      if (!room.allowedEmails.map((e: string) => e.toLowerCase()).includes(email)) {
        return res.status(403).json({ error: "Email not authorized" });
      }
      const token = await generateAccessToken(room.shareId, "limited", email);
      res.json({ token });
    } catch (error) {
      console.error("Error verifying project room email:", error);
      res.status(500).json({ error: "Failed to verify email" });
    }
  });

  app.post("/api/project-rooms/accept-nda/:shareId", async (req, res) => {
    try {
      const room = await storage.getProjectRoomByShareId(req.params.shareId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (!room.requiresNda) return res.status(400).json({ error: "NDA not required" });

      const { name, email, phone } = req.body;
      if (!name || !email) return res.status(400).json({ error: "Name and email required" });

      await db.insert(ndaAcceptances).values({
        shareId: room.shareId,
        name,
        email,
        phone: phone || "",
        ipAddress: (req.ip || req.headers["x-forwarded-for"] || "unknown") as string,
      });

      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await db.insert(ndaTokens).values({
        token,
        shareId: room.shareId,
        expiresAt,
      });

      res.json({ token });
    } catch (error) {
      console.error("Error accepting project room NDA:", error);
      res.status(500).json({ error: "Failed to accept NDA" });
    }
  });

  // Get a single project room by ID (owner only)
  app.get("/api/project-rooms/:id", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.id);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      
      const isOwner = room.userId === req.user.id;
      let isCollaborator = false;
      if (!isOwner) {
        const collab = await storage.getCollaboratorByProjectAndUser(room.id, req.user.id);
        if (collab) {
          isCollaborator = true;
        } else {
          return res.status(403).json({ error: "Access denied" });
        }
      }
      
      const commitments = await storage.getCommitmentsByProjectId(room.id);
      const analytics = await storage.getProjectRoomAnalytics(room.id);
      const dbTeamMembers = await storage.getTeamMembersByProjectId(room.id);
      
      let folder = null;
      let documents: any[] = [];
      if (room.folderId) {
        folder = await storage.getFolderById(room.folderId);
        documents = await storage.getDocumentsByFolderId(room.folderId);
      }
      
      res.json({ ...stripAccessPassword(room), commitments, analytics, folder: folder ? stripAccessPassword(folder) : null, documents: documents.map(d => normalizeDocumentResponse(d)), dbTeamMembers, isCollaborator });
    } catch (error) {
      console.error("Error fetching project room:", error);
      res.status(500).json({ error: "Failed to fetch project room" });
    }
  });

  // Create a new project room
  app.post("/api/project-rooms", isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUserById(req.user.id);
      if (!checkIsPro(user)) {
        return res.status(403).json({ error: "Il piano Premium è necessario per creare Project Room. Passa a Premium per accedere a questa funzionalità." });
      }

      const data: any = insertProjectRoomSchema.parse({ ...req.body, userId: req.user.id });
      if (data.videoLinks) {
        try {
          const parsed = JSON.parse(data.videoLinks);
          if (Array.isArray(parsed)) {
            const allowedHosts = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"];
            const validLinks = parsed.filter((item: any) => {
              if (!item.url || typeof item.url !== "string") return false;
              try { const u = new URL(item.url); return allowedHosts.includes(u.hostname); } catch { return false; }
            }).map((item: any) => ({ url: item.url, title: item.title ? String(item.title).slice(0, 200) : "" }));
            data.videoLinks = validLinks.length > 0 ? JSON.stringify(validLinks) : null;
          } else {
            data.videoLinks = null;
          }
        } catch { data.videoLinks = null; }
      }
      if (data.galleryImages) {
        try {
          const parsed = JSON.parse(data.galleryImages);
          if (Array.isArray(parsed)) {
            const validImages = parsed.slice(0, 4).filter((item: any) =>
              item && typeof item.url === "string" && item.url.startsWith("/objects/")
            ).map((item: any) => ({ url: item.url, caption: item.caption ? String(item.caption).slice(0, 200) : "" }));
            data.galleryImages = validImages.length > 0 ? JSON.stringify(validImages) : null;
          } else {
            data.galleryImages = null;
          }
        } catch { data.galleryImages = null; }
      }
      if (data.commitmentDeadline) {
        data.commitmentDeadline = new Date(data.commitmentDeadline);
      }
      if (data.registrationDate) {
        const d = new Date(data.registrationDate);
        if (!isNaN(d.getTime())) {
          data.registrationDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
      }
      await hashAccessPasswordIfPresent(data);
      const room = await storage.createProjectRoom(data);
      res.status(201).json(stripAccessPassword(room));
    } catch (error: any) {
      console.error("Error creating project room:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create project room" });
    }
  });

  // Update a project room
  app.patch("/api/project-rooms/:id", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.id);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      const allowedFields = [
        "name", "oneLiner", "description", "fundingObjective", "fundingObjectiveTitle", "primaryContacts", "teamMembers", "kpis",
        "targetRaise", "instrument", "valuationType", "valuation", 
        "capDiscount", "minTicket", "maxTicket", "useOfFunds",
        "visibility", "accessPassword", "allowedEmails", "folderId",
        "showCommitments", "commitmentVisibility", "allowDisplayPreference", "allowCommitmentSelfManage",
        "colorTheme", "status",
        "requiresNda", "requiresSignature", "ndaText",
        "problem", "solution", "businessModel", "market", "traction",
        "stage", "sector", "website", "registrationDate", "currency",
        "pitchDeckId", "youtubeUrl", "videoLinks", "galleryImages", "commitmentDeadline",
        "showInMarketplace", "customSlug", "notificationEmail"
      ];
      
      const updateData: Record<string, any> = {};
      for (const key of allowedFields) {
        if (key in req.body) {
          updateData[key] = req.body[key];
        }
      }
      
      if ("notificationEmail" in updateData) {
        if (updateData.notificationEmail) {
          const emailStr = String(updateData.notificationEmail).trim();
          if (emailStr && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr)) {
            return res.status(400).json({ error: "Invalid notification email format" });
          }
          updateData.notificationEmail = emailStr || null;
        } else {
          updateData.notificationEmail = null;
        }
      }

      const validThemes = ["default", "midnight", "ocean", "forest", "sunset", "lavender", "rose", "slate", "gold", "teal"];
      if (updateData.colorTheme && !validThemes.includes(updateData.colorTheme)) {
        updateData.colorTheme = "default";
      }

      if (updateData.videoLinks) {
        try {
          const parsed = JSON.parse(updateData.videoLinks);
          if (!Array.isArray(parsed)) {
            return res.status(400).json({ error: "videoLinks must be a JSON array" });
          }
          const allowedHosts = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"];
          const validLinks = parsed.filter((item: any) => {
            if (!item.url || typeof item.url !== "string") return false;
            try {
              const u = new URL(item.url);
              return allowedHosts.includes(u.hostname);
            } catch { return false; }
          }).map((item: any) => ({ url: item.url, title: item.title ? String(item.title).slice(0, 200) : "" }));
          updateData.videoLinks = validLinks.length > 0 ? JSON.stringify(validLinks) : null;
        } catch {
          return res.status(400).json({ error: "videoLinks must be valid JSON" });
        }
      }
      if (updateData.galleryImages !== undefined) {
        if (updateData.galleryImages === null || updateData.galleryImages === "") {
          updateData.galleryImages = null;
        } else {
          try {
            const parsed = JSON.parse(updateData.galleryImages);
            if (!Array.isArray(parsed)) {
              return res.status(400).json({ error: "galleryImages must be a JSON array" });
            }
            const validImages = parsed.slice(0, 4).filter((item: any) =>
              item && typeof item.url === "string" && item.url.startsWith("/objects/")
            ).map((item: any) => ({ url: item.url, caption: item.caption ? String(item.caption).slice(0, 200) : "" }));
            updateData.galleryImages = validImages.length > 0 ? JSON.stringify(validImages) : null;
          } catch {
            return res.status(400).json({ error: "galleryImages must be valid JSON" });
          }
        }
      }
      if (updateData.commitmentDeadline) {
        updateData.commitmentDeadline = new Date(updateData.commitmentDeadline);
      }
      if (updateData.registrationDate) {
        const d = new Date(updateData.registrationDate);
        if (!isNaN(d.getTime())) {
          updateData.registrationDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
      }

      if ("customSlug" in updateData) {
        if (updateData.customSlug === null || updateData.customSlug === "") {
          updateData.customSlug = null;
        } else {
          const slug = String(updateData.customSlug).toLowerCase().trim()
            .replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
          if (slug.length < 3) {
            return res.status(400).json({ error: "Lo slug deve avere almeno 3 caratteri" });
          }
          const reserved = ["new", "edit", "share", "api", "admin", "login", "register", "dashboard", "settings", "progetti", "funding", "ma-marketplace", "voting", "commit", "bookmarks", "verify-password", "verify-email", "accept-nda", "brokers", "public", "ma", "offers"];
          if (reserved.includes(slug)) {
            return res.status(400).json({ error: "Questo indirizzo è riservato" });
          }
          const existing = await storage.getProjectRoomByShareId(slug);
          if (existing && existing.id !== req.params.id) {
            return res.status(400).json({ error: "Questo indirizzo è già in uso" });
          }
          updateData.customSlug = slug;
        }
      }

      await hashAccessPasswordIfPresent(updateData);
      const updated = await storage.updateProjectRoom(req.params.id, updateData);
      cache.invalidate(CACHE_KEYS.PUBLIC_PROJECTS);
      cache.invalidate(CACHE_KEYS.PUBLIC_MA);
      if (room.shareId) cache.invalidate(CACHE_KEYS.projectRoomShare(room.shareId));
      if (room.customSlug) cache.invalidate(CACHE_KEYS.projectRoomShare(room.customSlug));
      res.json(stripAccessPassword(updated || {}));
    } catch (error) {
      console.error("Error updating project room:", error);
      res.status(500).json({ error: "Failed to update project room" });
    }
  });

  // Delete a project room
  app.delete("/api/project-rooms/:id", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.id);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      await storage.deleteProjectRoom(req.params.id);
      cache.invalidate(CACHE_KEYS.PUBLIC_PROJECTS);
      cache.invalidate(CACHE_KEYS.PUBLIC_MA);
      if (room.shareId) cache.invalidate(CACHE_KEYS.projectRoomShare(room.shareId));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting project room:", error);
      res.status(500).json({ error: "Failed to delete project room" });
    }
  });

  // Project Broker CRUD routes
  app.get("/api/project-rooms/:roomId/brokers", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });
      const brokers = await storage.getBrokersByProjectId(req.params.roomId);
      res.json(brokers);
    } catch (error) {
      console.error("Error fetching brokers:", error);
      res.status(500).json({ error: "Failed to fetch brokers" });
    }
  });

  app.post("/api/project-rooms/:roomId/brokers", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      const parsed = insertProjectBrokerSchema.parse({
        ...req.body,
        projectRoomId: req.params.roomId,
      });
      const referralCode = crypto.randomBytes(4).toString("hex");
      const broker = await storage.createBroker({ ...parsed, referralCode });
      res.status(201).json(broker);
    } catch (error: any) {
      console.error("Error creating broker:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create broker" });
    }
  });

  app.patch("/api/project-rooms/:roomId/brokers/:brokerId", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      const broker = await storage.getBrokerById(req.params.brokerId);
      if (!broker) return res.status(404).json({ error: "Broker not found" });
      if (broker.projectRoomId !== req.params.roomId) return res.status(403).json({ error: "Broker does not belong to this project room" });

      const { name, email, commissionPercent } = req.body;
      const updateData: Record<string, any> = {};
      if (name !== undefined) updateData.name = name;
      if (email !== undefined) updateData.email = email;
      if (commissionPercent !== undefined) updateData.commissionPercent = commissionPercent;

      const updated = await storage.updateBroker(req.params.brokerId, updateData);
      if (!updated) return res.status(404).json({ error: "Broker not found" });
      res.json(updated);
    } catch (error) {
      console.error("Error updating broker:", error);
      res.status(500).json({ error: "Failed to update broker" });
    }
  });

  app.delete("/api/project-rooms/:roomId/brokers/:brokerId", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      const broker = await storage.getBrokerById(req.params.brokerId);
      if (!broker) return res.status(404).json({ error: "Broker not found" });
      if (broker.projectRoomId !== req.params.roomId) return res.status(403).json({ error: "Broker does not belong to this project room" });

      await storage.deleteBroker(req.params.brokerId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting broker:", error);
      res.status(500).json({ error: "Failed to delete broker" });
    }
  });

  app.get("/api/project-rooms/:roomId/collaborators", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      const collaborators = await storage.getCollaboratorsByProjectId(room.id);
      const enriched = await Promise.all(collaborators.map(async (c) => {
        const user = await storage.getUserById(c.userId);
        return {
          id: c.id,
          email: user?.email || null,
          firstName: user?.firstName || null,
          lastName: user?.lastName || null,
          role: c.role,
          createdAt: c.createdAt,
        };
      }));
      res.json(enriched);
    } catch (error) {
      console.error("Error fetching collaborators:", error);
      res.status(500).json({ error: "Failed to fetch collaborators" });
    }
  });

  app.post("/api/project-rooms/:roomId/collaborators", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      const emailSchema = z.object({ email: z.string().email() });
      const parsed = emailSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Email non valida" });
      }
      const email = parsed.data.email.trim().toLowerCase();

      const user = await storage.getUserByEmail(email);
      if (!user) return res.status(404).json({ error: "Utente non trovato. L'utente deve essere registrato su FoolShare." });
      if (user.id === room.userId) return res.status(400).json({ error: "Non puoi aggiungere te stesso come collaboratore." });

      const existing = await storage.getCollaboratorByProjectAndUser(room.id, user.id);
      if (existing) return res.status(400).json({ error: "Questo utente è già un collaboratore." });

      const collaborator = await storage.createCollaborator({ projectRoomId: room.id, userId: user.id, role: "viewer" });
      res.status(201).json({
        id: collaborator.id,
        email: user.email,
        firstName: user.firstName || null,
        lastName: user.lastName || null,
        role: collaborator.role,
        createdAt: collaborator.createdAt,
      });
    } catch (error) {
      console.error("Error adding collaborator:", error);
      res.status(500).json({ error: "Failed to add collaborator" });
    }
  });

  app.delete("/api/project-rooms/:roomId/collaborators/:collaboratorId", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      await storage.deleteCollaborator(req.params.collaboratorId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting collaborator:", error);
      res.status(500).json({ error: "Failed to delete collaborator" });
    }
  });

  app.post("/api/project-rooms/:roomId/commitments", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      const { investorName, investorEmail, amount, displayPreference, note, status } = req.body;
      if (!investorName?.trim() || !investorEmail?.trim() || !amount || amount <= 0) {
        return res.status(400).json({ error: "Nome, email e importo sono obbligatori" });
      }

      const commitment = await storage.createCommitment({
        projectRoomId: room.id,
        investorName: investorName.trim(),
        investorEmail: investorEmail.trim(),
        amount,
        status: status || "interested",
        displayPreference: displayPreference || "full_name",
        note: note || "",
        ipAddress: "manual",
      });

      const cancellationToken = crypto.randomBytes(32).toString("hex");
      await db.update(projectCommitments).set({ cancellationToken }).where(eq(projectCommitments.id, commitment.id));

      cache.invalidate(CACHE_KEYS.publicProjects);
      res.json(commitment);
    } catch (error) {
      console.error("Error creating manual commitment:", error);
      res.status(500).json({ error: "Failed to create commitment" });
    }
  });

  app.post("/api/project-rooms/:shareId/commit", async (req, res) => {
    try {
      if (!req.user) return res.status(401).json({ error: "Devi essere autenticato per esprimere interesse" });
      const room = await storage.getProjectRoomByShareId(req.params.shareId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.status !== "active") return res.status(400).json({ error: "Project room is not accepting commitments" });
      if (room.commitmentDeadline && new Date(room.commitmentDeadline) < new Date()) {
        return res.status(400).json({ error: "The commitment deadline has passed" });
      }

      const bodyData = { ...req.body, projectRoomId: room.id, ipAddress: req.ip || req.headers["x-forwarded-for"] || "unknown" };
      if (req.user) {
        const u = req.user as any;
        if (u.email) bodyData.investorEmail = u.email;
        if (!bodyData.investorName || !bodyData.investorName.trim()) {
          bodyData.investorName = `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email || "Investitore";
        }
      }
      if (!room.allowDisplayPreference || !bodyData.displayPreference) {
        bodyData.displayPreference = "full_name";
      }
      const data = insertProjectCommitmentSchema.parse(bodyData);

      const refCode = req.body.brokerCode || (req.query.ref as string);
      let matchedBroker: any = null;
      if (refCode) {
        const broker = await storage.getBrokerByReferralCode(refCode);
        if (broker && broker.projectRoomId === room.id) {
          matchedBroker = broker;
        }
      }

      const commitment = await storage.createCommitment(data);

      if (req.user) {
        await db.update(projectCommitments).set({ userId: (req.user as any).id }).where(eq(projectCommitments.id, commitment.id));
      }

      if (matchedBroker) {
        await db.update(projectCommitments).set({ brokerId: matchedBroker.id, brokerCode: refCode }).where(eq(projectCommitments.id, commitment.id));
      }

      const cancellationToken = crypto.randomBytes(32).toString("hex");
      await db.update(projectCommitments).set({ cancellationToken }).where(eq(projectCommitments.id, commitment.id));

      sendCommitmentConfirmation(
        data.investorEmail,
        data.investorName,
        room.name,
        data.amount,
        room.currency || "EUR",
        room.shareId,
        cancellationToken
      ).catch(err => console.error("Failed to send commitment confirmation email:", err));

      // Notify project owner (or configured notification email)
      try {
        const owner = await storage.getUserById(room.userId);
        if (owner?.email || room.notificationEmail) {
          const baseUrl = process.env.NODE_ENV === 'production' ? 'https://foolshare.xyz' : (process.env.REPLIT_DEV_DOMAIN ? 'https://' + process.env.REPLIT_DEV_DOMAIN : 'https://foolshare.xyz');
          const projectEditUrl = `${baseUrl}/project-rooms/${room.id}/edit`;

          const [{ total }] = await db.select({ total: sql<number>`COALESCE(SUM(${projectCommitments.amount}), 0)` })
            .from(projectCommitments)
            .where(and(
              eq(projectCommitments.projectRoomId, room.id),
              sql`${projectCommitments.status} != 'cancelled'`
            ));
          const totalCommitted = Number(total);

          const { sendCommitmentNotificationToOwner } = await import("./sendgrid");
          sendCommitmentNotificationToOwner(
            owner?.email || room.notificationEmail!,
            owner?.firstName || "Utente",
            room.name,
            data.investorName,
            data.investorEmail,
            data.amount,
            room.currency || "EUR",
            data.note || null,
            projectEditUrl,
            {
              recipientEmail: room.notificationEmail || undefined,
              totalCommitted,
            }
          ).catch(err => console.error("Failed to send commitment notification to owner:", err));
        }
      } catch (ownerEmailError) {
        console.error("Error notifying owner of commitment:", ownerEmailError);
      }

      // Notify existing investors about the new commitment
      try {
        const existingCommitments = await db.select({
          investorEmail: projectCommitments.investorEmail,
          investorName: projectCommitments.investorName,
        })
          .from(projectCommitments)
          .where(and(
            eq(projectCommitments.projectRoomId, room.id),
            sql`${projectCommitments.status} != 'cancelled'`,
            sql`${projectCommitments.investorEmail} IS NOT NULL`,
            sql`${projectCommitments.investorEmail} != ''`,
            sql`${projectCommitments.id} != ${commitment.id}`
          ));

        const uniqueInvestors = new Map<string, string>();
        for (const c of existingCommitments) {
          if (c.investorEmail && c.investorEmail !== data.investorEmail) {
            uniqueInvestors.set(c.investorEmail, c.investorName);
          }
        }

        if (uniqueInvestors.size > 0) {
          const investorList = Array.from(uniqueInvestors.entries()).map(([email, name]) => ({ email, name }));

          const [{ total: currentTotal }] = await db.select({ total: sql<number>`COALESCE(SUM(${projectCommitments.amount}), 0)` })
            .from(projectCommitments)
            .where(and(
              eq(projectCommitments.projectRoomId, room.id),
              sql`${projectCommitments.status} != 'cancelled'`
            ));

          const { sendCommitmentUpdateToInvestors } = await import("./sendgrid");
          sendCommitmentUpdateToInvestors(
            investorList,
            room.name,
            data.investorName,
            data.amount,
            Number(currentTotal),
            room.currency || "EUR",
            room.shareId
          ).catch(err => console.error("Failed to send commitment update to investors:", err));
        }
      } catch (investorNotifyError) {
        console.error("Error notifying investors of new commitment:", investorNotifyError);
      }

      cache.invalidate(CACHE_KEYS.PUBLIC_PROJECTS);
      res.status(201).json(commitment);
    } catch (error: any) {
      console.error("Error creating commitment:", error);
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create commitment" });
    }
  });

  // Update commitment status (owner only)
  app.patch("/api/project-rooms/:roomId/commitments/:commitmentId", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      const allowedCommitmentFields = ["status", "note", "displayPreference", "investorName", "investorEmail", "amount"];
      const commitmentUpdate: Record<string, any> = {};
      for (const key of allowedCommitmentFields) {
        if (key in req.body) {
          commitmentUpdate[key] = req.body[key];
        }
      }

      if (commitmentUpdate.status === "cancelled") {
        if (!req.body.cancellationReason || !req.body.cancellationReason.trim()) {
          return res.status(400).json({ error: "Cancellation reason is required" });
        }
        commitmentUpdate.cancellationReason = req.body.cancellationReason.trim();
        commitmentUpdate.cancelledAt = new Date();
      }

      const updated = await storage.updateCommitment(req.params.commitmentId, commitmentUpdate);
      if (!updated) return res.status(404).json({ error: "Commitment not found" });
      res.json(updated);
    } catch (error) {
      console.error("Error updating commitment:", error);
      res.status(500).json({ error: "Failed to update commitment" });
    }
  });

  // Delete commitment (owner only)
  app.delete("/api/project-rooms/:roomId/commitments/:commitmentId", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Access denied" });

      await storage.deleteCommitment(req.params.commitmentId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting commitment:", error);
      res.status(500).json({ error: "Failed to delete commitment" });
    }
  });

  app.patch("/api/project-rooms/modify-commitment/:token", async (req, res) => {
    try {
      const { amount, status } = req.body;
      if (amount != null && (typeof amount !== "number" || amount <= 0)) {
        return res.status(400).json({ error: "L'importo deve essere un numero positivo" });
      }
      if (!amount && !status) {
        return res.status(400).json({ error: "Specifica un importo o uno stato da aggiornare" });
      }

      const [commitment] = await db.select().from(projectCommitments).where(eq(projectCommitments.cancellationToken, req.params.token)).limit(1);
      if (!commitment) {
        return res.status(404).json({ error: "Commitment not found" });
      }
      if (commitment.status === "cancelled") {
        return res.status(400).json({ error: "Cannot modify a cancelled commitment" });
      }

      const room = await storage.getProjectRoomById(commitment.projectRoomId);
      if (room && !room.allowCommitmentSelfManage) {
        return res.status(403).json({ error: "La modifica dei commitment non è consentita per questo progetto" });
      }

      if (room?.commitmentDeadline && new Date(room.commitmentDeadline) < new Date()) {
        return res.status(400).json({ error: "La scadenza per i commitment è passata" });
      }

      const updateData: Record<string, any> = { updatedAt: new Date() };
      if (amount != null) updateData.amount = amount;
      if (req.body.status && ["interested", "soft_committed", "confirmed"].includes(req.body.status)) {
        updateData.status = req.body.status;
      }

      await db.update(projectCommitments).set(updateData).where(eq(projectCommitments.id, commitment.id));

      res.json({ success: true, message: "Commitment updated successfully" });
    } catch (error) {
      console.error("Error modifying commitment:", error);
      res.status(500).json({ error: "Failed to modify commitment" });
    }
  });

  app.post("/api/project-rooms/cancel-commitment/:token", async (req, res) => {
    try {
      const { reason } = req.body;
      if (!reason || !reason.trim()) {
        return res.status(400).json({ error: "Cancellation reason is required" });
      }

      const [commitment] = await db.select().from(projectCommitments).where(eq(projectCommitments.cancellationToken, req.params.token)).limit(1);
      if (!commitment) {
        return res.status(404).json({ error: "Commitment not found or already cancelled" });
      }
      if (commitment.status === "cancelled") {
        return res.status(400).json({ error: "Commitment already cancelled" });
      }

      const room = await storage.getProjectRoom(commitment.projectRoomId);
      if (room && !room.allowCommitmentSelfManage) {
        return res.status(403).json({ error: "La cancellazione dei commitment non è consentita per questo progetto" });
      }

      await db.update(projectCommitments).set({
        status: "cancelled",
        cancellationReason: reason.trim(),
        cancelledAt: new Date(),
        cancellationToken: null,
      }).where(eq(projectCommitments.id, commitment.id));

      res.json({ success: true, message: "Commitment cancelled successfully" });
    } catch (error) {
      console.error("Error cancelling commitment:", error);
      res.status(500).json({ error: "Failed to cancel commitment" });
    }
  });

  // GET team members for a project room
  app.get("/api/project-rooms/:roomId/team-members", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room || room.userId !== req.user.id) return res.status(404).json({ error: "Not found" });
      const members = await storage.getTeamMembersByProjectId(room.id);
      res.json(members);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch team members" });
    }
  });

  // POST create team member
  app.post("/api/project-rooms/:roomId/team-members", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room || room.userId !== req.user.id) return res.status(404).json({ error: "Not found" });
      const member = await storage.createTeamMember({ ...req.body, projectRoomId: room.id });
      res.json(member);
    } catch (error) {
      res.status(500).json({ error: "Failed to create team member" });
    }
  });

  // PATCH update team member
  app.patch("/api/project-rooms/:roomId/team-members/:memberId", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room || room.userId !== req.user.id) return res.status(404).json({ error: "Not found" });
      const updated = await storage.updateTeamMember(req.params.memberId, req.body);
      if (!updated) return res.status(404).json({ error: "Member not found" });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to update team member" });
    }
  });

  // DELETE team member
  app.delete("/api/project-rooms/:roomId/team-members/:memberId", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room || room.userId !== req.user.id) return res.status(404).json({ error: "Not found" });
      await storage.deleteTeamMember(req.params.memberId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete team member" });
    }
  });

  // Batch update (replace all) team members for a project room
  app.put("/api/project-rooms/:roomId/team-members", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.roomId);
      if (!room || room.userId !== req.user.id) return res.status(404).json({ error: "Not found" });
      
      const existing = await storage.getTeamMembersByProjectId(room.id);
      for (const m of existing) {
        await storage.deleteTeamMember(m.id);
      }
      
      const members = req.body.members || [];
      const created = [];
      for (let i = 0; i < members.length; i++) {
        const member = await storage.createTeamMember({
          ...members[i],
          projectRoomId: room.id,
          sortOrder: i,
        });
        created.push(member);
      }
      
      res.json(created);
    } catch (error) {
      res.status(500).json({ error: "Failed to update team members" });
    }
  });

  // Get project room analytics (owner only)
  app.get("/api/project-rooms/:id/analytics", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.id);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      
      const isOwner = room.userId === req.user.id;
      if (!isOwner) {
        const collab = await storage.getCollaboratorByProjectAndUser(room.id, req.user.id);
        if (!collab) return res.status(403).json({ error: "Access denied" });
      }

      const analytics = await storage.getProjectRoomAnalytics(room.id);
      const commitments = await storage.getCommitmentsByProjectId(room.id);
      
      res.json({ ...analytics, commitments });
    } catch (error) {
      console.error("Error fetching project room analytics:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  app.get("/api/project-rooms/:id/visit-analytics", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.id);
      if (!room) return res.status(404).json({ error: "Project room not found" });
      
      const isOwner = room.userId === req.user.id;
      if (!isOwner) {
        const collab = await storage.getCollaboratorByProjectAndUser(room.id, req.user.id);
        if (!collab) return res.status(403).json({ error: "Access denied" });
      }

      const analytics = await storage.getProjectRoomViewAnalytics(room.id);
      const ndaAcceptances = await storage.getNdaAcceptancesByShareId(room.shareId);
      
      res.json({ ...analytics, ndaAcceptances });
    } catch (error) {
      console.error("Error fetching project room visit analytics:", error);
      res.status(500).json({ error: "Failed to fetch visit analytics" });
    }
  });

  app.post("/api/project-rooms/:id/ma-offers", async (req, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.id);
      if (!room || room.projectType !== "ma") {
        return res.status(404).json({ error: "M&A project not found" });
      }

      const { buyerName, buyerEmail, amount, note, brokerCode } = req.body;
      if (!buyerName || !buyerEmail || !amount) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      let brokerId = null;
      let resolvedBrokerCode = null;
      if (brokerCode) {
        const brokers = await storage.getBrokersByProjectId(room.id);
        const broker = brokers.find(b => b.referralCode === brokerCode);
        if (broker) {
          brokerId = broker.id;
          resolvedBrokerCode = brokerCode;
        }
      }

      const offer = await storage.createMaOffer({
        projectRoomId: room.id,
        buyerName,
        buyerEmail,
        amount: Math.round(amount),
        note: note || null,
        status: "pending",
        brokerId: brokerId || null,
        brokerCode: resolvedBrokerCode || null,
      });

      try {
        const seller = await storage.getUserById(room.userId);
        if (seller?.email) {
          const baseUrl = process.env.NODE_ENV === 'production' ? 'https://foolshare.xyz' : (process.env.REPLIT_DEV_DOMAIN ? 'https://' + process.env.REPLIT_DEV_DOMAIN : 'https://foolshare.xyz');
          const projectEditUrl = `${baseUrl}/project-rooms/${room.id}/edit`;
          const { sendMaOfferReceivedEmail } = await import("./sendgrid");
          await sendMaOfferReceivedEmail(
            seller.email,
            seller.firstName || "Utente",
            room.name,
            buyerName,
            buyerEmail,
            Math.round(amount),
            room.currency || "EUR",
            note || null,
            projectEditUrl
          );
        }
      } catch (emailError) {
        console.error("Error sending offer notification email:", emailError);
      }

      res.status(201).json(offer);
    } catch (error) {
      console.error("Error creating M&A offer:", error);
      res.status(500).json({ error: "Failed to create offer" });
    }
  });

  app.get("/api/project-rooms/:id/ma-offers", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.id);
      if (!room || room.userId !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }
      const offers = await storage.getMaOffersByProjectId(req.params.id);
      res.json(offers);
    } catch (error) {
      console.error("Error fetching M&A offers:", error);
      res.status(500).json({ error: "Failed to fetch offers" });
    }
  });

  app.patch("/api/project-rooms/:id/ma-offers/:offerId", isAuthenticated, async (req: any, res) => {
    try {
      const room = await storage.getProjectRoomById(req.params.id);
      if (!room || room.userId !== req.user.id) {
        return res.status(403).json({ error: "Access denied" });
      }

      const { status } = req.body;
      if (!status || !["accepted", "rejected"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }

      const offer = await storage.updateMaOfferStatus(req.params.offerId, status);
      if (!offer) {
        return res.status(404).json({ error: "Offer not found" });
      }

      if (status === "accepted") {
        try {
          const { sendMaOfferAcceptedEmail } = await import("./sendgrid");
          await sendMaOfferAcceptedEmail(
            offer.buyerEmail,
            offer.buyerName,
            room.name,
            offer.amount,
            room.currency || "EUR",
            room.shareId
          );
        } catch (emailError) {
          console.error("Error sending acceptance email:", emailError);
        }
      }

      res.json(offer);
    } catch (error) {
      console.error("Error updating M&A offer:", error);
      res.status(500).json({ error: "Failed to update offer" });
    }
  });

  // Contact form
  app.post("/api/contact", async (req: any, res) => {
    try {
      const contactSchema = z.object({
        fullName: z.string().min(1),
        company: z.string().min(1),
        email: z.string().email(),
        phone: z.string().optional(),
        message: z.string().min(1),
        privacy: z.literal(true),
        source: z.enum(["streamsafer", "foolshare", "contattaci"]).optional(),
        reason: z.enum(["info", "problema"]).optional(),
      });

      const parsed = contactSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Dati non validi", details: parsed.error });
      }

      let emailSubject: string | undefined;
      let emailHeadline: string | undefined;

      if (parsed.data.source === "contattaci") {
        const reasonLabel = parsed.data.reason === "problema" ? "Segnalazione Problema" : "Richiesta Informazioni";
        emailSubject = `[FoolShare] ${reasonLabel} da ${parsed.data.fullName} - ${parsed.data.company}`;
        emailHeadline = reasonLabel;
      } else if (parsed.data.source === "foolshare") {
        emailSubject = `[FoolShare] Interesse tecnologia da ${parsed.data.fullName} - ${parsed.data.company}`;
        emailHeadline = 'Interesse Tecnologia FoolShare';
      }

      const isContattaci = parsed.data.source === "contattaci";
      const sent = await sendContactForm({
        fullName: parsed.data.fullName,
        company: parsed.data.company,
        email: parsed.data.email,
        phone: parsed.data.phone,
        message: parsed.data.message,
        subject: emailSubject,
        headline: emailHeadline,
        toEmail: isContattaci ? "info@foolfarm.com" : undefined,
      });

      if (!sent) {
        return res.status(500).json({ error: "Errore nell'invio dell'email" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error processing contact form:", error);
      res.status(500).json({ error: "Errore nell'invio del messaggio" });
    }
  });

  app.post("/api/ai/chat", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { message, history } = req.body;

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      const userDocs = await db
        .select({
          id: documents.id,
          title: documents.title,
          extractedText: documents.extractedText,
          folderId: documents.folderId,
        })
        .from(documents)
        .where(and(eq(documents.userId, userId), isNotNull(documents.extractedText)))
        .limit(20);

      const folderIds = userDocs.map((d) => d.folderId).filter(Boolean) as string[];
      const userFolders = folderIds.length > 0
        ? await db.select({ id: folders.id, name: folders.name }).from(folders).where(inArray(folders.id, folderIds))
        : [];
      const folderMap = new Map(userFolders.map((f) => [f.id, f.name]));

      let systemPrompt = "Sei un assistente AI per FoolShare. Analizzi i documenti caricati dall'utente e rispondi alle domande sui loro contenuti. Ecco i documenti disponibili:\n\n";

      let totalChars = systemPrompt.length;
      for (const doc of userDocs) {
        const folderName = doc.folderId ? (folderMap.get(doc.folderId) || "Nessuna cartella") : "Nessuna cartella";
        const textPreview = (doc.extractedText || "").substring(0, 500);
        const entry = `- Titolo: ${doc.title}\n  Cartella: ${folderName}\n  Contenuto: ${textPreview}\n\n`;
        if (totalChars + entry.length > 8000) break;
        systemPrompt += entry;
        totalChars += entry.length;
      }

      if (userDocs.length === 0) {
        systemPrompt += "Nessun documento con testo estratto disponibile.\n";
      }

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const chatMessages: any[] = [{ role: "system", content: systemPrompt }];
      if (history && Array.isArray(history)) {
        for (const h of history) {
          if (h.role && h.content) {
            chatMessages.push({ role: h.role, content: h.content });
          }
        }
      }
      chatMessages.push({ role: "user", content: message });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: chatMessages,
        max_tokens: 2048,
      });

      const response = completion.choices[0]?.message?.content || "Nessuna risposta disponibile.";
      res.json({ response });
    } catch (error) {
      console.error("Error in AI chat:", error);
      res.status(500).json({ error: "Errore nella chat AI" });
    }
  });

  app.post("/api/ai/extract-all", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;

      const docsToProcess = await db
        .select()
        .from(documents)
        .where(and(eq(documents.userId, userId), isNull(documents.extractedText)));

      const total = docsToProcess.length;
      let processed = 0;

      for (const doc of docsToProcess) {
        try {
          const normalizedPath = objectStorageService.normalizeObjectEntityPath(doc.objectPath);
          const file = await objectStorageService.getObjectEntityFile(normalizedPath);
          const [downloadBuffer] = await file.download();
          const text = await extractTextFromPdf(Buffer.from(downloadBuffer));
          if (text.trim()) {
            await storage.updateDocument(doc.id, { extractedText: text.substring(0, 50000) });
            processed++;
          }
        } catch (err) {
          console.error("[Text Extraction] Failed for document", doc.id, err);
        }
      }

      res.json({ processed, total });
    } catch (error) {
      console.error("Error extracting text from documents:", error);
      res.status(500).json({ error: "Errore nell'estrazione del testo" });
    }
  });

  app.post("/api/admin/seed-demo-projects", isAuthenticated, async (req: any, res) => {
    try {
      if (req.user.isAdmin !== "true") {
        return res.status(403).json({ error: "Admin only" });
      }
      await ensureDemoProjectsExist();
      res.json({ success: true });
    } catch (error) {
      console.error("Error seeding demo projects:", error);
      res.status(500).json({ error: "Failed to seed demo projects" });
    }
  });

  app.get("/api/voting-rooms", isAuthenticated, async (req: any, res) => {
    try {
      const rooms = await db.select().from(votingRooms).where(eq(votingRooms.userId, req.user.id)).orderBy(desc(votingRooms.createdAt));
      res.json(rooms);
    } catch (error) {
      console.error("Error fetching voting rooms:", error);
      res.status(500).json({ error: "Failed to fetch voting rooms" });
    }
  });

  app.post("/api/voting-rooms", isAuthenticated, async (req: any, res) => {
    try {
      const { title, description, voteType, options } = req.body;
      if (!title || typeof title !== "string" || !title.trim()) return res.status(400).json({ error: "Title is required" });
      const allowedTypes = ["yes_no", "custom"];
      const type = allowedTypes.includes(voteType) ? voteType : "yes_no";
      if (type === "custom") {
        if (!Array.isArray(options) || options.length < 2 || !options.every((o: any) => typeof o === "string" && o.trim())) {
          return res.status(400).json({ error: "Custom vote type requires at least 2 non-empty options" });
        }
      }
      const shareId = crypto.randomUUID().slice(0, 8);
      const [room] = await db.insert(votingRooms).values({
        userId: req.user.id,
        title: title.trim(),
        description: description?.trim() || null,
        voteType: type,
        options: type === "custom" ? JSON.stringify(options.map((o: string) => o.trim())) : null,
        shareId,
      }).returning();
      res.json(room);
    } catch (error) {
      console.error("Error creating voting room:", error);
      res.status(500).json({ error: "Failed to create voting room" });
    }
  });

  app.get("/api/voting-rooms/:id", isAuthenticated, async (req: any, res) => {
    try {
      const [room] = await db.select().from(votingRooms).where(eq(votingRooms.id, req.params.id));
      if (!room) return res.status(404).json({ error: "Voting room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
      const roomVotes = await db.select().from(votes).where(eq(votes.votingRoomId, room.id)).orderBy(desc(votes.createdAt));
      res.json({ ...room, votes: roomVotes });
    } catch (error) {
      console.error("Error fetching voting room:", error);
      res.status(500).json({ error: "Failed to fetch voting room" });
    }
  });

  app.patch("/api/voting-rooms/:id", isAuthenticated, async (req: any, res) => {
    try {
      const [room] = await db.select().from(votingRooms).where(eq(votingRooms.id, req.params.id));
      if (!room) return res.status(404).json({ error: "Voting room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
      const updateData: Record<string, any> = {};
      if (req.body.status !== undefined) {
        const allowedStatuses = ["active", "closed"];
        if (!allowedStatuses.includes(req.body.status)) return res.status(400).json({ error: "Invalid status" });
        updateData.status = req.body.status;
      }
      if (req.body.showInMarketplace !== undefined) {
        updateData.showInMarketplace = Boolean(req.body.showInMarketplace);
      }
      if (Object.keys(updateData).length === 0) return res.status(400).json({ error: "No valid fields to update" });
      const [updated] = await db.update(votingRooms).set(updateData).where(eq(votingRooms.id, req.params.id)).returning();
      res.json(updated);
    } catch (error) {
      console.error("Error updating voting room:", error);
      res.status(500).json({ error: "Failed to update voting room" });
    }
  });

  app.delete("/api/voting-rooms/:id", isAuthenticated, async (req: any, res) => {
    try {
      const [room] = await db.select().from(votingRooms).where(eq(votingRooms.id, req.params.id));
      if (!room) return res.status(404).json({ error: "Voting room not found" });
      if (room.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
      await db.delete(votes).where(eq(votes.votingRoomId, room.id));
      await db.delete(votingRooms).where(eq(votingRooms.id, req.params.id));
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting voting room:", error);
      res.status(500).json({ error: "Failed to delete voting room" });
    }
  });

  app.get("/api/v/:shareId", async (req, res) => {
    try {
      const [room] = await db.select().from(votingRooms).where(eq(votingRooms.shareId, req.params.shareId));
      if (!room) return res.status(404).json({ error: "Voting room not found" });
      const roomVotes = await db.select().from(votes).where(eq(votes.votingRoomId, room.id)).orderBy(desc(votes.createdAt));
      const ownerResult = await db.select({ firstName: users.firstName, lastName: users.lastName }).from(users).where(eq(users.id, room.userId));
      const ownerName = ownerResult[0] ? `${ownerResult[0].firstName || ""} ${ownerResult[0].lastName || ""}`.trim() : "Utente";
      const currentUserId = (req as any).user?.id || null;
      const safeVotes = roomVotes.map(v => ({ id: v.id, userName: v.userName, choice: v.choice, createdAt: v.createdAt, isCurrentUser: v.userId === currentUserId }));
      res.json({ ...room, userId: undefined, votes: safeVotes, ownerName });
    } catch (error) {
      console.error("Error fetching public voting room:", error);
      res.status(500).json({ error: "Failed to fetch voting room" });
    }
  });

  app.post("/api/v/:shareId/vote", isAuthenticated, async (req: any, res) => {
    try {
      const [room] = await db.select().from(votingRooms).where(eq(votingRooms.shareId, req.params.shareId));
      if (!room) return res.status(404).json({ error: "Voting room not found" });
      if (room.status !== "active") return res.status(400).json({ error: "Voting is closed" });
      const { choice } = req.body;
      if (!choice || typeof choice !== "string") return res.status(400).json({ error: "Choice is required" });
      const allowedOptions = room.voteType === "yes_no" ? ["Sì", "No"] : (room.options ? JSON.parse(room.options) : []);
      if (!allowedOptions.includes(choice)) return res.status(400).json({ error: "Invalid choice" });
      const userName = `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim() || req.user.username || "Utente";
      const existing = await db.select().from(votes).where(and(eq(votes.votingRoomId, room.id), eq(votes.userId, req.user.id)));
      if (existing.length > 0) {
        const [updated] = await db.update(votes).set({ choice, userName }).where(eq(votes.id, existing[0].id)).returning();
        return res.json(updated);
      }
      const [vote] = await db.insert(votes).values({
        votingRoomId: room.id,
        userId: req.user.id,
        userName,
        choice,
      }).returning();
      res.json(vote);
    } catch (error) {
      console.error("Error casting vote:", error);
      res.status(500).json({ error: "Failed to cast vote" });
    }
  });

  return httpServer;
}
