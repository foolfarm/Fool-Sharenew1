import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FileText, ArrowRight, Upload, Link2, Eye, Check, X, Share2, Shield, BarChart3 } from "lucide-react";

export default function LandingPage() {
  const freeFeatures = [
    { text: "Upload PDF illimitati", included: true },
    { text: "Link condivisibili", included: true },
    { text: "Visualizzatore integrato", included: true },
    { text: "Statistiche visualizzazioni", included: true },
    { text: "Download conteggio", included: true },
    { text: "Richiesta firma NDA", included: false },
    { text: "Analytics avanzate", included: false },
    { text: "Dominio personalizzato", included: false },
    { text: "Rimozione branding", included: false },
  ];

  const premiumFeatures = [
    { text: "Upload PDF illimitati", included: true },
    { text: "Link condivisibili", included: true },
    { text: "Visualizzatore integrato", included: true },
    { text: "Statistiche visualizzazioni", included: true },
    { text: "Download conteggio", included: true },
    { text: "Richiesta firma NDA", included: true },
    { text: "Analytics avanzate", included: true },
    { text: "Dominio personalizzato", included: true },
    { text: "Rimozione branding", included: true },
  ];

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              <span className="font-medium">FoolShare</span>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <a href="/api/login">
                <Button variant="ghost" size="sm" data-testid="button-login">
                  Accedi
                </Button>
              </a>
              <a href="/api/login">
                <Button size="sm" data-testid="button-get-started">
                  Inizia
                </Button>
              </a>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-14">
        <section className="py-24 px-6">
          <div className="max-w-2xl mx-auto text-center">
            <h1 className="text-4xl sm:text-5xl font-medium tracking-tight mb-6">
              Condividi documenti.
              <br />
              <span className="text-muted-foreground">Semplicemente.</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-10 max-w-lg mx-auto">
              Carica PDF, ottieni un link, condividi con chiunque. 
              Nessuna registrazione richiesta per visualizzare.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a href="/api/login">
                <Button size="lg" className="gap-2 min-w-[200px]" data-testid="button-hero-cta">
                  Carica un documento
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </a>
            </div>
            <p className="text-xs text-muted-foreground mt-6">
              Gratuito. Nessuna carta di credito.
            </p>
          </div>
        </section>

        <section className="py-20 px-6 border-t">
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-4 gap-8">
              <div className="text-center">
                <div className="w-10 h-10 rounded-full border flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-4 h-4" />
                </div>
                <h3 className="font-medium mb-2">Carica</h3>
                <p className="text-sm text-muted-foreground">
                  Trascina il tuo PDF o selezionalo
                </p>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full border flex items-center justify-center mx-auto mb-4">
                  <Share2 className="w-4 h-4" />
                </div>
                <h3 className="font-medium mb-2">Condividi</h3>
                <p className="text-sm text-muted-foreground">
                  Ottieni un link unico da condividere
                </p>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full border flex items-center justify-center mx-auto mb-4">
                  <Shield className="w-4 h-4" />
                </div>
                <h3 className="font-medium mb-2">Firma NDA</h3>
                <p className="text-sm text-muted-foreground">
                  Richiedi accettazione termini
                </p>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full border flex items-center justify-center mx-auto mb-4">
                  <Eye className="w-4 h-4" />
                </div>
                <h3 className="font-medium mb-2">Visualizza</h3>
                <p className="text-sm text-muted-foreground">
                  Chiunque può vedere il documento
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-6 border-t bg-muted/30">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-2xl font-medium mb-3">Piani e Prezzi</h2>
              <p className="text-muted-foreground">
                Scegli il piano adatto alle tue esigenze
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
              <div className="border rounded-lg p-6 bg-background">
                <div className="mb-6">
                  <h3 className="font-medium text-lg">Free</h3>
                  <div className="mt-2">
                    <span className="text-3xl font-medium">€0</span>
                    <span className="text-muted-foreground">/mese</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Per uso personale e piccoli progetti
                  </p>
                </div>
                <ul className="space-y-3 mb-6">
                  {freeFeatures.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      {feature.included ? (
                        <Check className="w-4 h-4 text-foreground" />
                      ) : (
                        <X className="w-4 h-4 text-muted-foreground/50" />
                      )}
                      <span className={feature.included ? "" : "text-muted-foreground/50"}>
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>
                <a href="/api/login">
                  <Button variant="outline" className="w-full" data-testid="button-plan-free">
                    Inizia gratis
                  </Button>
                </a>
              </div>

              <div className="border rounded-lg p-6 bg-background relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-foreground text-background text-xs px-3 py-1 rounded-full">
                    Consigliato
                  </span>
                </div>
                <div className="mb-6">
                  <h3 className="font-medium text-lg">Premium</h3>
                  <div className="mt-2">
                    <span className="text-3xl font-medium">€9</span>
                    <span className="text-muted-foreground">/mese</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Per professionisti e team
                  </p>
                </div>
                <ul className="space-y-3 mb-6">
                  {premiumFeatures.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <Check className="w-4 h-4" />
                      <span>{feature.text}</span>
                    </li>
                  ))}
                </ul>
                <a href="/api/login">
                  <Button className="w-full" data-testid="button-plan-premium">
                    Prova Premium
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-6 border-t">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-2xl font-medium mb-4">
              Inizia a condividere
            </h2>
            <p className="text-muted-foreground mb-8">
              Crea il tuo primo link in meno di 30 secondi
            </p>
            <a href="/api/login">
              <Button data-testid="button-cta-bottom">
                Prova ora
              </Button>
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t py-6 px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="w-4 h-4" />
            <span>FoolShare</span>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </div>
  );
}
