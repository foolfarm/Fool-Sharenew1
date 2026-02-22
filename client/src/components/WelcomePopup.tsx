import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Shield, FolderLock, Rocket, Lock, Sparkles } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface WelcomePopupProps {
  open: boolean;
  onClose: () => void;
}

export function WelcomePopup({ open, onClose }: WelcomePopupProps) {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  const markSeenMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/user/welcome-seen");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
  });

  const handleClose = async () => {
    if (dontShowAgain) {
      await markSeenMutation.mutateAsync();
    }
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) handleClose(); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="w-5 h-5 text-primary" />
            Benvenuto in FoolShare!
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <p className="text-sm text-muted-foreground leading-relaxed">
            FoolShare ti consente di condividere documenti in completa sicurezza, creare data room professionali e proteggere i tuoi contenuti con NDA e firma digitale.
          </p>

          <div className="grid gap-3">
            <div className="flex gap-3 items-start p-3 rounded-lg bg-muted/40">
              <Shield className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium">Condivisione Sicura</p>
                <p className="text-xs text-muted-foreground">Condividi documenti con link protetti, traccia visualizzazioni e download in tempo reale.</p>
              </div>
            </div>

            <div className="flex gap-3 items-start p-3 rounded-lg bg-muted/40">
              <FolderLock className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium">Data Room & NDA</p>
                <p className="text-xs text-muted-foreground">Crea data room professionali e richiedi NDA semplici o con firma digitale per garantire la massima sicurezza.</p>
              </div>
            </div>

            <div className="flex gap-3 items-start p-3 rounded-lg bg-muted/40">
              <Lock className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium">Tecnologia Fragmentalis</p>
                <p className="text-xs text-muted-foreground">Basata sulla tecnologia sicura Fragmentalis che assicura la massima protezione dei tuoi dati.</p>
              </div>
            </div>

            <div className="flex gap-3 items-start p-3 rounded-lg bg-muted/40">
              <Rocket className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium">Fundraising & Investimenti</p>
                <p className="text-xs text-muted-foreground">Apri raccolte fondi, definisci il tuo round e ricevi soft commitment dai tuoi investitori in completa sicurezza.</p>
              </div>
            </div>
          </div>

          <div className="text-center py-2">
            <p className="text-sm font-medium text-primary">Provalo gratis per 7 giorni</p>
            <p className="text-xs text-muted-foreground">Nessuna carta di credito richiesta</p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Checkbox
              id="dont-show-again"
              checked={dontShowAgain}
              onCheckedChange={(c) => setDontShowAgain(c === true)}
              data-testid="checkbox-dont-show-welcome"
            />
            <label htmlFor="dont-show-again" className="text-xs text-muted-foreground cursor-pointer">
              Non mostrare più questo messaggio
            </label>
          </div>

          <Button
            className="w-full"
            onClick={handleClose}
            disabled={markSeenMutation.isPending}
            data-testid="button-welcome-start"
          >
            {markSeenMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            Inizia ora
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
