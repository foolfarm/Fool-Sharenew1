import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import {
  Search,
  ArrowRight,
  Store,
  TrendingUp,
  DollarSign,
  BarChart3,
  Users,
  Calendar,
  FolderOpen,
  Building2,
  Tag,
  HandCoins,
  Mail,
  Percent,
} from "lucide-react";

interface MaProject {
  id: string;
  anonymousDescription: string | null;
  sector: string | null;
  stage: string | null;
  shareId: string;
  askingPrice: number | null;
  saleType: string | null;
  equityPercentage: string | null;
  monthlyRevenue: number | null;
  monthlyProfit: number | null;
  revenueMultiple: string | null;
  employeeCount: string | null;
  foundedYear: string | null;
  currency: string;
  createdAt: string;
  status: string;
}

const SALE_TYPE_LABELS: Record<string, string> = {
  asset_sale: "Vendita Asset",
  equity_sale: "Vendita Equity",
  technology_license: "Licenza Tecnologia",
  acquihire: "Acqui-hire",
};

const SALE_TYPE_COLORS: Record<string, string> = {
  asset_sale: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  equity_sale: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  technology_license: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  acquihire: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
};

function formatCurrency(cents: number, currency = "EUR"): string {
  const value = cents / 100;
  const symbol = currency === "EUR" ? "\u20AC" : currency === "USD" ? "$" : currency;
  if (value >= 1_000_000) {
    return `${symbol}${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (value >= 1_000) {
    return `${symbol}${(value / 1_000).toFixed(0)}K`;
  }
  return `${symbol}${value.toFixed(0)}`;
}

function useScrollReveal(threshold = 0.15, delay = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(node);
        }
      },
      { threshold }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  const style: React.CSSProperties = {
    opacity: isVisible ? 1 : 0,
    transform: isVisible ? "translateY(0)" : "translateY(30px)",
    transition: `opacity 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
  };

  return { ref, style, isVisible };
}

function getSaleTypeBadgeClass(saleType: string | null): string {
  if (!saleType) return "";
  return SALE_TYPE_COLORS[saleType] || "bg-muted text-muted-foreground";
}

function getSaleTypeLabel(saleType: string | null): string {
  if (!saleType) return "";
  return SALE_TYPE_LABELS[saleType] || saleType;
}

