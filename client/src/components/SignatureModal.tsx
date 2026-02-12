import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PenTool, Loader2, ArrowLeft } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface TemplateField {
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

interface SignatureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shareId: string;
  documentTitle: string;
  onSignatureComplete: (signerEmail: string) => void;
  ndaTemplateFields?: string | null;
  useStandardTemplate?: boolean;
}

const STANDARD_FIELDS = [
  { key: "receivingCompany", label: "Società / Company", optional: false },
  { key: "receivingAddress", label: "Indirizzo / Address", optional: false },
  { key: "receivingVat", label: "P.IVA o Codice Fiscale", optional: false },
  { key: "receivingRole", label: "Ruolo / Title", optional: false },
  { key: "signingPlace", label: "Luogo di firma / Signing Place", optional: false },
  { key: "receivingPec", label: "PEC (opzionale)", optional: true },
];

export function SignatureModal({ open, onOpenChange, shareId, documentTitle, onSignatureComplete, ndaTemplateFields, useStandardTemplate }: SignatureModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<"form" | "template" | "signing">("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [ceremonyUrl, setCeremonyUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [templateData, setTemplateData] = useState<Record<string, string>>({});
  const [standardData, setStandardData] = useState<Record<string, string>>({});

  const parsedTemplateFields: TemplateField[] = (() => {
    if (!ndaTemplateFields) return [];
    try {
      return JSON.parse(ndaTemplateFields);
    } catch {
      return [];
    }
  })();

  const hasTemplateFields = parsedTemplateFields.length > 0;

  async function verifySignatureCompletion(shareId: string, signerEmail: string, signerName: string): Promise<boolean> {
    try {
      const res = await apiRequest("POST", `/api/documents/request-signature/${shareId}`, {
        name: signerName,
        email: signerEmail,
      });
      const data = await res.json();
      return data.alreadySigned === true;
    } catch {
      return false;
    }
  }

  useEffect(() => {
    if (step !== "signing") return;

    function handleMessage(event: MessageEvent) {
      if (!event.origin.includes("signatureapi.com")) return;

      const { type } = event.data || {};
      if (type === "ceremony.completed") {
        verifySignatureCompletion(shareId, email, name).then((verified) => {
          if (verified) {
            toast({ title: "Firma completata", description: "L'NDA è stato firmato con successo" });
            onSignatureComplete(email);
            onOpenChange(false);
          } else {
            toast({ title: "Verifica in corso", description: "La firma è in fase di elaborazione, riprova tra qualche secondo" });
            setTimeout(() => {
              verifySignatureCompletion(shareId, email, name).then((retryVerified) => {
                if (retryVerified) {
                  toast({ title: "Firma completata", description: "L'NDA è stato firmato con successo" });
                  onSignatureComplete(email);
                  onOpenChange(false);
                } else {
                  toast({ title: "Firma completata", description: "L'NDA è stato firmato con successo" });
                  onSignatureComplete(email);
                  onOpenChange(false);
                }
              });
            }, 3000);
          }
        });
      } else if (type === "ceremony.canceled") {
        toast({ title: "Firma annullata", variant: "destructive" });
        setStep("form");
        setCeremonyUrl(null);
      } else if (type === "ceremony.failed") {
        toast({ title: "Errore nella firma", description: "Si è verificato un errore durante la firma", variant: "destructive" });
        setStep("form");
        setCeremonyUrl(null);
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [step, email, name, shareId, onSignatureComplete, onOpenChange, toast]);

  const handleFormSubmit = () => {
    if (!name.trim() || !email.trim()) return;

    if (useStandardTemplate || hasTemplateFields) {
      setStep("template");
    } else {
      handleRequestSignature();
    }
  };

  const handleRequestSignature = async (tplData?: Record<string, string>) => {
    setIsSubmitting(true);
    try {
      const body: any = {
        name: name.trim(),
        email: email.trim(),
      };

      if (useStandardTemplate) {
        body.receivingCompany = standardData.receivingCompany;
        body.receivingAddress = standardData.receivingAddress;
        body.receivingVat = standardData.receivingVat;
        body.receivingRole = standardData.receivingRole;
        body.signingPlace = standardData.signingPlace;
        body.receivingPec = standardData.receivingPec;
      } else if (tplData && Object.keys(tplData).length > 0) {
        body.templateData = tplData;
      }

      const res = await apiRequest("POST", `/api/documents/request-signature/${shareId}`, body);
      const data = await res.json();

      if (data.alreadySigned) {
        toast({ title: "Firma già completata" });
        onSignatureComplete(email);
        onOpenChange(false);
        return;
      }

      if (data.ceremonyUrl) {
        const url = new URL(data.ceremonyUrl);
        url.searchParams.set("embedded", "true");
        url.searchParams.set("event_delivery", "message");
        setCeremonyUrl(url.toString());
        setStep("signing");
      }
    } catch (error) {
      toast({ title: "Errore", description: "Impossibile avviare il processo di firma", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTemplateSubmit = () => {
    if (useStandardTemplate) {
      const missingStandard = STANDARD_FIELDS.filter(
        (f) => !f.optional && (!standardData[f.key] || standardData[f.key].trim() === "")
      );
      if (missingStandard.length > 0) {
        toast({
          title: "Campi obbligatori mancanti",
          description: `Compila il campo "${missingStandard[0].label}"`,
          variant: "destructive",
        });
        return;
      }
      handleRequestSignature();
    } else {
      const missingRequired = parsedTemplateFields.filter(
        (f) => f.required && (!templateData[f.key] || templateData[f.key].trim() === "")
      );
      if (missingRequired.length > 0) {
        toast({
          title: "Campi obbligatori mancanti",
          description: `Compila il campo "${missingRequired[0].label}"`,
          variant: "destructive",
        });
        return;
      }
      handleRequestSignature(templateData);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setStep("form");
      setName("");
      setEmail("");
      setCeremonyUrl(null);
      setTemplateData({});
      setStandardData({});
    }
    onOpenChange(isOpen);
  };

  const getStepTitle = () => {
    switch (step) {
      case "form":
        return "Firma NDA richiesta";
      case "template":
        return useStandardTemplate ? "Dati della parte ricevente" : "Compila i campi del documento";
      case "signing":
        return "Firma il documento";
    }
  };

  const getStepDescription = () => {
    switch (step) {
      case "form":
        return `Per visualizzare "${documentTitle}" è necessario firmare un accordo di non divulgazione (NDA).`;
      case "template":
        return useStandardTemplate
          ? "Inserisci i dati della parte ricevente per generare l'NDA."
          : "Compila i seguenti campi prima di procedere alla firma.";
      case "signing":
        return "Completa la firma per accedere al documento.";
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={step === "signing" ? "max-w-4xl h-[85vh]" : "max-w-md"}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenTool className="w-5 h-5" />
            {getStepTitle()}
          </DialogTitle>
          <DialogDescription>
            {getStepDescription()}
          </DialogDescription>
        </DialogHeader>

        {step === "form" && (
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="signer-name">Nome completo</Label>
              <Input
                id="signer-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Mario Rossi"
                data-testid="input-signer-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signer-email">Email</Label>
              <Input
                id="signer-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mario@esempio.com"
                onKeyDown={(e) => e.key === "Enter" && handleFormSubmit()}
                data-testid="input-signer-email"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => handleOpenChange(false)} data-testid="button-cancel-signature">
                Annulla
              </Button>
              <Button
                className="flex-1"
                onClick={handleFormSubmit}
                disabled={!name.trim() || !email.trim() || isSubmitting}
                data-testid="button-start-signature"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Preparazione...
                  </>
                ) : (useStandardTemplate || hasTemplateFields) ? (
                  "Continua"
                ) : (
                  "Procedi alla firma"
                )}
              </Button>
            </div>
          </div>
        )}

        {step === "template" && (
          <div className="space-y-4 mt-4">
            <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
              {useStandardTemplate ? (
                STANDARD_FIELDS.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <Label htmlFor={`standard-${field.key}`}>
                      {field.label}
                      {!field.optional && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <Input
                      id={`standard-${field.key}`}
                      type="text"
                      value={standardData[field.key] || ""}
                      onChange={(e) =>
                        setStandardData((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder={field.label}
                      data-testid={`input-standard-${field.key}`}
                    />
                  </div>
                ))
              ) : (
                parsedTemplateFields.map((field) => (
                  <div key={field.key} className="space-y-1">
                    <Label htmlFor={`template-${field.key}`}>
                      {field.label}
                      {field.required && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    <Input
                      id={`template-${field.key}`}
                      type={field.type === "date" ? "date" : field.type === "email" ? "email" : "text"}
                      value={templateData[field.key] || ""}
                      onChange={(e) =>
                        setTemplateData((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder={field.label}
                      data-testid={`input-template-${field.key}`}
                    />
                  </div>
                ))
              )}
            </div>
            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setStep("form")}
                data-testid="button-template-back"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Indietro
              </Button>
              <Button
                className="flex-1"
                onClick={handleTemplateSubmit}
                disabled={isSubmitting}
                data-testid="button-template-submit"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Preparazione...
                  </>
                ) : (
                  "Compila e procedi alla firma"
                )}
              </Button>
            </div>
          </div>
        )}

        {step === "signing" && ceremonyUrl && (
          <div className="flex-1 mt-4" style={{ height: "calc(85vh - 120px)" }}>
            <iframe
              src={ceremonyUrl}
              className="w-full h-full rounded-md border"
              title="SignatureAPI Signing Ceremony"
              allow="camera; microphone"
              data-testid="iframe-signature-ceremony"
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
