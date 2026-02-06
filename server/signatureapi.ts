export class SignatureAPIService {
  private apiKey: string;
  private baseUrl = "https://api.signatureapi.com/v1";

  constructor() {
    this.apiKey = process.env.SIGNATUREAPI_KEY || "";
  }

  async createMndaEnvelope(params: {
    signerEmail: string;
    signerName: string;
    ndaText?: string;
    ndaDocumentUrl?: string;
    shareId: string;
    appDomain: string;
  }): Promise<{ envelopeId: string; ceremonyUrl: string }> {
    let documentConfig: any;

    if (params.ndaDocumentUrl) {
      documentConfig = {
        title: "NDA",
        url: params.ndaDocumentUrl,
        places: [
          {
            key: "signer_signature",
            type: "signature",
            recipient_key: "signer",
          },
        ],
      };
    } else {
      documentConfig = {
        title: "MNDA",
        data: {
          format: "html",
          content: this.generateMndaHtml(params.ndaText || ""),
        },
        places: [
          {
            key: "signer_signature",
            type: "signature",
            recipient_key: "signer",
          },
          {
            key: "signer_date",
            type: "date",
            recipient_key: "signer",
          },
        ],
      };
    }

    const response = await fetch(`${this.baseUrl}/envelopes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": this.apiKey,
      },
      body: JSON.stringify({
        title: "Non-Disclosure Agreement (NDA)",
        message: "Please review and sign the NDA before accessing the document.",
        metadata: { shareId: params.shareId },
        documents: [documentConfig],
        recipients: [
          {
            key: "signer",
            type: "signer",
            name: params.signerName,
            email: params.signerEmail,
            delivery_type: "none",
            ceremony_creation: "automatic",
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
      throw new Error(`Failed to create signature envelope: ${response.status}`);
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

  async getEnvelopeStatus(envelopeId: string): Promise<{ status: string; deliverableUrl?: string }> {
    const response = await fetch(`${this.baseUrl}/envelopes/${envelopeId}`, {
      headers: {
        "X-API-Key": this.apiKey,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get envelope: ${response.status}`);
    }

    const envelope = await response.json();
    return {
      status: envelope.status,
      deliverableUrl: envelope.deliverable?.url || undefined,
    };
  }

  private generateMndaHtml(ndaText: string): string {
    return `
      <html>
        <body style="font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto;">
          <h1 style="text-align: center; margin-bottom: 30px;">Mutual Non-Disclosure Agreement</h1>
          <div style="line-height: 1.6; white-space: pre-wrap;">${this.escapeHtml(ndaText)}</div>
          <div style="margin-top: 50px; border-top: 1px solid #ccc; padding-top: 20px;">
            <p><strong>Signature:</strong></p>
            <p>[[signer_signature]]</p>
            <p><strong>Date:</strong></p>
            <p>[[signer_date]]</p>
          </div>
        </body>
      </html>
    `;
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
}

export const signatureApiService = new SignatureAPIService();
