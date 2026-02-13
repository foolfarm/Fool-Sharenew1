import { useState } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, ArrowLeft, Loader2, Crown, Sparkles } from "lucide-react";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useLocation, useSearch } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const premiumFeatures = [
  "Tutto del piano Free",
  "Documenti illimitati",
  "Cartelle condivisibili",
  "Firme NDA illimitate",
  "Analytics avanzate",
  "Setting Avanzati",
  "Rimozione branding",
];

const projectRoomFeatures = [
  "Tutto del piano Premium",
  "Project Room illimitate",
  "Fundraising OS per startup",
  "Soft commitment tracking",
  "Investor analytics",
  "Pagina pubblica per investitori",
];

export default function PricingPage() {
  usePageMeta("Prezzi | FoolShare", "Scegli il piano adatto a te.");
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { toast } = useToast();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const params = new URLSearchParams(searchString);
  const highlightPlan = params.get("plan");

  const isTrialActive = user?.subscriptionStatus === "trial" && user?.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) > new Date();
  const currentPlan = user?.subscriptionStatus || "free";
  const isPremium = currentPlan === "premium";
  const isProjectRoom = currentPlan === "project_room";

  const handleCheckout = async (plan: "premium" | "project_room") => {
    setLoadingPlan(plan);
    try {
      const res = await apiRequest("POST", "/api/stripe/create-checkout", { plan });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast({
          title: "Errore",
          description: "Impossibile avviare il pagamento. Riprova.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile avviare il pagamento. Riprova.",
        variant: "destructive",
      });
    } finally {
      setLoadingPlan(null);
    }
  };

  const renderButton = (plan: "premium" | "project_room") => {
    const isCurrent = (plan === "premium" && isPremium) || (plan === "project_room" && isProjectRoom);

    if (isCurrent || (isProjectRoom && plan === "premium")) {
      return (
        <Button className="w-full" disabled data-testid={`button-plan-${plan}`}>
          Piano Attuale
        </Button>
      );
    }

    if (isPremium && plan === "project_room") {
      return (
        <Button
          className="w-full"
          onClick={() => handleCheckout(plan)}
          disabled={loadingPlan === plan}
          data-testid={`button-plan-${plan}`}
        >
          {loadingPlan === plan && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          Passa a Project Room
        </Button>
      );
    }

    return (
      <Button
        className="w-full"
        onClick={() => handleCheckout(plan)}
        disabled={loadingPlan === plan}
        data-testid={`button-plan-${plan}`}
      >
        {loadingPlan === plan && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
        Gestisci Piano
      </Button>
    );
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

      <main className="max-w-4xl mx-auto px-6 py-16">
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
            Provalo Subito — 3 GG Gratis
          </p>
        </div>

        <div className={`grid gap-6 ${highlightPlan === "project_room" ? "max-w-md mx-auto" : "md:grid-cols-2 max-w-3xl mx-auto"}`}>
          {highlightPlan !== "project_room" && (
            <Card className="relative" data-testid="card-plan-premium">
              <CardHeader>
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="w-5 h-5" />
                  <CardTitle>Premium</CardTitle>
                </div>
                <p className="text-sm text-muted-foreground">Per professionisti</p>
                <div className="mt-2">
                  <span className="text-3xl font-bold">€99</span>
                  <span className="text-muted-foreground">/mese</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">Data Room completa</p>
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
                {renderButton("premium")}
              </CardContent>
            </Card>
          )}

          <Card className="relative border-2 border-foreground" data-testid="card-plan-project-room">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <Badge data-testid="badge-recommended">Consigliato</Badge>
            </div>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5" />
                <CardTitle>Project Room</CardTitle>
              </div>
              <p className="text-sm text-muted-foreground">Per startup e fundraising</p>
              <div className="mt-2">
                <span className="text-3xl font-bold">€199</span>
                <span className="text-muted-foreground">/mese</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">Data Room + Fundraising OS</p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 mb-6">
                {projectRoomFeatures.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm">
                    <Check className="w-4 h-4 text-primary shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              {renderButton("project_room")}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
