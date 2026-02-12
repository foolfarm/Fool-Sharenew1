import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

export interface DetectedTemplateField {
  key: string;
  label: string;
  type: "text" | "date" | "email";
  placeholder: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  required: boolean;
}

function inferFieldType(key: string): "text" | "date" | "email" {
  const lower = key.toLowerCase();
  if (lower.includes("email") || lower.includes("e-mail") || lower.includes("posta")) return "email";
  if (lower.includes("data") || lower.includes("date")) return "date";
  return "text";
}

function keyToLabel(key: string): string {
  return key
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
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
  width: number;
  x: number;
  y: number;
}

function deduplicateFields(fields: DetectedTemplateField[]): DetectedTemplateField[] {
  const seen = new Set<string>();
  const result: DetectedTemplateField[] = [];
  for (const field of fields) {
    if (!seen.has(field.key)) {
      seen.add(field.key);
      result.push(field);
    }
  }
  return result;
}

export async function detectTemplateFields(pdfBuffer: Buffer): Promise<DetectedTemplateField[]> {
  const data = new Uint8Array(pdfBuffer);
  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const fields: DetectedTemplateField[] = [];

  console.log(`[Template Detector] Scanning ${doc.numPages} pages...`);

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
          width: item.width || (item.str.length * 7),
          x: point.x,
          y: point.y,
        };
      });

    const fullText = itemsWithPos.map((it) => it.str).join("");

    const doubleBraceRegex = /\{\{([^}]+)\}\}/g;
    let match: RegExpExecArray | null;
    while ((match = doubleBraceRegex.exec(fullText)) !== null) {
      const key = match[1].trim().toLowerCase().replace(/\s+/g, "_");
      const placeholder = match[0];

      const item = findItemContaining(itemsWithPos, placeholder) || findItemContaining(itemsWithPos, `{{${match[1]}`);
      const pos = item
        ? { x: item.x, y: item.y, width: item.width, height: item.height }
        : { x: 72, y: 400, width: 200, height: 14 };

      fields.push({
        key,
        label: keyToLabel(match[1].trim()),
        type: inferFieldType(key),
        placeholder,
        page: pageNum,
        x: pos.x,
        y: pos.y,
        width: Math.max(pos.width, placeholder.length * 7),
        height: pos.height,
        required: true,
      });

      console.log(`[Template Detector] Page ${pageNum}: found {{${match[1]}}} at x=${Math.round(pos.x)}, y=${Math.round(pos.y)}`);
    }

    const squareBracketRegex = /\[([^\[\]]{2,})\]/g;
    const squareText = itemsWithPos.map((it) => it.str).join("");
    while ((match = squareBracketRegex.exec(squareText)) !== null) {
      const inner = match[1].trim();
      if (/^signer_/i.test(inner)) continue;
      if (/^\d+$/.test(inner)) continue;
      if (inner.length > 50) continue;

      const key = inner.toLowerCase().replace(/\s+/g, "_");
      if (fields.some((f) => f.key === key)) continue;

      const placeholder = match[0];
      const item = findItemContaining(itemsWithPos, placeholder);
      const pos = item
        ? { x: item.x, y: item.y, width: item.width, height: item.height }
        : { x: 72, y: 400, width: 200, height: 14 };

      fields.push({
        key,
        label: keyToLabel(inner),
        type: inferFieldType(key),
        placeholder,
        page: pageNum,
        x: pos.x,
        y: pos.y,
        width: Math.max(pos.width, placeholder.length * 7),
        height: pos.height,
        required: true,
      });

      console.log(`[Template Detector] Page ${pageNum}: found [${inner}]`);
    }

    for (let i = 0; i < itemsWithPos.length; i++) {
      const item = itemsWithPos[i];
      const text = item.str.trim();

      const labelMatch = text.match(/^([A-Za-zÀ-ÿ\s]+)\s*:\s*_{3,}\s*$/);
      if (labelMatch) {
        const labelText = labelMatch[1].trim();
        const key = labelText.toLowerCase().replace(/\s+/g, "_");
        if (fields.some((f) => f.key === key)) continue;

        fields.push({
          key,
          label: labelText,
          type: inferFieldType(key),
          placeholder: text,
          page: pageNum,
          x: item.x,
          y: item.y,
          width: Math.max(item.width, 200),
          height: item.height,
          required: true,
        });

        console.log(`[Template Detector] Page ${pageNum}: found label pattern "${labelText}: ___"`);
        continue;
      }

      const labelColonMatch = text.match(/^([A-Za-zÀ-ÿ\s]+)\s*:\s*$/);
      if (labelColonMatch) {
        const nextItems = itemsWithPos.slice(i + 1, i + 3);
        const sameLine = nextItems.filter((ni) => Math.abs(ni.y - item.y) < 5);
        const hasUnderscores = sameLine.some((ni) => /^_{3,}/.test(ni.str.trim()));

        if (hasUnderscores) {
          const labelText = labelColonMatch[1].trim();
          const key = labelText.toLowerCase().replace(/\s+/g, "_");
          if (fields.some((f) => f.key === key)) continue;

          const underscoreItem = sameLine.find((ni) => /^_{3,}/.test(ni.str.trim()));
          const xPos = underscoreItem ? underscoreItem.x : item.x;
          const fieldWidth = underscoreItem ? underscoreItem.width : 200;

          fields.push({
            key,
            label: labelText,
            type: inferFieldType(key),
            placeholder: `${labelText}: ___`,
            page: pageNum,
            x: xPos,
            y: item.y,
            width: Math.max(fieldWidth, 200),
            height: item.height,
            required: true,
          });

          console.log(`[Template Detector] Page ${pageNum}: found label+underscore "${labelText}"`);
        }
      }
    }
  }

  await doc.destroy();

  const deduped = deduplicateFields(fields);
  console.log(`[Template Detector] Found ${deduped.length} template field(s) after dedup (from ${fields.length} raw)`);
  return deduped;
}

function findItemContaining(items: TextItemWithPos[], searchText: string): TextItemWithPos | null {
  for (const item of items) {
    if (item.str.includes(searchText)) {
      return item;
    }
  }

  let accumulated = "";
  for (const item of items) {
    accumulated += item.str;
    if (accumulated.includes(searchText)) {
      return item;
    }
  }

  return null;
}
