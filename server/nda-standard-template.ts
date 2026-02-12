import PDFDocument from "pdfkit";

export interface NdaTemplateData {
  disclosingCompany: string;
  disclosingAddress: string;
  disclosingVat: string;
  disclosingTaxCode: string;
  disclosingRepresentative: string;
  disclosingRole: string;
  disclosingEmail: string;
  disclosingPec: string;

  receivingFullname: string;
  receivingCompany: string;
  receivingAddress: string;
  receivingVat: string;
  receivingEmail: string;
  receivingRole: string;
  receivingPec: string;

  effectiveDate: string;
  signingDate: string;
  signingPlace: string;
}

const PAGE_MARGIN = 60;
const CONTENT_WIDTH = 595.28 - PAGE_MARGIN * 2;
const INDENT = 20;

export async function generateStandardNdaPdf(data: NdaTemplateData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 80, bottom: 80, left: PAGE_MARGIN, right: PAGE_MARGIN },
      bufferPages: true,
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    renderTitle(doc, data);
    renderParties(doc, data);
    renderPreamble(doc, data);
    renderArticles(doc, data);
    renderSigningSection(doc, data);
    addHeadersAndFooters(doc);

    doc.end();
  });
}

function checkPageSpace(doc: typeof PDFDocument.prototype, needed: number) {
  const pageBottom = 841.89 - 80;
  if (doc.y + needed > pageBottom) {
    doc.addPage();
  }
}

function renderTitle(doc: typeof PDFDocument.prototype, data: NdaTemplateData) {
  doc.fontSize(9).font("Helvetica").text("CONFIDENTIAL / RISERVATO", {
    align: "center",
  });
  doc.moveDown(1.5);

  doc.fontSize(16).font("Helvetica-Bold").text("NON-DISCLOSURE AGREEMENT", {
    align: "center",
  });
  doc.fontSize(16).font("Helvetica-Bold").text("ACCORDO DI RISERVATEZZA", {
    align: "center",
  });
  doc.moveDown(0.5);

  doc.fontSize(14).font("Helvetica").text("(Unilateral / Unilaterale)", {
    align: "center",
  });
  doc.moveDown(1);

  doc.fontSize(10).font("Helvetica").text(
    `Effective Date / Data di Efficacia: ${data.effectiveDate}`,
    { align: "left" }
  );
  doc.moveDown(1.5);
}

function renderParties(doc: typeof PDFDocument.prototype, data: NdaTemplateData) {
  doc.fontSize(11).font("Helvetica-Bold").text("DISCLOSING PARTY / PARTE DIVULGANTE");
  doc.moveDown(0.3);

  const partyFieldsDisclosing = [
    ["Company name / Ragione Sociale", data.disclosingCompany],
    ["Registered office / Sede Legale", data.disclosingAddress],
    ["VAT / P.IVA", data.disclosingVat],
    ["Tax Code / C.F.", data.disclosingTaxCode],
    ["Legal Representative / Legale Rappresentante", data.disclosingRepresentative],
    ["Role / Ruolo", data.disclosingRole],
    ["Email", data.disclosingEmail],
    ["PEC", data.disclosingPec],
  ];

  doc.fontSize(10).font("Helvetica");
  for (const [label, value] of partyFieldsDisclosing) {
    doc.text(`${label}: ${value}`);
  }
  doc.moveDown(1);

  doc.fontSize(11).font("Helvetica-Bold").text("RECEIVING PARTY / PARTE RICEVENTE");
  doc.moveDown(0.3);

  const partyFieldsReceiving = [
    ["Full Name / Nome e Cognome", data.receivingFullname],
    ["Company (if applicable) / Società", data.receivingCompany],
    ["Address / Indirizzo e residenza", data.receivingAddress],
    ["VAT or Tax Code / P.IVA o C.F.", data.receivingVat],
    ["Email", data.receivingEmail],
    ["PEC", data.receivingPec],
  ];

  doc.fontSize(10).font("Helvetica");
  for (const [label, value] of partyFieldsReceiving) {
    doc.text(`${label}: ${value}`);
  }
  doc.moveDown(1.5);
}

