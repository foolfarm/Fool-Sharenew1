import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { injectProjectRoomMeta } from "./pwa-meta";

export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(express.static(distPath));

  const indexHtmlPath = path.resolve(distPath, "index.html");

  app.use("/{*path}", async (_req, res) => {
    try {
      let html = await fs.promises.readFile(indexHtmlPath, "utf-8");
      html = await injectProjectRoomMeta(_req.originalUrl, html);
      res.status(200).set({ "Content-Type": "text/html" }).end(html);
    } catch {
      res.sendFile(indexHtmlPath);
    }
  });
}
