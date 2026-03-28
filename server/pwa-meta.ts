import { storage } from "./storage";

export async function injectProjectRoomMeta(url: string, html: string): Promise<string> {
  const match = url.match(/^\/p\/([^/?#]+)/);
  if (!match) return html;

  const shareId = decodeURIComponent(match[1]);

  try {
    const room = await storage.getProjectRoomByShareId(shareId);
    if (!room || room.status === "draft") return html;

    const projectName = room.name || "FoolShare";
    const projectDescription = room.oneLiner || room.description?.substring(0, 200) || `${projectName} su FoolShare`;
    const manifestUrl = `/api/project-rooms/manifest/${encodeURIComponent(shareId)}`;
    const pageUrl = `/p/${room.customSlug || room.shareId}`;

    html = html.replace(
      '<link rel="manifest" href="/site.webmanifest" />',
      `<link rel="manifest" href="${manifestUrl}" />`
    );

    html = html.replace(
      '<meta name="apple-mobile-web-app-title" content="FoolShare" />',
      `<meta name="apple-mobile-web-app-title" content="${escapeHtml(projectName)}" />`
    );

    html = html.replace(
      '<meta name="application-name" content="FoolShare" />',
      `<meta name="application-name" content="${escapeHtml(projectName)}" />`
    );

    html = html.replace(
      /<title>[^<]*<\/title>/,
      `<title>${escapeHtml(projectName)} | FoolShare</title>`
    );

    html = html.replace(
      /<meta name="title" content="[^"]*" \/>/,
      `<meta name="title" content="${escapeHtml(projectName)} | FoolShare" />`
    );

    html = html.replace(
      /<meta name="description" content="[^"]*" \/>/,
      `<meta name="description" content="${escapeHtml(projectDescription)}" />`
    );

    html = html.replace(
      /<meta property="og:title" content="[^"]*" \/>/,
      `<meta property="og:title" content="${escapeHtml(projectName)} | FoolShare" />`
    );

    html = html.replace(
      /<meta property="og:description" content="[^"]*" \/>/,
      `<meta property="og:description" content="${escapeHtml(projectDescription)}" />`
    );

    html = html.replace(
      /<meta property="og:url" content="[^"]*" \/>/,
      `<meta property="og:url" content="https://foolshare.xyz${pageUrl}" />`
    );

    html = html.replace(
      /<link rel="canonical" href="[^"]*" \/>/,
      `<link rel="canonical" href="https://foolshare.xyz${pageUrl}" />`
    );

    if (room.galleryImages) {
      try {
        const gallery = JSON.parse(room.galleryImages);
        if (Array.isArray(gallery) && gallery.length > 0 && gallery[0].url) {
          const imgUrl = gallery[0].url.startsWith("http")
            ? gallery[0].url
            : `https://foolshare.xyz${gallery[0].url}`;
          html = html.replace(
            /<meta property="og:image" content="[^"]*" \/>/,
            `<meta property="og:image" content="${escapeHtml(imgUrl)}" />`
          );
        }
      } catch {}
    }

    return html;
  } catch (error) {
    console.error("Error injecting project room meta:", error);
    return html;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
