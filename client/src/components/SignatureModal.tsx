import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { PenTool, Loader2, ArrowLeft, Shield, User, FileText, Check } from "lucide-react";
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

function StepIndicator({ currentStep, hasTemplate }: { currentStep: "form" | "template" | "signing"; hasTemplate: boolean }) {
  const steps = hasTemplate
    ? [
        { key: "form", label: "Identità", icon: User },
        { key: "template", label: "Dati", icon: FileText },
        { key: "signing", label: "Firma", icon: PenTool },
      ]
    : [
        { key: "form", label: "Identità", icon: User },
        { key: "signing", label: "Firma", icon: PenTool },
      ];

  const currentIndex = steps.findIndex((s) => s.key === currentStep);

  return (
    <div className="flex items-center justify-center gap-2 py-4" data-testid="step-indicator">
      {steps.map((s, i) => {
        const isCompleted = i < currentIndex;
        const isCurrent = s.key === currentStep;
        const Icon = s.icon;
        return (
          <div key={s.key} className="flex items-center gap-2">
            {i > 0 && (
              <div className={`w-8 h-px ${isCompleted || isCurrent ? "bg-primary" : "bg-border"}`} />
            )}
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                  isCompleted
                    ? "bg-primary text-primary-foreground"
                    : isCurrent
                    ? "bg-primary/10 text-primary border border-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
              </div>
              <span className={`text-[10px] font-medium ${isCurrent ? "text-foreground" : "text-muted-foreground"}`}>
                {s.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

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

  const showTemplate = useStandardTemplate || hasTemplateFields;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={step === "signing" ? "max-w-4xl h-[85vh] flex flex-col" : "max-w-md"}>
        <DialogHeader className="space-y-0 pb-0">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base">{getStepTitle()}</DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                {getStepDescription()}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <StepIndicator currentStep={step} hasTemplate={showTemplate} />

        <Separator />

        {step === "form" && (
          <div className="space-y-5 pt-2">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signer-name">Nome completo</Label>
                <Input
                  id="signer-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mario Rossi"
                  data-testid="input-signer-name"
                />
              </div>
              <div className="space-y-1.5">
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
            </div>

            <Separator />

            <div className="flex flex-wrap gap-3">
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
          <div className="space-y-5 pt-2">
            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
              {useStandardTemplate ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {STANDARD_FIELDS.map((field) => (
                    <div key={field.key} className="space-y-1.5">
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
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {parsedTemplateFields.map((field) => (
                    <div key={field.key} className="space-y-1.5">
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
                  ))}
                </div>
              )}
            </div>

            <Separator />

            <div className="flex flex-wrap gap-3">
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
                  "Procedi alla firma"
                )}
              </Button>
            </div>
          </div>
        )}

        {step === "signing" && ceremonyUrl && (
          <div className="flex-1 min-h-0 pt-2">
            <div className="rounded-md border bg-muted/20 p-1 h-full">
              <iframe
                src={ceremonyUrl}
                className="w-full h-full rounded-md"
                style={{ minHeight: "calc(85vh - 180px)" }}
                title="SignatureAPI Signing Ceremony"
                allow="camera; microphone"
                data-testid="iframe-signature-ceremony"
              />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
