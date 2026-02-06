import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

export interface DetectedSignaturePosition {
  page: number;
  top: number;
  left: number;
  width: number;
}

const FIRMA_PATTERNS = [
  /\(firma\)/i,
  /\bfirma\b/i,
  /\bsignature\b/i,
  /\(signature\)/i,
];

function transformPoint(
  transform: number[],
  viewportTransform: number[]
): { x: number; y: number } {
  const combined = pdfjsLib.Util.transform(viewportTransform, transform);
  return { x: combined[4], y: combined[5] };
}

export async function detectSignaturePositions(
  pdfBuffer: Buffer
): Promise<DetectedSignaturePosition[]> {
  const data = new Uint8Array(pdfBuffer);
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const positions: DetectedSignaturePosition[] = [];

  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();

    for (const item of textContent.items) {
      const textItem = item as any;
      if (!textItem.str || !textItem.transform) continue;

      const text = textItem.str.trim();
      const matched = FIRMA_PATTERNS.some((pattern) => pattern.test(text));

      if (matched) {
        const point = transformPoint(textItem.transform, viewport.transform);
        const textHeight = textItem.height || 12;

        const signatureTop = point.y - textHeight - 50;
        const signatureLeft = point.x;

        positions.push({
          page: pageNum,
          top: Math.max(0, Math.round(signatureTop)),
          left: Math.max(0, Math.round(signatureLeft)),
          width: 200,
        });
      }
    }
  }

  await doc.destroy();

  const deduped = deduplicatePositions(positions);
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
        Math.abs(existing.top - pos.top) < 30 &&
        Math.abs(existing.left - pos.left) < 30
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
    return null;
  }

  console.log("Detected signature positions:", JSON.stringify(positions, null, 2));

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
