import { execFileSync } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { randomUUID } from "crypto";

export const CONVERTIBLE_MIME_TYPES: Record<string, string> = {
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
  "application/vnd.ms-powerpoint": ".ppt",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/msword": ".doc",
};

const ALLOWED_EXTENSIONS = new Set(Object.values(CONVERTIBLE_MIME_TYPES));

export function isConvertibleType(mimeType: string): boolean {
  return mimeType in CONVERTIBLE_MIME_TYPES;
}

export function getExtensionForMimeType(mimeType: string): string | null {
  return CONVERTIBLE_MIME_TYPES[mimeType] || null;
}

export async function convertToPdf(inputBuffer: Buffer, mimeType: string): Promise<Buffer> {
  const ext = getExtensionForMimeType(mimeType);
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(`Unsupported mime type for conversion: ${mimeType}`);
  }

  const tempDir = path.join(os.tmpdir(), `pdf-convert-${randomUUID()}`);
  fs.mkdirSync(tempDir, { recursive: true });

  const inputFilename = `input${ext}`;
  const inputFilePath = path.join(tempDir, inputFilename);

  try {
    console.log(`[PDF Converter] Writing temp file: ${inputFilePath} (${inputBuffer.length} bytes)`);
    fs.writeFileSync(inputFilePath, inputBuffer);

    console.log(`[PDF Converter] Running LibreOffice conversion...`);
    execFileSync("libreoffice", [
      "--headless",
      "--convert-to", "pdf",
      "--outdir", tempDir,
      inputFilePath,
    ], {
      timeout: 60000,
      stdio: "pipe",
    });

    const pdfFilename = inputFilename.replace(/\.[^.]+$/, ".pdf");
    const pdfFilePath = path.join(tempDir, pdfFilename);

    if (!fs.existsSync(pdfFilePath)) {
      throw new Error(`PDF output file not found: ${pdfFilePath}`);
    }

    console.log(`[PDF Converter] Reading converted PDF: ${pdfFilePath}`);
    const pdfBuffer = fs.readFileSync(pdfFilePath);
    console.log(`[PDF Converter] Conversion complete: ${pdfBuffer.length} bytes`);

    return pdfBuffer;
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
      console.log(`[PDF Converter] Cleaned up temp dir: ${tempDir}`);
    } catch (cleanupErr) {
      console.error(`[PDF Converter] Failed to clean up temp dir: ${tempDir}`, cleanupErr);
    }
  }
}
