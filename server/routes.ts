import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, registerAuthRoutes } from "./replit_integrations/auth";
import { 
  registerObjectStorageRoutes, 
  ObjectStorageService, 
  ObjectNotFoundError 
} from "./replit_integrations/object_storage";
import { insertDocumentSchema } from "@shared/schema";
import { z } from "zod";

const objectStorageService = new ObjectStorageService();

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);
  registerObjectStorageRoutes(app);

  app.get("/api/documents", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const docs = await storage.getDocumentsByUserId(userId);
      res.json(docs);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ error: "Failed to fetch documents" });
    }
  });

  app.post("/api/documents", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      const createDocSchema = z.object({
        title: z.string().min(1),
        originalFilename: z.string().min(1),
        objectPath: z.string().min(1),
        fileSize: z.number().positive(),
        mimeType: z.string().default("application/pdf"),
      });

      const parsed = createDocSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      const normalizedPath = objectStorageService.normalizeObjectEntityPath(parsed.data.objectPath);
      
      const doc = await storage.createDocument({
        ...parsed.data,
        objectPath: normalizedPath,
        userId,
        shareId: "",
        isPublic: true,
      });

      res.status(201).json(doc);
    } catch (error) {
      console.error("Error creating document:", error);
      res.status(500).json({ error: "Failed to create document" });
    }
  });

  app.get("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const doc = await storage.getDocumentById(req.params.id);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (doc.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      res.json(doc);
    } catch (error) {
      console.error("Error fetching document:", error);
      res.status(500).json({ error: "Failed to fetch document" });
    }
  });

  app.patch("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const doc = await storage.getDocumentById(req.params.id);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (doc.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      const updateSchema = z.object({
        title: z.string().min(1).optional(),
        isPublic: z.boolean().optional(),
      });

      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error });
      }

      const updated = await storage.updateDocument(req.params.id, parsed.data);
      res.json(updated);
    } catch (error) {
      console.error("Error updating document:", error);
      res.status(500).json({ error: "Failed to update document" });
    }
  });

  app.delete("/api/documents/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const doc = await storage.getDocumentById(req.params.id);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (doc.userId !== userId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      await storage.deleteDocument(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({ error: "Failed to delete document" });
    }
  });

  app.get("/api/documents/share/:shareId", async (req, res) => {
    try {
      const doc = await storage.getDocumentByShareId(req.params.shareId);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (!doc.isPublic) {
        return res.status(403).json({ error: "Document is not public" });
      }

      await storage.incrementViewCount(req.params.shareId);

      res.json(doc);
    } catch (error) {
      console.error("Error fetching shared document:", error);
      res.status(500).json({ error: "Failed to fetch document" });
    }
  });

  app.get("/api/documents/view/:shareId", async (req, res) => {
    try {
      const doc = await storage.getDocumentByShareId(req.params.shareId);

      if (!doc) {
        return res.status(404).json({ error: "Document not found" });
      }

      if (!doc.isPublic) {
        return res.status(403).json({ error: "Document is not public" });
      }

      const objectFile = await objectStorageService.getObjectEntityFile(doc.objectPath);
      await objectStorageService.downloadObject(objectFile, res);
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

      if (!doc.isPublic) {
        return res.status(403).json({ error: "Document is not public" });
      }

      await storage.incrementDownloadCount(req.params.shareId);

      const objectFile = await objectStorageService.getObjectEntityFile(doc.objectPath);
      
      res.setHeader("Content-Disposition", `attachment; filename="${doc.originalFilename}"`);
      await objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error downloading document:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.status(404).json({ error: "File not found" });
      }
      res.status(500).json({ error: "Failed to download document" });
    }
  });

  return httpServer;
}