function renderPreamble(doc: typeof PDFDocument.prototype, data: NdaTemplateData) {
  checkPageSpace(doc, 120);
  doc.fontSize(11).font("Helvetica-Bold").text("PREMESSE / PREAMBLE");
  doc.moveDown(0.5);

  doc.fontSize(10).font("Helvetica");
  doc.text(
    `WHEREAS, ${data.disclosingCompany} (the "Disclosing Party") possesses certain confidential and proprietary information relating to its business, technology, strategies, products, services, financial data, intellectual property, and other matters ("Confidential Information");`,
    { lineGap: 3 }
  );
  doc.moveDown(0.5);
  doc.text(
    `WHEREAS, ${data.receivingFullname} (the "Receiving Party") desires to receive certain Confidential Information for the purpose of evaluating a potential business relationship, collaboration, investment, or partnership (the "Purpose");`,
    { lineGap: 3 }
  );
  doc.moveDown(0.5);
  doc.text(
    "NOW THEREFORE, in consideration of the mutual promises contained herein and for other good and valuable consideration, the parties agree as follows:",
    { lineGap: 3 }
  );
  doc.moveDown(1);
}

function renderArticles(doc: typeof PDFDocument.prototype, _data: NdaTemplateData) {
  const articles: { title: string; body: string; items?: string[] }[] = [
    {
      title: "1. DEFINITION OF CONFIDENTIAL INFORMATION / DEFINIZIONE DI INFORMAZIONI RISERVATE",
      body: `"Confidential Information" shall mean all information, in any form or medium (written, oral, electronic, visual, or otherwise), disclosed by the Disclosing Party to the Receiving Party, including but not limited to:`,
      items: [
        "(a) business plans, strategies, financial data, projections, pricing, customer lists, supplier agreements, and market analyses;",
        "(b) technical information, source code, algorithms, designs, specifications, prototypes, inventions, patents, trade secrets, and know-how;",
        "(c) any information related to products, services, processes, or technologies under development;",
        "(d) any other information designated as confidential or that, given the nature of the information or the circumstances of disclosure, ought reasonably to be treated as confidential.",
      ],
    },
    {
      title: "2. OBLIGATIONS OF THE RECEIVING PARTY / OBBLIGHI DELLA PARTE RICEVENTE",
      body: "The Receiving Party agrees to:",
      items: [
        "(a) hold all Confidential Information in strict confidence and not disclose it to any third party without the prior written consent of the Disclosing Party;",
        "(b) use the Confidential Information solely for the Purpose and not for any other purpose whatsoever;",
        "(c) limit access to the Confidential Information to those employees, agents, or advisors who have a need to know and who are bound by confidentiality obligations no less restrictive than those contained herein;",
        "(d) protect the Confidential Information using the same degree of care it uses to protect its own confidential information, but in no event less than reasonable care;",
        "(e) promptly notify the Disclosing Party in writing of any unauthorized use or disclosure of the Confidential Information.",
      ],
    },
    {
      title: "3. EXCLUSIONS / ECCEZIONI",
      body: "The obligations set forth in this Agreement shall not apply to information that:",
      items: [
        "(a) was already in the public domain at the time of disclosure, or subsequently enters the public domain through no fault of the Receiving Party;",
        "(b) was already known to the Receiving Party prior to disclosure, as evidenced by written records;",
        "(c) is independently developed by the Receiving Party without use of or reference to the Confidential Information;",
        "(d) is disclosed by a third party who has the legal right to make such disclosure without any obligation of confidentiality;",
        '(e) is required to be disclosed by law, regulation, or court order, provided that the Receiving Party gives the Disclosing Party prompt written notice to allow the Disclosing Party to seek a protective order.',
      ],
    },
    {
      title: "4. INTELLECTUAL PROPERTY / PROPRIETÀ INTELLETTUALE",
      body: "Nothing in this Agreement grants the Receiving Party any rights, title, or interest in or to any Confidential Information or any intellectual property rights of the Disclosing Party. All Confidential Information remains the sole and exclusive property of the Disclosing Party.",
    },
    {
      title: "5. RETURN OF INFORMATION / RESTITUZIONE DELLE INFORMAZIONI",
      body: "Upon written request by the Disclosing Party or upon termination of this Agreement, the Receiving Party shall promptly return or destroy all copies of the Confidential Information in its possession and shall certify in writing that it has done so. The Receiving Party may retain one archival copy solely for compliance and legal purposes, subject to the ongoing confidentiality obligations herein.",
    },
    {
      title: "6. TERM AND DURATION / DURATA",
      body: "This Agreement shall remain in effect for a period of three (3) years from the Effective Date. The confidentiality obligations set forth herein shall survive the expiration or termination of this Agreement for a further period of two (2) years.",
    },
    {
      title: "7. REMEDIES / RIMEDI",
      body: "The Receiving Party acknowledges that any breach of this Agreement may cause irreparable harm to the Disclosing Party for which monetary damages would be an inadequate remedy. The Disclosing Party shall be entitled to seek injunctive or other equitable relief, in addition to any other remedies available at law or in equity.",
    },
    {
      title: "8. NO OBLIGATION / NESSUN OBBLIGO",
      body: "Nothing in this Agreement shall obligate either party to enter into any further agreement or business relationship. The Disclosing Party makes no representations or warranties regarding the accuracy or completeness of the Confidential Information.",
    },
    {
      title: "9. GOVERNING LAW / LEGGE APPLICABILE",
      body: "This Agreement shall be governed by and construed in accordance with the laws of the Italian Republic. Any dispute arising out of or in connection with this Agreement shall be submitted to the exclusive jurisdiction of the Court of Milan (Tribunale di Milano), Italy.",
    },
    {
      title: "10. MISCELLANEOUS / DISPOSIZIONI VARIE",
      body: "",
      items: [
        "(a) This Agreement constitutes the entire agreement between the parties with respect to the subject matter hereof and supersedes all prior agreements.",
        "(b) No amendment shall be valid unless made in writing and signed by both parties.",
        "(c) If any provision is found invalid, the remaining provisions shall continue in full force and effect.",
        "(d) The failure of either party to enforce any provision shall not constitute a waiver of such right.",
      ],
    },
  ];

  for (const article of articles) {
    checkPageSpace(doc, 60);

    doc.fontSize(11).font("Helvetica-Bold").text(article.title, {
      lineGap: 2,
    });
    doc.moveDown(0.3);

    if (article.body) {
      doc.fontSize(10).font("Helvetica").text(article.body, {
        lineGap: 3,
      });
    }

    if (article.items) {
      doc.moveDown(0.3);
      doc.fontSize(10).font("Helvetica");
      for (const item of article.items) {
        checkPageSpace(doc, 30);
        doc.text(item, PAGE_MARGIN + INDENT, doc.y, {
          width: CONTENT_WIDTH - INDENT,
          lineGap: 3,
        });
      }
    }

    doc.moveDown(0.8);
  }
}

