import PDFDocument from "pdfkit";
import { ObjectStorageService, objectStorageClient } from "./replit_integrations/object_storage/objectStorage";
import { randomUUID } from "crypto";
import { detectAndBuildSignatureFields } from "./pdf-signature-detector";

export interface SignatureFieldConfig {
  key: string;
  type: "signature" | "text_input" | "initials" | "recipient_name" | "recipient_email";
  label: string;
  page: number;
  top: number;
  left: number;
}

export class SignatureAPIService {
  private apiKey: string;
  private baseUrl = "https://api.signatureapi.com/v1";

  constructor() {
    this.apiKey = process.env.SIGNATUREAPI_KEY || "";
  }

  async createNdaEnvelope(params: {
    signerEmail: string;
    signerName: string;
    ndaText?: string;
    ndaDocumentUrl?: string;
    ndaDocumentPath?: string | null;
    signatureFields?: string | null;
    shareId: string;
    appDomain: string;
    useStandardTemplate?: boolean;
  }): Promise<{ envelopeId: string; ceremonyUrl: string }> {
    let documentUrl: string;

    if (params.ndaDocumentUrl) {
      documentUrl = params.ndaDocumentUrl;
    } else {
      documentUrl = await this.generateAndUploadNdaPdf(
        params.ndaText ||
          "This document is confidential. By signing below, you agree not to disclose, copy, or distribute its content to any third party without prior written consent."
      );
    }

    let fields: SignatureFieldConfig[] = [];
    if (params.signatureFields) {
      try {
        fields = JSON.parse(params.signatureFields);
      } catch (e) {
        console.error("Failed to parse signatureFields:", e);
      }
    }

    let places: any[] = [];
    let fixedPositions: any[] | undefined;

    if (params.ndaDocumentUrl && fields.length > 0) {
      places = fields.map((field) => ({
        key: field.key,
        type: field.type,
        recipient_key: "signer",
      }));

      fixedPositions = fields.map((field) => ({
        place_key: field.key,
        page: field.page,
        top: field.top,
        left: field.left,
      }));
    } else if (params.ndaDocumentUrl && params.useStandardTemplate) {
      places = [
        {
          key: "signer_signature",
          type: "signature",
          recipient_key: "signer",
        },
      ];
    } else if (params.ndaDocumentUrl) {
      let autoDetected = false;

      try {
        console.log(`[SignatureAPI] Attempting PDF auto-detection. Path: ${params.ndaDocumentPath}, URL available: ${!!params.ndaDocumentUrl}`);
        const pdfBuffer = await this.downloadPdf(params.ndaDocumentUrl, params.ndaDocumentPath);
        console.log(`[SignatureAPI] PDF download result: ${pdfBuffer ? `${pdfBuffer.length} bytes` : 'null'}`);
        if (pdfBuffer) {
          const detected = await detectAndBuildSignatureFields(pdfBuffer);
          if (detected && detected.places.length > 0) {
            places = detected.places;
            fixedPositions = detected.fixedPositions;
            autoDetected = true;
            console.log(`Auto-detected ${detected.places.length} signature field(s) in PDF`);
          }
        }
      } catch (e) {
        console.error("Auto-detection of signature fields failed, using fallback:", e);
      }

      if (!autoDetected) {
        places = [
          {
            key: "signer_signature",
            type: "signature",
            recipient_key: "signer",
          },
        ];
        fixedPositions = [
          {
            place_key: "signer_signature",
            page: 1,
            top: 600,
            left: 350,
          },
        ];
      }
    } else {
      places = [
        {
          key: "signer_signature",
          type: "signature",
          recipient_key: "signer",
        },
      ];
    }

    const documentConfig: any = {
      title: "NDA",
      url: documentUrl,
      places,
    };

    if (fixedPositions) {
      documentConfig.fixed_positions = fixedPositions;
    }

    const response = await fetch(`${this.baseUrl}/envelopes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": this.apiKey,
      },
      body: JSON.stringify({
        title: "Non-Disclosure Agreement (NDA)",
        message:
          "Please review and sign the NDA before accessing the document.",
        metadata: { shareId: params.shareId },
        documents: [documentConfig],
        recipients: [
          {
            key: "signer",
            type: "signer",
            name: params.signerName,
            email: params.signerEmail,
            delivery_type: "none",
            ceremony: {
              authentication: [
                {
                  type: "custom",
                  provider: "FoolShare",
                  data: {
                    "Share ID": params.shareId,
                  },
                },
              ],
              embeddable_in: [params.appDomain, "*"],
              redirect_url: null,
            },
          },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("SignatureAPI envelope creation failed:", error);
      throw new Error(
        `Failed to create signature envelope: ${response.status}`
      );
    }

    const envelope = await response.json();

    const recipient = envelope.recipients?.[0];
    const ceremonyUrl = recipient?.ceremony?.url;

    if (!ceremonyUrl) {
      throw new Error("No ceremony URL returned from SignatureAPI");
    }

    return {
      envelopeId: envelope.id,
      ceremonyUrl,
    };
  }

  async getEnvelopeStatus(
    envelopeId: string
  ): Promise<{ status: string; deliverableUrl?: string }> {
    const response = await fetch(
      `${this.baseUrl}/envelopes/${envelopeId}`,
      {
        headers: {
          "X-API-Key": this.apiKey,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to get envelope: ${response.status}`);
    }

