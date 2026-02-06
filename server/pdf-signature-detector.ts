import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

export interface DetectedSignaturePosition {
  page: number;
  top: number;
  left: number;
  width: number;
}

function isSignatureLabel(text: string): boolean {
  const trimmed = text.trim();

  if (/^\(firma\)$/i.test(trimmed)) return true;
  if (/^\(signature\)$/i.test(trimmed)) return true;

  if (/^firma$/i.test(trimmed)) return true;
  if (/^signature$/i.test(trimmed)) return true;

  if (/^firma\s*[:.]?\s*$/i.test(trimmed)) return true;
  if (/^signature\s*[:.]?\s*$/i.test(trimmed)) return true;

  return false;
}

function transformPoint(
  transform: number[],
  viewportTransform: number[]
): { x: number; y: number } {
  const combined = (pdfjsLib as any).Util.transform(viewportTransform, transform);
  return { x: combined[4], y: combined[5] };
}

export async function detectSignaturePositions(
  pdfBuffer: Buffer
): Promise<DetectedSignaturePosition[]> {
  const data = new Uint8Array(pdfBuffer);
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const positions: DetectedSignaturePosition[] = [];

  console.log(`[Signature Detector] Scanning ${doc.numPages} pages...`);

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();

    const allItems = textContent.items as any[];

    for (let i = 0; i < allItems.length; i++) {
      const textItem = allItems[i];
      if (!textItem.str || !textItem.transform) continue;

      const text = textItem.str.trim();

      if (text.toLowerCase().includes("firma") || text.toLowerCase().includes("signature")) {
        const point = transformPoint(textItem.transform, viewport.transform);
        console.log(`[Signature Detector] Page ${pageNum}: found "${text}" at x=${Math.round(point.x)}, y=${Math.round(point.y)}, len=${text.length}, isLabel=${isSignatureLabel(text)}`);
      }

      if (!isSignatureLabel(text)) continue;

      const point = transformPoint(textItem.transform, viewport.transform);
      const textHeight = textItem.height || 12;

      const signatureTop = point.y - textHeight - 40;
      const signatureLeft = point.x;

      positions.push({
        page: pageNum,
        top: Math.max(0, Math.round(signatureTop)),
        left: Math.max(0, Math.round(signatureLeft)),
        width: 200,
      });
    }
  }

  await doc.destroy();

  const deduped = deduplicatePositions(positions);
  console.log(`[Signature Detector] Found ${deduped.length} signature position(s) after dedup (from ${positions.length} raw)`);
  return deduped;
}

function deduplicatePositions(
  positions: DetectedSignaturePosition[]
): DetectedSignaturePosition[] {
  const result: DetectedSignaturePosition[] = [];

  for (const pos of positions) {
    const isDuplicate = result.some(
      (existing) =>
        existing.page === pos.page &&
        Math.abs(existing.top - pos.top) < 40 &&
        Math.abs(existing.left - pos.left) < 40
    );
    if (!isDuplicate) {
      result.push(pos);
    }
  }

  return result;
}

export async function detectAndBuildSignatureFields(
  pdfBuffer: Buffer
): Promise<{
  places: Array<{ key: string; type: string; recipient_key: string }>;
  fixedPositions: Array<{
    place_key: string;
    page: number;
    top: number;
    left: number;
  }>;
} | null> {
  const positions = await detectSignaturePositions(pdfBuffer);

  if (positions.length === 0) {
    console.log("[Signature Detector] No signature positions detected, using fallback");
    return null;
  }

  console.log("[Signature Detector] Final positions:", JSON.stringify(positions, null, 2));

  const places = positions.map((pos, idx) => ({
    key: `auto_signature_${idx + 1}`,
    type: "signature" as const,
    recipient_key: "signer",
  }));

  const fixedPositions = positions.map((pos, idx) => ({
    place_key: `auto_signature_${idx + 1}`,
    page: pos.page,
    top: pos.top,
    left: pos.left,
  }));

  return { places, fixedPositions };
}