function renderSigningSection(doc: typeof PDFDocument.prototype, data: NdaTemplateData) {
  checkPageSpace(doc, 220);

  doc.moveDown(0.5);
  doc.moveTo(PAGE_MARGIN, doc.y).lineTo(595.28 - PAGE_MARGIN, doc.y).stroke();
  doc.moveDown(1);

  doc.fontSize(10).font("Helvetica-Bold").text(
    "BY SIGNING BELOW, THE RECEIVING PARTY ACKNOWLEDGES HAVING READ, UNDERSTOOD, AND AGREED TO ALL THE TERMS AND CONDITIONS OF THIS NON-DISCLOSURE AGREEMENT.",
    { lineGap: 3 }
  );
  doc.moveDown(0.3);
  doc.fontSize(10).font("Helvetica-Bold").text(
    "CON LA FIRMA QUI SOTTO, LA PARTE RICEVENTE DICHIARA DI AVER LETTO, COMPRESO E ACCETTATO TUTTI I TERMINI E LE CONDIZIONI DEL PRESENTE ACCORDO DI RISERVATEZZA.",
    { lineGap: 3 }
  );
  doc.moveDown(1.5);

  doc.fontSize(10).font("Helvetica");
  doc.text(`Full Name / Nome e Cognome: ${data.receivingFullname}`);
  doc.moveDown(0.3);
  doc.text(`Company / Società: ${data.receivingCompany}`);
  doc.moveDown(0.3);
  doc.text(`Title / Ruolo: ${data.receivingRole}`);
  doc.moveDown(0.3);
  doc.text(`Date / Data: ${data.signingDate}`);
  doc.moveDown(0.3);
  doc.text(`Place / Luogo: ${data.signingPlace}`);
  doc.moveDown(0.3);
  doc.text("Signature / Firma: [[signer_signature]]");
}

function addHeadersAndFooters(doc: typeof PDFDocument.prototype) {
  const pages = doc.bufferedPageRange();
  const totalPages = pages.count;

  for (let i = 0; i < totalPages; i++) {
    doc.switchToPage(i);

    doc.save();
    doc.fontSize(8).font("Helvetica").fillColor("#888888");

    doc.text(
      "CONFIDENTIAL / RISERVATO",
      PAGE_MARGIN,
      30,
      { width: CONTENT_WIDTH, align: "right" }
    );

    doc.text(
      `Page / Pagina ${i + 1} / ${totalPages}`,
      PAGE_MARGIN,
      841.89 - 50,
      { width: CONTENT_WIDTH, align: "center" }
    );

    doc.restore();
  }
}
