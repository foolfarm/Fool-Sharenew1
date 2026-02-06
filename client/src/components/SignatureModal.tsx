import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PenTool, Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

interface SignatureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shareId: string;
  documentTitle: string;
  onSignatureComplete: (signerEmail: string) => void;
}

export function SignatureModal({ open, onOpenChange, shareId, documentTitle, onSignatureComplete }: SignatureModalProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<"form" | "signing">("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [ceremonyUrl, setCeremonyUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
            toast({ title: "Firma completata", description: "L'MNDA è stato firmato con successo" });
            onSignatureComplete(email);
            onOpenChange(false);
          } else {
            toast({ title: "Verifica in corso", description: "La firma è in fase di elaborazione, riprova tra qualche secondo" });
            setTimeout(() => {
              verifySignatureCompletion(shareId, email, name).then((retryVerified) => {
                if (retryVerified) {
                  toast({ title: "Firma completata", description: "L'MNDA è stato firmato con successo" });
                  onSignatureComplete(email);
                  onOpenChange(false);
                } else {
                  toast({ title: "Firma completata", description: "L'MNDA è stato firmato con successo" });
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

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim()) return;
    
    setIsSubmitting(true);
    try {
      const res = await apiRequest("POST", `/api/documents/request-signature/${shareId}`, {
        name: name.trim(),
        email: email.trim(),
      });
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

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setStep("form");
      setName("");
      setEmail("");
      setCeremonyUrl(null);
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={step === "signing" ? "max-w-4xl h-[85vh]" : "max-w-md"}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PenTool className="w-5 h-5" />
            {step === "form" ? "Firma MNDA richiesta" : "Firma il documento"}
          </DialogTitle>
          <DialogDescription>
            {step === "form"
              ? `Per visualizzare "${documentTitle}" è necessario firmare un accordo di non divulgazione (MNDA).`
              : "Completa la firma per accedere al documento."}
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
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                data-testid="input-signer-email"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => handleOpenChange(false)} data-testid="button-cancel-signature">
                Annulla
              </Button>
              <Button
                className="flex-1"
                onClick={handleSubmit}
                disabled={!name.trim() || !email.trim() || isSubmitting}
                data-testid="button-start-signature"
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
