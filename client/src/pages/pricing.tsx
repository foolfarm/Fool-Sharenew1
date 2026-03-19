import { useState } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, ArrowLeft, Loader2, Crown } from "lucide-react";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useLocation, Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const freeFeatures = [
  "10 MB di storage incluso",
  "Tutte le funzionalità incluse",
  "Link condivisibili",
  "Visualizzatore integrato",
  "Analytics base",
];

const premiumFeatures = [
  "100 MB di storage incluso",
  "Documenti illimitati",
  "Cartelle e Data Room",
  "Firme NDA illimitate",
  "Analytics avanzate",
  "Project Room e Fundraising OS",
  "Soft commitment tracking",
  "Rimozione branding",
  "Add-on storage disponibili",
];

export default function PricingPage() {
  usePageMeta("Prezzi | FoolShare", "Scegli il piano adatto a te.");
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const isTrialActive = user?.subscriptionStatus === "trial" && user?.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) > new Date();
  const currentPlan = user?.subscriptionStatus || "free";
  const isPremium = currentPlan === "premium" || currentPlan === "project_room";

  const handleCheckout = async () => {
    setLoadingPlan("premium");
    try {
      const res = await apiRequest("POST", "/api/stripe/create-checkout", { plan: "premium" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast({ title: "Errore", description: "Impossibile avviare il pagamento. Riprova.", variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Errore", description: "Impossibile avviare il pagamento. Riprova.", variant: "destructive" });
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => navigate("/dashboard")}
                data-testid="button-back-dashboard"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-16">
        <div className="text-center mb-12">
          <Badge variant="secondary" className="mb-4" data-testid="badge-pricing">
            Prezzi
          </Badge>
          <h1 className="text-3xl font-bold mb-3" data-testid="text-pricing-title">
            Prezzi semplici e trasparenti
          </h1>
          <p className="text-muted-foreground mb-4" data-testid="text-pricing-subtitle">
            Inizia gratis, scegli il piano adatto a te.
          </p>
          <p className="font-semibold" data-testid="text-trial-info">
            Provalo Subito — 7 GG Gratis
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 max-w-3xl mx-auto">
          <Card className="relative" data-testid="card-plan-free">
            <CardHeader>
              <CardTitle>Free</CardTitle>
              <p className="text-sm text-muted-foreground">Perfetto per iniziare</p>
              <div className="mt-2">
                <span className="text-3xl font-bold">€0</span>
                <span className="text-muted-foreground">/mese</span>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 mb-6">
                {freeFeatures.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-muted-foreground shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              <Button variant="outline" className="w-full" onClick={() => navigate("/dashboard")} data-testid="button-plan-free">
                {user ? "Vai alla Dashboard" : "Registrati"}
              </Button>
            </CardContent>
          </Card>

          <Card className="relative border-2 border-foreground" data-testid="card-plan-premium">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <Badge data-testid="badge-recommended">Consigliato</Badge>
            </div>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Crown className="w-5 h-5" />
                <CardTitle>Premium</CardTitle>
              </div>
              <p className="text-sm text-muted-foreground">Tutto incluso per professionisti e startup</p>
              <div className="mt-2">
                <span className="text-3xl font-bold">€49</span>
                <span className="text-muted-foreground">/mese</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">Data Room + Fundraising OS</p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 mb-6">
                {premiumFeatures.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-primary shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              {isPremium ? (
                <Button className="w-full" disabled data-testid="button-plan-premium">
                  Piano Attuale
                </Button>
              ) : (
                <Button
                  className="w-full"
                  onClick={handleCheckout}
                  disabled={loadingPlan === "premium"}
                  data-testid="button-plan-premium"
                >
                  {loadingPlan === "premium" && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Passa a Premium
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">
            Hai bisogno di più storage? <Link href="/add-ons"><span className="text-primary font-medium hover:underline cursor-pointer">Scopri gli add-on storage</span></Link> — Storage Plus 250 MB (€99/mese) e Storage Business 1 GB (€199/mese).
          </p>
        </div>
      </main>
    </div>
  );
}
