import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { DetectedTemplateField } from "./pdf-template-detector";

export async function fillPdfTemplate(
  pdfBuffer: Buffer,
  templateFields: DetectedTemplateField[],
  data: Record<string, string>
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.load(pdfBuffer);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();

  for (const field of templateFields) {
    const value = data[field.key];
    if (!value) continue;

    const pageIndex = field.page - 1;
    if (pageIndex < 0 || pageIndex >= pages.length) continue;

    const page = pages[pageIndex];
    const pageHeight = page.getHeight();

    const pdfX = field.x;
    const pdfY = pageHeight - field.y;

    const fontSize = Math.min(field.height * 0.85, 12);
    const coverWidth = Math.max(field.width, value.length * fontSize * 0.6);
    const coverHeight = field.height + 4;

    page.drawRectangle({
      x: pdfX - 1,
      y: pdfY - 2,
      width: coverWidth + 2,
      height: coverHeight,
      color: rgb(1, 1, 1),
    });

    page.drawText(value, {
      x: pdfX,
      y: pdfY + 1,
      size: fontSize,
      font,
      color: rgb(0, 0, 0),
    });
  }

  const filledBytes = await pdfDoc.save();
  return Buffer.from(filledBytes);
}
