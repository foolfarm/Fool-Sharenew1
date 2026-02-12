import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

export interface DetectedSignaturePosition {
  page: number;
  top: number;
  left: number;
  width: number;
}

function isExplicitMarker(text: string): boolean {
  const trimmed = text.trim();
  if (/^\(firma\)$/i.test(trimmed)) return true;
  if (/^\(signature\)$/i.test(trimmed)) return true;
  if (/^\[\[signer_signature\]\]$/i.test(trimmed)) return true;
  return false;
}

function isSignatureLabelWithColon(text: string): boolean {
  const trimmed = text.trim();
  if (/^firma\s*[:]\s*[_\s]*$/i.test(trimmed)) return true;
  if (/^signature\s*[:]\s*[_\s]*$/i.test(trimmed)) return true;
  if (/^firma\s*[:]\s*$/i.test(trimmed)) return true;
  if (/^signature\s*[:]\s*$/i.test(trimmed)) return true;
  return false;
}

function looksLikeSignatureLine(text: string): boolean {
  const trimmed = text.trim();
  if (/^[_]{3,}/.test(trimmed)) return true;
  if (/^[:]\s*[_]*/.test(trimmed)) return true;
  if (/^[:.]\s*$/.test(trimmed)) return true;
  return false;
}

function transformPoint(
  transform: number[],
  viewportTransform: number[]
): { x: number; y: number } {
  const combined = (pdfjsLib as any).Util.transform(viewportTransform, transform);
  return { x: combined[4], y: combined[5] };
}

interface TextItemWithPos {
  str: string;
  transform: number[];
  height: number;
  x: number;
  y: number;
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

    const itemsWithPos: TextItemWithPos[] = allItems
      .filter((item: any) => item.str && item.transform)
      .map((item: any) => {
        const point = transformPoint(item.transform, viewport.transform);
        return {
          str: item.str,
          transform: item.transform,
          height: item.height || 12,
          x: point.x,
          y: point.y,
        };
      });

    for (let i = 0; i < itemsWithPos.length; i++) {
      const item = itemsWithPos[i];
      const text = item.str.trim();

      if (text.toLowerCase().includes("firma") || text.toLowerCase().includes("signature")) {
        console.log(`[Signature Detector] Page ${pageNum}: found "${text}" at x=${Math.round(item.x)}, y=${Math.round(item.y)}, len=${text.length}`);
      }

      if (isExplicitMarker(text)) {
        console.log(`[Signature Detector] -> Matched as EXPLICIT MARKER`);
        const signatureTop = item.y - item.height - 40;
        positions.push({
          page: pageNum,
          top: Math.max(0, Math.round(signatureTop)),
          left: Math.max(0, Math.round(item.x)),
          width: 200,
        });
        continue;
      }

      if (isSignatureLabelWithColon(text)) {
        console.log(`[Signature Detector] -> Matched as LABEL WITH COLON: "${text}"`);
        const signatureTop = item.y - item.height - 40;
        positions.push({
          page: pageNum,
          top: Math.max(0, Math.round(signatureTop)),
          left: Math.max(0, Math.round(item.x)),
          width: 200,
        });
        continue;
      }

      if (/^firma$/i.test(text.trim()) || /^signature$/i.test(text.trim())) {
        const nextItems = itemsWithPos.slice(i + 1, i + 4);
        const sameLineItems = nextItems.filter(
          (ni) => Math.abs(ni.y - item.y) < 5
        );

        let hasSignatureContext = false;

        for (const nextItem of sameLineItems) {
          if (looksLikeSignatureLine(nextItem.str)) {
            hasSignatureContext = true;
            break;
          }
        }

        if (!hasSignatureContext) {
          const prevItems = itemsWithPos.slice(Math.max(0, i - 3), i);
          const sameLine = prevItems.filter(
            (pi) => Math.abs(pi.y - item.y) < 5
          );
          for (const prevItem of sameLine) {
            const prevText = prevItem.str.trim().toLowerCase();
            if (prevText.length > 15) {
              hasSignatureContext = false;
              console.log(`[Signature Detector] -> REJECTED: "Firma" in body text (prev: "${prevItem.str.trim().substring(0, 40)}...")`);
              break;
            }
          }

          if (!hasSignatureContext) {
            const nextOnLine = sameLineItems.map(n => n.str.trim()).join("");
            if (nextOnLine.length > 20 && !/[_:.]/.test(nextOnLine.substring(0, 5))) {
              console.log(`[Signature Detector] -> REJECTED: "Firma" followed by long text`);
              continue;
            }
          }
        }

        if (hasSignatureContext) {
          console.log(`[Signature Detector] -> Matched as STANDALONE with context confirmation`);
          const signatureTop = item.y - item.height - 40;
          positions.push({
            page: pageNum,
            top: Math.max(0, Math.round(signatureTop)),
            left: Math.max(0, Math.round(item.x)),
            width: 200,
          });
        } else {
          const isInBottomHalf = item.y > viewport.height * 0.5;
          const hasNearbyLabels = itemsWithPos.some((other) => {
            if (Math.abs(other.y - item.y) > 60) return false;
            if (other === item) return false;
            const ot = other.str.trim().toLowerCase();
            return /^nome\s*[:.]?/i.test(ot) || /^data\s*[:.]?/i.test(ot) || /^luogo\s*[:.]?/i.test(ot) || /^carica\s*[:.]?/i.test(ot);
          });

          if (isInBottomHalf && hasNearbyLabels) {
            console.log(`[Signature Detector] -> Matched via CONTEXTUAL (bottom half + nearby labels)`);
            const signatureTop = item.y - item.height - 40;
            positions.push({
              page: pageNum,
              top: Math.max(0, Math.round(signatureTop)),
              left: Math.max(0, Math.round(item.x)),
              width: 200,
            });
          } else {
            console.log(`[Signature Detector] -> SKIPPED: standalone "Firma" without sufficient context (bottomHalf=${isInBottomHalf}, nearbyLabels=${hasNearbyLabels})`);
          }
        }
      }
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
