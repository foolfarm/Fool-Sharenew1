import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FileText, Share2, Shield, Eye, Zap, Globe } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-serif text-xl font-bold">FoolShare</span>
            </div>
            <div className="hidden md:flex items-center gap-6">
              <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">
                Funzionalità
              </a>
              <a href="#how-it-works" className="text-muted-foreground hover:text-foreground transition-colors">
                Come Funziona
              </a>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <a href="/api/login">
                <Button variant="ghost" data-testid="button-login">
                  Accedi
                </Button>
              </a>
              <a href="/api/login">
                <Button data-testid="button-get-started">
                  Inizia Gratis
                </Button>
              </a>
            </div>
          </div>
        </div>
      </nav>

      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                <Zap className="w-4 h-4" />
                Gratuito per sempre
              </div>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight">
                Condividi i tuoi documenti{" "}
                <span className="text-primary">in modo professionale</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-xl">
                Carica, visualizza e condividi documenti PDF con link unici. 
                Traccia le visualizzazioni e mantieni il controllo sui tuoi file.
              </p>
              <div className="flex flex-wrap gap-4">
                <a href="/api/login">
                  <Button size="lg" className="gap-2" data-testid="button-hero-cta">
                    <FileText className="w-5 h-5" />
                    Carica il tuo primo documento
                  </Button>
                </a>
                <a href="#features">
                  <Button size="lg" variant="outline" data-testid="button-learn-more">
                    Scopri di più
                  </Button>
                </a>
              </div>
              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-primary" />
                  Sicuro e privato
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-primary" />
                  Nessuna carta richiesta
                </div>
              </div>
            </div>
            <div className="relative">
              <div className="relative bg-gradient-to-br from-primary/20 via-primary/10 to-transparent rounded-2xl p-8 lg:p-12">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent rounded-2xl" />
                <div className="relative bg-card rounded-xl shadow-2xl overflow-hidden border">
                  <div className="bg-muted/50 px-4 py-3 flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-destructive/60" />
                    <div className="w-3 h-3 rounded-full bg-chart-4/60" />
                    <div className="w-3 h-3 rounded-full bg-chart-3/60" />
                    <span className="ml-4 text-xs text-muted-foreground">documento-esempio.pdf</span>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-full" />
                    <div className="h-4 bg-muted rounded w-5/6" />
                    <div className="h-4 bg-muted rounded w-2/3" />
                    <div className="h-20 bg-muted/50 rounded mt-6" />
                    <div className="h-4 bg-muted rounded w-4/5" />
                    <div className="h-4 bg-muted rounded w-full" />
                  </div>
                </div>
                <div className="absolute -bottom-4 -right-4 bg-card rounded-lg shadow-lg border p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                    <Eye className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-medium">1.234 visualizzazioni</div>
                    <div className="text-xs text-muted-foreground">Ultimo mese</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-4">
              Tutto ciò di cui hai bisogno
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              FoolShare offre gli strumenti essenziali per condividere documenti in modo professionale
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="hover-elevate">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Caricamento Facile</h3>
                <p className="text-muted-foreground">
                  Trascina e rilascia i tuoi PDF. Upload veloce con anteprima immediata.
                </p>
              </CardContent>
            </Card>
            <Card className="hover-elevate">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-chart-2/10 flex items-center justify-center mb-4">
                  <Share2 className="w-6 h-6 text-chart-2" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Link Condivisibili</h3>
                <p className="text-muted-foreground">
                  Ogni documento ottiene un link unico. Condividi con chiunque, ovunque.
                </p>
              </CardContent>
            </Card>
            <Card className="hover-elevate">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-chart-3/10 flex items-center justify-center mb-4">
                  <Eye className="w-6 h-6 text-chart-3" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Visualizzatore Integrato</h3>
                <p className="text-muted-foreground">
                  I destinatari visualizzano i documenti direttamente nel browser. Nessun download necessario.
                </p>
              </CardContent>
            </Card>
            <Card className="hover-elevate">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-chart-4/10 flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-chart-4" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Sicurezza</h3>
                <p className="text-muted-foreground">
                  I tuoi documenti sono al sicuro nel cloud con crittografia avanzata.
                </p>
              </CardContent>
            </Card>
            <Card className="hover-elevate">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-chart-5/10 flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-chart-5" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Statistiche</h3>
                <p className="text-muted-foreground">
                  Monitora visualizzazioni e download per ogni documento condiviso.
                </p>
              </CardContent>
            </Card>
            <Card className="hover-elevate">
              <CardContent className="p-6">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Globe className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Accessibile Ovunque</h3>
                <p className="text-muted-foreground">
                  Funziona su desktop, tablet e mobile. I tuoi documenti sempre a portata di mano.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-4">
              Come Funziona
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Tre semplici passaggi per condividere i tuoi documenti
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-6 text-2xl font-bold">
                1
              </div>
              <h3 className="font-semibold text-lg mb-2">Carica</h3>
              <p className="text-muted-foreground">
                Trascina il tuo PDF nell'area di upload o selezionalo dal tuo dispositivo
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-6 text-2xl font-bold">
                2
              </div>
              <h3 className="font-semibold text-lg mb-2">Ottieni il Link</h3>
              <p className="text-muted-foreground">
                Ricevi automaticamente un link univoco per il tuo documento
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary text-primary-foreground flex items-center justify-center mx-auto mb-6 text-2xl font-bold">
                3
              </div>
              <h3 className="font-semibold text-lg mb-2">Condividi</h3>
              <p className="text-muted-foreground">
                Invia il link a chiunque. Loro potranno visualizzare il documento istantaneamente
              </p>
            </div>
          </div>
          <div className="text-center mt-12">
            <a href="/api/login">
              <Button size="lg" data-testid="button-cta-bottom">
                Inizia Ora - È Gratis
              </Button>
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <FileText className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-serif font-bold">FoolShare</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} FoolShare. Tutti i diritti riservati.
          </p>
        </div>
      </footer>
    </div>
  );
}