    const envelope = await response.json();
    return {
      status: envelope.status,
      deliverableUrl: envelope.deliverable?.url || undefined,
    };
  }

  private async downloadPdf(
    documentUrl: string,
    documentPath?: string | null
  ): Promise<Buffer | null> {
    try {
      if (documentPath && documentPath.startsWith("/objects/")) {
        const objectStorageService = new ObjectStorageService();
        const file = await objectStorageService.getObjectEntityFile(documentPath);
        const [contents] = await file.download();
        return contents;
      }

      const response = await fetch(documentUrl);
      if (!response.ok) {
        console.error("Failed to download PDF from URL:", response.status);
        return null;
      }
      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (e) {
      console.error("Error downloading PDF:", e);
      return null;
    }
  }

  private async generateAndUploadNdaPdf(ndaText: string): Promise<string> {
    const objectStorageService = new ObjectStorageService();
    const pdfBuffer = await this.createNdaPdf(ndaText);

    const objectId = randomUUID();
    const objectPath = `/objects/uploads/${objectId}`;

    const privateObjectDir = objectStorageService.getPrivateObjectDir();
    let entityDir = privateObjectDir;
    if (!entityDir.endsWith("/")) {
      entityDir = `${entityDir}/`;
    }
    const fullPath = `${entityDir}uploads/${objectId}`;

    const pathParts = fullPath.startsWith("/")
      ? fullPath.slice(1).split("/")
      : fullPath.split("/");
    const bucketName = pathParts[0];
    const objectName = pathParts.slice(1).join("/");

    const bucket = objectStorageClient.bucket(bucketName);
    const file = bucket.file(objectName);

    await file.save(pdfBuffer, {
      contentType: "application/pdf",
      metadata: {
        contentType: "application/pdf",
      },
    });

    const signedUrl = await objectStorageService.getSignedReadUrl(
      objectPath,
      3600
    );
    return signedUrl;
  }

  private createNdaPdf(ndaText: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: "A4",
        margins: { top: 60, bottom: 60, left: 60, right: 60 },
      });

      const chunks: Buffer[] = [];
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .text("Non-Disclosure Agreement", { align: "center" });
      doc.moveDown(2);

      doc.fontSize(11).font("Helvetica").text(ndaText, {
        align: "left",
        lineGap: 4,
      });

      doc.moveDown(3);
      doc.moveTo(60, doc.y).lineTo(535, doc.y).stroke();
      doc.moveDown(1);

      doc.fontSize(11).font("Helvetica-Bold").text("Signature:");
      doc.moveDown(0.5);
      doc.fontSize(11).font("Helvetica").text("[[signer_signature]]");
      doc.moveDown(1);

      doc.end();
    });
  }
}

export const signatureApiService = new SignatureAPIService();
