import { useQuery, useMutation } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Check, Zap, Building2, Info } from "lucide-react";
import { Link, Redirect } from "wouter";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

const storagePlans = [
  {
    id: "plus",
    name: "Storage Plus",
    storage: "250 MB",
    price: "€99",
    period: "/mese",
    description: "Per team con molti documenti",
    icon: Zap,
    features: ["250 MB di storage", "Supporto prioritario", "Upload documenti illimitati"],
    plan: "storage_plus",
  },
  {
    id: "business",
    name: "Storage Business",
    storage: "1 GB",
    price: "€199",
    period: "/mese",
    description: "Per aziende con grandi volumi",
    icon: Building2,
    features: ["1 GB di storage", "Supporto dedicato", "Onboarding personalizzato", "Upload documenti illimitati"],
    plan: "storage_business",
    recommended: true,
  },
];

export default function AddOnsPage() {
  usePageMeta("Upgrade Storage | FoolShare", "Aumenta il tuo spazio di archiviazione per i documenti.");
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: storageInfo } = useQuery<{
    usedBytes: number;
    limitBytes: number;
    tier: string;
    tierName: string;
    documentCount: number;
    isPro: boolean;
  }>({
    queryKey: ["/api/user/storage"],
  });

  const upgradeMutation = useMutation({
    mutationFn: async (plan: string) => {
      const res = await apiRequest("POST", "/api/stripe/create-checkout", { plan });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile avviare il checkout.", variant: "destructive" });
    },
  });

  const isTrialActive = user?.subscriptionStatus === "trial" && user?.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) > new Date();
  const isPro = user?.subscriptionStatus === "premium" || user?.subscriptionStatus === "project_room" || !!isTrialActive;

  const currentTier = storageInfo?.tier || (isPro ? "default" : "free");
  const usagePercent = storageInfo ? Math.min(100, (storageInfo.usedBytes / storageInfo.limitBytes) * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="mb-4" data-testid="button-back-dashboard">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Dashboard
            </Button>
          </Link>
          <h1 className="text-2xl font-bold" data-testid="text-addons-title">Upgrade Storage</h1>
          <p className="text-muted-foreground text-sm mt-1">Espandi il tuo spazio di archiviazione per caricare più documenti.</p>
        </div>

        {storageInfo && (
          <div className="rounded-lg border p-4 mb-8 bg-muted/30" data-testid="card-current-storage">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">
                {formatBytes(storageInfo.usedBytes)} / {formatBytes(storageInfo.limitBytes)}
              </span>
              <span className="text-xs text-muted-foreground">
                {storageInfo.documentCount} documenti · Piano {storageInfo.tierName}
              </span>
            </div>
            <div className="w-full bg-background rounded-full h-2.5 overflow-hidden border">
              <div
                className={`h-full rounded-full transition-all ${
                  usagePercent > 90 ? "bg-destructive" :
                  usagePercent > 70 ? "bg-yellow-500" : "bg-foreground/70"
                }`}
                style={{ width: `${Math.max(2, usagePercent)}%` }}
              />
            </div>
          </div>
        )}

        {!isPro && (
          <Card className="mb-6 border-primary/30 bg-primary/5" data-testid="card-premium-upgrade">
            <CardContent className="p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-sm">Piano Premium — €49/mese</h3>
                <p className="text-xs text-muted-foreground mt-0.5">100 MB di storage, documenti illimitati e tutte le funzionalità avanzate.</p>
              </div>
              <Button
                size="sm"
                onClick={() => upgradeMutation.mutate("premium")}
                disabled={upgradeMutation.isPending}
                data-testid="button-upgrade-premium"
              >
                {upgradeMutation.isPending ? "Caricamento..." : "Passa a Premium"}
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="grid sm:grid-cols-2 gap-6">
          {storagePlans.map((tier) => {
            const isCurrent = currentTier === tier.id;
            const tierIndex = storagePlans.findIndex(t => t.id === tier.id);
            const currentIndex = storagePlans.findIndex(t => t.id === currentTier);
            const isUpgrade = currentIndex < tierIndex;
            const canBuy = !isCurrent && (currentTier === "free" || currentTier === "default" || isUpgrade);

            return (
              <Card
                key={tier.id}
                className={`relative rounded-xl ${tier.recommended && !isCurrent ? "ring-2 ring-foreground" : ""} ${isCurrent ? "border-foreground/30" : ""}`}
                data-testid={`card-tier-${tier.id}`}
              >
                {tier.recommended && !isCurrent && (
                  <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                    <span className="bg-foreground text-background text-[10px] font-semibold px-3 py-1 rounded-full">
                      Consigliato
                    </span>
                  </div>
                )}
                {isCurrent && (
                  <Badge className="absolute -top-2.5 left-4 text-xs">
                    Piano attuale
                  </Badge>
                )}
                <CardContent className="p-6 pt-7">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-9 h-9 rounded-lg bg-foreground/5 flex items-center justify-center">
                      <tier.icon className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm">{tier.name}</h3>
                      <p className="text-[11px] text-muted-foreground">{tier.description}</p>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-0.5 mb-1">
                    <span className="text-3xl font-bold tracking-tight">{tier.price}</span>
                    <span className="text-muted-foreground text-sm">{tier.period}</span>
                  </div>

                  <div className="flex items-center gap-1.5 mb-5">
                    <span className="text-lg font-semibold">{tier.storage}</span>
                    <span className="text-xs text-muted-foreground">di spazio</span>
                  </div>

                  <ul className="space-y-2.5 mb-6">
                    {tier.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <Check className="w-3.5 h-3.5 text-green-600 shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {canBuy && !isPro && (
                    <Button
                      className="w-full h-10 text-sm font-medium"
                      onClick={() => upgradeMutation.mutate("premium")}
                      disabled={upgradeMutation.isPending}
                      data-testid={`button-upgrade-premium-first`}
                    >
                      {upgradeMutation.isPending ? "Caricamento..." : "Prima passa a Premium"}
                    </Button>
                  )}
                  {canBuy && isPro && (
                    <Button
                      className="w-full h-10 text-sm font-medium"
                      onClick={() => upgradeMutation.mutate(tier.plan)}
                      disabled={upgradeMutation.isPending}
                      data-testid={`button-upgrade-${tier.id}`}
                    >
                      {upgradeMutation.isPending ? "Caricamento..." : "Acquista"}
                    </Button>
                  )}
                  {isCurrent && (
                    <Button className="w-full h-10 text-sm" variant="outline" disabled>
                      Piano attuale
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-6 flex items-start gap-2 p-3 rounded-lg bg-muted/40 border">
          <Info className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            L'upgrade dello storage ha effetto dal prossimo ciclo di fatturazione. Il tuo piano attuale resta attivo fino alla scadenza del periodo corrente.
          </p>
        </div>
      </div>
    </div>
  );
}