function MaProjectCard({ project, index }: { project: MaProject; index: number }) {
  const { ref, style } = useScrollReveal(0.1, index % 3 * 100);
  const { toast } = useToast();

  const handleRequestInfo = () => {
    toast({
      title: "Richiesta inviata",
      description: "Ti contatteremo presto con maggiori informazioni su questa opportunit\u00E0.",
    });
  };

  return (
    <div ref={ref} style={style}>
      <Card
        className="transition-shadow duration-300 h-full"
        data-testid={`card-ma-project-${project.id}`}
      >
        <CardContent className="p-5 flex flex-col gap-3 h-full">
          <div className="flex items-center gap-2 flex-wrap">
            {project.saleType && (
              <Badge
                variant="outline"
                className={`text-[11px] ${getSaleTypeBadgeClass(project.saleType)}`}
                data-testid={`badge-sale-type-${project.id}`}
              >
                {getSaleTypeLabel(project.saleType)}
              </Badge>
            )}
            {project.sector && (
              <Badge
                variant="secondary"
                className="text-[11px]"
                data-testid={`badge-sector-${project.id}`}
              >
                {project.sector}
              </Badge>
            )}
          </div>

          <div className="flex-1">
            {project.anonymousDescription && (
              <p className="text-sm leading-relaxed" data-testid={`text-description-${project.id}`}>
                {project.anonymousDescription}
              </p>
            )}
          </div>

          {project.askingPrice && project.askingPrice > 0 && (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-primary shrink-0" />
                <span className="text-lg font-bold" data-testid={`text-asking-price-${project.id}`}>
                  {formatCurrency(project.askingPrice, project.currency)}
                </span>
              </div>
            </div>
          )}

          {project.equityPercentage && (
            <div className="flex items-center gap-1.5 text-sm">
              <Percent className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span data-testid={`text-equity-${project.id}`}>
                Quota: {project.equityPercentage}
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            {project.monthlyRevenue !== null && project.monthlyRevenue > 0 && (
              <span className="flex items-center gap-1" data-testid={`text-revenue-${project.id}`}>
                <TrendingUp className="w-3 h-3 shrink-0" />
                Rev: {formatCurrency(project.monthlyRevenue, project.currency)}/m
              </span>
            )}
            {project.revenueMultiple && (
              <span className="flex items-center gap-1" data-testid={`text-multiple-${project.id}`}>
                <Tag className="w-3 h-3 shrink-0" />
                {project.revenueMultiple}x multiplo
              </span>
            )}
            {project.employeeCount && (
              <span className="flex items-center gap-1" data-testid={`text-employees-${project.id}`}>
                <Users className="w-3 h-3 shrink-0" />
                {project.employeeCount} dipendenti
              </span>
            )}
            {project.foundedYear && (
              <span className="flex items-center gap-1" data-testid={`text-founded-${project.id}`}>
                <Calendar className="w-3 h-3 shrink-0" />
                Fondata nel {project.foundedYear}
              </span>
            )}
          </div>

          <div className="pt-1">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={handleRequestInfo}
              data-testid={`button-request-info-${project.id}`}
            >
              <Mail className="w-3.5 h-3.5 mr-1.5" />
              Richiedi Informazioni
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card>
      <CardContent className="p-5 space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-6 w-28" />
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-4 w-28" />
      </CardContent>
    </Card>
  );
}

function parseEquityPercentage(ep: string | null): number | null {
  if (!ep) return null;
  const num = parseFloat(ep.replace("%", ""));
  return isNaN(num) ? null : num;
}

export default function MaMarketplacePage() {
  usePageMeta(
    "Opportunit\u00E0 M&A | Marketplace | FoolShare",
    "Scopri opportunit\u00E0 di acquisizione selezionate su FoolShare. Le aziende sono presentate in modo anonimo per tutelare la riservatezza."
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [sectorFilter, setSectorFilter] = useState("all");
  const [saleTypeFilter, setSaleTypeFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recent");

  const { data: projects, isLoading } = useQuery<MaProject[]>({
    queryKey: ["/api/project-rooms/ma/public"],
  });

  const sectors = projects
    ? Array.from(new Set(projects.map((p) => p.sector).filter(Boolean) as string[]))
    : [];

  const filtered = (projects || [])
    .filter((p) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchDesc = p.anonymousDescription?.toLowerCase().includes(q);
        const matchSector = p.sector?.toLowerCase().includes(q);
        if (!matchDesc && !matchSector) return false;
      }
      if (sectorFilter !== "all" && p.sector !== sectorFilter) return false;
      if (saleTypeFilter !== "all" && p.saleType !== saleTypeFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "recent") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === "price_high") {
        return (b.askingPrice || 0) - (a.askingPrice || 0);
      }
      if (sortBy === "price_low") {
        return (a.askingPrice || 0) - (b.askingPrice || 0);
      }
      if (sortBy === "revenue") {
        return (b.monthlyRevenue || 0) - (a.monthlyRevenue || 0);
      }
      return 0;
    });

  const totalListings = projects?.length || 0;
  const totalAskingPrice = projects?.reduce((sum, p) => sum + (p.askingPrice || 0), 0) || 0;
  const projectsWithEquity = projects?.filter((p) => {
    const val = parseEquityPercentage(p.equityPercentage);
    return val !== null && val > 0;
  }) || [];
  const avgEquity = projectsWithEquity.length > 0
    ? (projectsWithEquity.reduce((sum, p) => sum + parseEquityPercentage(p.equityPercentage)!, 0) / projectsWithEquity.length).toFixed(0)
    : null;

  const heroReveal = useScrollReveal(0.1, 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            <div className="flex items-center gap-2 flex-wrap">
              <Link href="/">
                <Button variant="ghost" size="sm" data-testid="link-torna-home">
                  Torna alla home
                </Button>
              </Link>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <section className="relative pt-16 pb-10 px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute w-[500px] h-[500px] rounded-full"
            style={{
              top: "-150px",
              right: "-100px",
              background: "radial-gradient(circle, hsl(var(--primary) / 0.06), transparent 70%)",
            }}
          />
          <div
            className="absolute w-[400px] h-[400px] rounded-full"
            style={{
              bottom: "-100px",
              left: "-100px",
              background: "radial-gradient(circle, hsl(var(--primary) / 0.04), transparent 70%)",
            }}
          />
        </div>

        <div ref={heroReveal.ref} style={heroReveal.style} className="relative max-w-4xl mx-auto text-center">
          <Badge variant="secondary" className="mb-6" data-testid="badge-ma-marketplace">
            <Store className="w-3 h-3 mr-1" />
            M&A Marketplace
          </Badge>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] mb-5"
            style={{ letterSpacing: "-0.03em" }}
            data-testid="text-page-title"
          >
            Opportunit&agrave; M&A
          </h1>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed" data-testid="text-page-subtitle">
            Scopri opportunit&agrave; di acquisizione selezionate.
            Le aziende sono presentate in modo anonimo per tutelare la riservatezza.
          </p>

          {!isLoading && projects && projects.length > 0 && (
            <div className="grid grid-cols-3 gap-6 max-w-lg mx-auto">
              <div data-testid="stat-total-listings">
                <p className="text-2xl sm:text-3xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                  {totalListings}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Annunci attivi</p>
              </div>
              <div data-testid="stat-total-asking-price">
                <p className="text-2xl sm:text-3xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                  {formatCurrency(totalAskingPrice)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Valore totale</p>
              </div>
              <div data-testid="stat-avg-equity">
                <p className="text-2xl sm:text-3xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                  {avgEquity ? `${avgEquity}%` : "-"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Quota Media in Vendita</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-6">
        <div className="flex flex-col sm:flex-row gap-3 flex-wrap" data-testid="filter-bar">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Cerca opportunit&agrave;..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search"
            />
          </div>

          <Select value={sectorFilter} onValueChange={setSectorFilter}>
            <SelectTrigger className="w-full sm:w-[160px]" data-testid="select-sector">
              <SelectValue placeholder="Settore" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti i settori</SelectItem>
              {sectors.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={saleTypeFilter} onValueChange={setSaleTypeFilter}>
            <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-sale-type">
              <SelectValue placeholder="Tipo vendita" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti i tipi</SelectItem>
              <SelectItem value="asset_sale">Vendita Asset</SelectItem>
              <SelectItem value="equity_sale">Vendita Equity</SelectItem>
              <SelectItem value="technology_license">Licenza Tecnologia</SelectItem>
              <SelectItem value="acquihire">Acqui-hire</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full sm:w-[170px]" data-testid="select-sort">
              <SelectValue placeholder="Ordina" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Pi&ugrave; recenti</SelectItem>
              <SelectItem value="price_high">Prezzo pi&ugrave; alto</SelectItem>
              <SelectItem value="price_low">Prezzo pi&ugrave; basso</SelectItem>
              <SelectItem value="revenue">Fatturato pi&ugrave; alto</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-16">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="skeleton-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="ma-projects-grid">
            {filtered.map((project, index) => (
              <MaProjectCard key={project.id} project={project} index={index} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20" data-testid="empty-state">
            <div
              className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center"
              style={{ background: "hsl(var(--primary) / 0.08)" }}
            >
              <FolderOpen className="w-9 h-9 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Nessun annuncio trovato</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              {searchQuery || sectorFilter !== "all" || saleTypeFilter !== "all"
                ? "Prova a modificare i filtri di ricerca per trovare altri annunci."
                : "Al momento non ci sono opportunit\u00E0 disponibili. Torna presto per nuove acquisizioni!"}
            </p>
            {(searchQuery || sectorFilter !== "all" || saleTypeFilter !== "all") && (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setSectorFilter("all");
                  setSaleTypeFilter("all");
                }}
                data-testid="button-reset-filters"
              >
                Resetta filtri
              </Button>
            )}
          </div>
        )}
      </section>

      <section className="border-t bg-muted/30 py-16 px-6">
        <div className="max-w-2xl mx-auto text-center" data-testid="cta-section">
          <div
            className="w-14 h-14 rounded-full mx-auto mb-5 flex items-center justify-center"
            style={{ background: "hsl(var(--primary) / 0.1)" }}
          >
            <HandCoins className="w-6 h-6" style={{ color: "hsl(var(--primary))" }} />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>
            Vuoi vendere la tua startup?
          </h2>
          <p className="text-muted-foreground mb-6 leading-relaxed">
            Pubblica il tuo annuncio in modo anonimo su FoolShare e raggiungi acquirenti qualificati.
            Gestisci la vendita con data room sicura, NDA digitali e trattative riservate.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link href="/auth">
              <Button size="lg" data-testid="button-cta-signup">
                Registrati gratis
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button variant="outline" size="lg" data-testid="button-cta-pricing">
                Vedi i piani
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t py-8 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 flex-wrap text-sm text-muted-foreground">
          <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
          <p>&copy; {new Date().getFullYear()} FoolShare by Fragmentalis Technology</p>
        </div>
      </footer>
    </div>
  );
}
