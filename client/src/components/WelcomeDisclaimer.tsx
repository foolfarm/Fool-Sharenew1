import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Loader2, Shield } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface WelcomeDisclaimerProps {
  open: boolean;
}

export function WelcomeDisclaimer({ open }: WelcomeDisclaimerProps) {
  const [accepted, setAccepted] = useState(false);

  const acceptMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/user/accept-disclaimer");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
  });

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()} hideCloseButton>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Shield className="w-5 h-5 text-primary" />
            Benvenuto su FoolShare
          </DialogTitle>
          <DialogDescription>
            Prima di continuare, ti chiediamo di leggere e accettare i seguenti termini.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 max-h-[50vh] pr-4">
          <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
            <p className="font-semibold text-foreground">Termini di utilizzo e Disclaimer</p>

            <p>
              Utilizzando FoolShare, l'utente riconosce e accetta che la piattaforma fornisce esclusivamente
              un servizio tecnologico di condivisione documenti, gestione data room e strumenti di fundraising.
              FoolShare non fornisce consulenza finanziaria, legale o di investimento di alcun tipo.
            </p>

            <p className="font-semibold text-foreground">Esonero di responsabilita</p>

            <p>
              FoolShare S.r.l. (e la sua controllante Fragmentalis Technology) e i suoi amministratori, dipendenti
              e collaboratori sono esonerati da qualsiasi responsabilita diretta o indiretta derivante da:
            </p>

            <ul className="list-disc pl-5 space-y-1">
              <li>Decisioni di investimento prese dagli utenti sulla base di documenti condivisi tramite la piattaforma</li>
              <li>Perdite finanziarie di qualsiasi natura legate all'utilizzo della piattaforma</li>
              <li>Accuratezza, completezza o veridicita dei contenuti caricati dagli utenti</li>
              <li>Interruzioni del servizio, perdita di dati o malfunzionamenti tecnici</li>
              <li>Utilizzo improprio della piattaforma da parte di terzi</li>
            </ul>

            <p className="font-semibold text-foreground">Trattamento dei dati personali</p>

            <p>
              I dati personali forniti durante la registrazione e l'utilizzo della piattaforma sono trattati
              in conformita al Regolamento (UE) 2016/679 (GDPR) e alla normativa italiana vigente in materia
              di protezione dei dati personali. I dati vengono utilizzati esclusivamente per:
            </p>

            <ul className="list-disc pl-5 space-y-1">
              <li>Erogazione e miglioramento del servizio</li>
              <li>Comunicazioni relative al servizio e agli aggiornamenti della piattaforma</li>
              <li>Analisi aggregate e anonimizzate per finalita statistiche</li>
              <li>Adempimenti di legge e obblighi contrattuali</li>
            </ul>

            <p>
              L'utente puo in qualsiasi momento richiedere l'accesso, la rettifica o la cancellazione
              dei propri dati personali contattando info@foolshare.com.
            </p>

            <p className="font-semibold text-foreground">Proprieta intellettuale</p>

            <p>
              I documenti caricati sulla piattaforma rimangono di esclusiva proprieta dei rispettivi titolari.
              FoolShare non acquisisce alcun diritto sui contenuti degli utenti e non e responsabile per
              eventuali violazioni di diritti di proprieta intellettuale da parte degli stessi.
            </p>

            <p className="text-xs text-muted-foreground mt-4">
              Ultimo aggiornamento: Febbraio 2026
            </p>
          </div>
        </ScrollArea>

        <DialogFooter className="flex-col gap-4 sm:flex-col">
          <div className="flex items-start gap-3">
            <Checkbox
              id="accept-disclaimer"
              checked={accepted}
              onCheckedChange={(c) => setAccepted(c === true)}
              data-testid="checkbox-accept-disclaimer"
            />
            <Label htmlFor="accept-disclaimer" className="text-sm leading-relaxed cursor-pointer">
              Ho letto e accetto i termini di utilizzo, il disclaimer e l'informativa sul trattamento dei dati personali di FoolShare.
            </Label>
          </div>
          <Button
            className="w-full"
            disabled={!accepted || acceptMutation.isPending}
            onClick={() => acceptMutation.mutate()}
            data-testid="button-accept-disclaimer"
          >
            {acceptMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Accetto e continuo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
