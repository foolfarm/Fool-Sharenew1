import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Cookie, X } from "lucide-react";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("cookie_consent");
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const accept = () => {
    localStorage.setItem("cookie_consent", "accepted");
    setVisible(false);
  };

  const decline = () => {
    localStorage.setItem("cookie_consent", "declined");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] p-4" data-testid="cookie-consent-banner">
      <div className="max-w-2xl mx-auto bg-card border rounded-xl shadow-lg p-5">
        <div className="flex items-start gap-3">
          <Cookie className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold mb-1">Utilizzo dei Cookie</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Questo sito utilizza cookie tecnici necessari per il funzionamento e cookie analitici per migliorare la tua esperienza.
              Puoi accettare tutti i cookie o solo quelli necessari. Per maggiori informazioni consulta la nostra{" "}
              <Link href="/privacy" className="underline hover:text-foreground">
                Informativa sulla Privacy
              </Link>.
            </p>
            <div className="flex items-center gap-2 mt-3">
              <Button size="sm" onClick={accept} data-testid="button-cookie-accept">
                Accetta tutti
              </Button>
              <Button size="sm" variant="outline" onClick={decline} data-testid="button-cookie-decline">
                Solo necessari
              </Button>
            </div>
          </div>
          <button
            onClick={decline}
            className="text-muted-foreground hover:text-foreground shrink-0"
            data-testid="button-cookie-close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
