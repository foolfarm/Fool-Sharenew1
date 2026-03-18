import { useQuery, useMutation } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, HardDrive, Check, Zap, Building2 } from "lucide-react";
import { Link } from "wouter";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

const tiers = [
  {
    id: "default",
    name: "Base",
    storage: "20 MB",
    price: "Incluso",
    description: "Incluso nel piano Premium",
    icon: HardDrive,
    features: ["20 MB di storage", "Incluso con Premium"],
    plan: null,
  },
  {
    id: "plus",
    name: "Storage Plus",
    storage: "200 MB",
    price: "€99/mese",
    description: "Per team con molti documenti",
    icon: Zap,
    features: ["200 MB di storage", "Supporto prioritario"],
    plan: "storage_plus",
  },
  {
    id: "business",
    name: "Storage Business",
    storage: "1 GB",
    price: "€499/mese",
    description: "Per aziende con grandi volumi",
    icon: Building2,
    features: ["1 GB di storage", "Supporto dedicato", "Onboarding personalizzato"],
    plan: "storage_business",
  },
];

export default function AddOnsPage() {
  usePageMeta("Add-On Storage | FoolShare", "Aumenta il tuo spazio di archiviazione con gli add-on storage.");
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

  const currentTier = storageInfo?.tier || "default";
  const usagePercent = storageInfo ? Math.min(100, (storageInfo.usedBytes / storageInfo.limitBytes) * 100) : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm" className="mb-4" data-testid="button-back-dashboard">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Dashboard
            </Button>
          </Link>
          <h1 className="text-2xl font-bold" data-testid="text-addons-title">Add-On Storage</h1>
          <p className="text-muted-foreground mt-1">Aumenta il tuo spazio di archiviazione per i documenti.</p>
        </div>

        {storageInfo && (
          <Card className="mb-8" data-testid="card-current-storage">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Il tuo storage attuale</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">
                  {formatBytes(storageInfo.usedBytes)} utilizzati su {storageInfo.tierName}
                </span>
                <span className="text-sm text-muted-foreground">
                  {storageInfo.documentCount} documenti
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    usagePercent > 90 ? "bg-destructive" :
                    usagePercent > 70 ? "bg-yellow-500" : "bg-primary"
                  }`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {formatBytes(storageInfo.limitBytes - storageInfo.usedBytes)} disponibili
              </p>
            </CardContent>
          </Card>
        )}

        {!storageInfo?.isPro && (
          <Card className="mb-8 border-primary/20 bg-primary/5">
            <CardContent className="pt-6">
              <p className="text-sm text-center">
                Gli add-on storage sono disponibili solo per utenti Premium.{" "}
                <Link href="/pricing">
                  <span className="text-primary font-medium hover:underline cursor-pointer">Passa a Premium</span>
                </Link>
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-3">
          {tiers.map((tier) => {
            const isCurrent = currentTier === tier.id;
            const isUpgrade = tiers.findIndex(t => t.id === currentTier) < tiers.findIndex(t => t.id === tier.id);
            
            return (
              <Card 
                key={tier.id} 
                className={`relative ${isCurrent ? "border-primary ring-1 ring-primary/20" : ""}`}
                data-testid={`card-tier-${tier.id}`}
              >
                {isCurrent && (
                  <Badge className="absolute -top-2.5 left-4 bg-primary text-primary-foreground text-xs">
                    Piano attuale
                  </Badge>
                )}
                <CardHeader>
                  <div className="flex items-center gap-2 mb-2">
                    <tier.icon className="w-5 h-5 text-primary" />
                    <CardTitle className="text-lg">{tier.name}</CardTitle>
                  </div>
                  <div className="text-2xl font-bold">{tier.storage}</div>
                  <CardDescription>{tier.description}</CardDescription>
                  <div className="text-lg font-semibold text-primary mt-1">{tier.price}</div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2 mb-6">
                    {tier.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <Check className="w-4 h-4 text-green-500 shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  {tier.plan && isUpgrade && storageInfo?.isPro && (
                    <Button
                      className="w-full"
                      onClick={() => upgradeMutation.mutate(tier.plan!)}
                      disabled={upgradeMutation.isPending}
                      data-testid={`button-upgrade-${tier.id}`}
                    >
                      {upgradeMutation.isPending ? "Caricamento..." : "Acquista"}
                    </Button>
                  )}
                  {isCurrent && (
                    <Button className="w-full" variant="outline" disabled>
                      Piano attuale
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
