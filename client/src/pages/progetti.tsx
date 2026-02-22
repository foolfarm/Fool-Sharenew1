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
import {
  Search,
  ArrowRight,
  Rocket,
  TrendingUp,
  Target,
  Briefcase,
  BarChart3,
  FolderOpen,
  Clock,
  Users,
  PlusCircle,
  Settings,
  Share2,
  Handshake,
} from "lucide-react";

interface PublicProject {
  id: string;
  name: string;
  oneLiner: string | null;
  sector: string | null;
  stage: string | null;
  shareId: string;
  targetRaise: number | null;
  totalCommitted: number;
  totalCommitments: number;
  instrument: string | null;
  valuation: number | null;
  valuationType: string | null;
  currency: string;
  createdAt: Date;
  status: string;
  commitmentDeadline: string | null;
}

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

const STAGE_COLORS: Record<string, string> = {
  "Pre-Seed": "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  "Seed": "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  "Series A": "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
};

function getStageBadgeClass(stage: string | null): string {
  if (!stage) return "";
  return STAGE_COLORS[stage] || "bg-muted text-muted-foreground";
}

function useCountdown(deadline: string | null) {
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number; expired: boolean } | null>(null);
  useEffect(() => {
    if (!deadline) return;
    const target = new Date(deadline).getTime();
    const calc = () => {
      const diff = target - Date.now();
      if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
      return {
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
        expired: false,
      };
    };
    setTimeLeft(calc());
    const id = setInterval(() => setTimeLeft(calc()), 1000);
    return () => clearInterval(id);
  }, [deadline]);
  return timeLeft;
}

function ProjectCard({ project, index }: { project: PublicProject; index: number }) {
  const { ref, style } = useScrollReveal(0.1, index % 3 * 100);
  const progress = project.targetRaise && project.targetRaise > 0
    ? Math.min((project.totalCommitted / project.targetRaise) * 100, 100)
    : 0;
  const timeLeft = useCountdown(project.commitmentDeadline);

  return (
    <div ref={ref} style={style}>
      <Link href={`/p/${project.shareId}`}>
        <Card
          className="hover-elevate cursor-pointer transition-shadow duration-300 h-full"
          data-testid={`card-project-${project.id}`}
        >
          <CardContent className="p-5 flex flex-col gap-3 h-full">
            <div className="flex items-center gap-2 flex-wrap">
              {project.stage && (
                <Badge
                  variant="outline"
                  className={`text-[11px] ${getStageBadgeClass(project.stage)}`}
                  data-testid={`badge-stage-${project.id}`}
                >
                  {project.stage}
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
              <h3 className="text-lg font-bold leading-tight mb-1" data-testid={`text-name-${project.id}`}>
                {project.name}
              </h3>
              {project.oneLiner && (
                <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`text-oneliner-${project.id}`}>
                  {project.oneLiner}
                </p>
              )}
            </div>

            {project.targetRaise && project.targetRaise > 0 && (
              <div className="space-y-2">
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${progress}%`,
                      background: "hsl(var(--primary))",
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold" data-testid={`text-raised-${project.id}`}>
                    {formatCurrency(project.totalCommitted, project.currency)}
                    <span className="text-muted-foreground font-normal"> / {formatCurrency(project.targetRaise, project.currency)}</span>
                  </span>
                  <span className="text-xs text-muted-foreground" data-testid={`text-progress-${project.id}`}>
                    {progress.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {project.totalCommitments ?? 0} investitori
                  </span>
                </div>
              </div>
            )}

            {project.commitmentDeadline && timeLeft && (
              <div className="rounded-lg bg-muted/50 border border-border px-3 py-2" data-testid={`countdown-${project.id}`}>
                {timeLeft.expired ? (
                  <div className="flex items-center gap-1.5 text-destructive">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="text-xs font-semibold">Raccolta chiusa</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                    <div className="flex gap-1.5">
                      {[
                        { v: timeLeft.days, l: "g" },
                        { v: timeLeft.hours, l: "h" },
                        { v: timeLeft.minutes, l: "m" },
                        { v: timeLeft.seconds, l: "s" },
                      ].map((u) => (
                        <span key={u.l} className="text-xs font-semibold tabular-nums">
                          {String(u.v).padStart(2, '0')}<span className="text-muted-foreground font-normal">{u.l}</span>
                        </span>
                      ))}
                    </div>
                    <span className="text-[10px] text-muted-foreground ml-auto">rimanenti</span>
                  </div>
                )}
              </div>
            )}

            {(project.instrument || project.valuation) && (
              <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                {project.instrument && (
                  <span className="flex items-center gap-1" data-testid={`text-instrument-${project.id}`}>
                    <Briefcase className="w-3 h-3 shrink-0" />
                    {project.instrument}
                  </span>
                )}
                {project.valuation && project.valuation > 0 && (
                  <span className="flex items-center gap-1" data-testid={`text-valuation-${project.id}`}>
                    <BarChart3 className="w-3 h-3 shrink-0" />
                    {project.valuationType ? `${project.valuationType} ` : ""}
                    {formatCurrency(project.valuation, project.currency)}
                  </span>
                )}
              </div>
            )}

            <div className="pt-1">
              <span
                className="text-sm font-medium inline-flex items-center gap-1"
                style={{ color: "hsl(var(--primary))" }}
                data-testid={`link-scopri-${project.id}`}
              >
                Scopri di pi&ugrave; <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </CardContent>
        </Card>
      </Link>
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card>
      <CardContent className="p-5 space-y-3">
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="flex justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-10" />
        </div>
        <Skeleton className="h-4 w-28" />
      </CardContent>
    </Card>
  );
}

export default function ProgettiPage() {
  usePageMeta(
    "Progetti in Funding | FoolShare",
    "Scopri le startup italiane che stanno raccogliendo fondi su FoolShare. Esplora i progetti, analizza i dati e investi nel futuro."
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [sectorFilter, setSectorFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recent");

  const { data: projects, isLoading } = useQuery<PublicProject[]>({
    queryKey: ["/api/project-rooms/public"],
  });

  const sectors = projects
    ? Array.from(new Set(projects.map((p) => p.sector).filter(Boolean) as string[]))
    : [];

  const filtered = (projects || [])
    .filter((p) => {
      if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (stageFilter !== "all" && p.stage !== stageFilter) return false;
      if (sectorFilter !== "all" && p.sector !== sectorFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "recent") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === "funded") {
        const pA = a.targetRaise ? a.totalCommitted / a.targetRaise : 0;
        const pB = b.targetRaise ? b.totalCommitted / b.targetRaise : 0;
        return pB - pA;
      }
      if (sortBy === "target") {
        return (b.targetRaise || 0) - (a.targetRaise || 0);
      }
      return 0;
    });

  const totalProjects = projects?.length || 0;
  const totalTarget = projects?.reduce((sum, p) => sum + (p.targetRaise || 0), 0) || 0;
  const totalCommitted = projects?.reduce((sum, p) => sum + p.totalCommitted, 0) || 0;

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
          <Badge variant="secondary" className="mb-6" data-testid="badge-marketplace">
            <Rocket className="w-3 h-3 mr-1" />
            Marketplace
          </Badge>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] mb-5"
            style={{ letterSpacing: "-0.03em" }}
            data-testid="text-page-title"
          >
            Progetti in Funding
          </h1>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed" data-testid="text-page-subtitle">
            Scopri le startup italiane che stanno raccogliendo fondi su FoolShare.
            Esplora i progetti, analizza i dati e investi nel futuro.
          </p>

          <div className="mb-8 p-4 bg-accent/10 border border-accent/20 rounded-lg max-w-2xl mx-auto" data-testid="banner-ma-marketplace">
            <p className="text-sm text-muted-foreground">
              Cerchi startup in vendita? 
              <Link href="/ma-marketplace" className="ml-1 font-medium text-accent hover:text-accent/80 transition-colors" data-testid="link-ma-marketplace">
                Visita il Marketplace M&A →
              </Link>
            </p>
          </div>

          {!isLoading && projects && projects.length > 0 && (
            <div className="grid grid-cols-3 gap-6 max-w-lg mx-auto">
              <div data-testid="stat-total-projects">
                <p className="text-2xl sm:text-3xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                  {totalProjects}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Progetti attivi</p>
              </div>
              <div data-testid="stat-total-target">
                <p className="text-2xl sm:text-3xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                  {formatCurrency(totalTarget)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Capitale richiesto</p>
              </div>
              <div data-testid="stat-total-committed">
                <p className="text-2xl sm:text-3xl font-bold" style={{ letterSpacing: "-0.03em" }}>
                  {formatCurrency(totalCommitted)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Committato</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-8">
        <Card className="bg-muted/30 border-dashed" data-testid="card-how-it-works">
          <CardContent className="p-5 sm:p-6">
            <h2 className="text-base font-semibold mb-4">Come funziona un progetto su FoolShare</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="flex gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <PlusCircle className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium mb-0.5">Crea il progetto</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Dalla dashboard, crea una nuova Project Room: inserisci nome, one-liner, settore, stage di fundraising e obiettivo di raccolta.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <Settings className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium mb-0.5">Configura i dettagli</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Aggiungi pitch deck, video, KPI, team, strumento finanziario, valuation e imposta la deadline per i commitment.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <Share2 className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium mb-0.5">Condividi e raccogli</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Pubblica il progetto e condividi il link con investitori. Raccogli soft commitment e monitora i progressi in tempo reale.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <Handshake className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium mb-0.5">Coinvolgi advisor e broker</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Invita advisor e procacciatori con codici referral dedicati, commissioni personalizzate e tracciamento degli introductions.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-6">
        <div className="flex flex-col sm:flex-row gap-3 flex-wrap" data-testid="filter-bar">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Cerca progetto..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search"
            />
          </div>

          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="w-full sm:w-[150px]" data-testid="select-stage">
              <SelectValue placeholder="Stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tutti gli stage</SelectItem>
              <SelectItem value="Pre-Seed">Pre-Seed</SelectItem>
              <SelectItem value="Seed">Seed</SelectItem>
              <SelectItem value="Series A">Series A</SelectItem>
            </SelectContent>
          </Select>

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

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full sm:w-[170px]" data-testid="select-sort">
              <SelectValue placeholder="Ordina" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Più recenti</SelectItem>
              <SelectItem value="funded">Più finanziati</SelectItem>
              <SelectItem value="target">Target più alto</SelectItem>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="projects-grid">
            {filtered.map((project, index) => (
              <ProjectCard key={project.id} project={project} index={index} />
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
            <h3 className="text-xl font-semibold mb-2">Nessun progetto trovato</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              {searchQuery || stageFilter !== "all" || sectorFilter !== "all"
                ? "Prova a modificare i filtri di ricerca per trovare altri progetti."
                : "Al momento non ci sono progetti attivi. Le startup stanno preparando i loro round, torna presto!"}
            </p>
            {(searchQuery || stageFilter !== "all" || sectorFilter !== "all") && (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchQuery("");
                  setStageFilter("all");
                  setSectorFilter("all");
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
            <TrendingUp className="w-6 h-6" style={{ color: "hsl(var(--primary))" }} />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>
            Hai una startup?
          </h2>
          <p className="text-muted-foreground mb-6 leading-relaxed">
            Pubblica il tuo progetto su FoolShare e raggiungi investitori qualificati.
            Crea la tua Project Room con data room, NDA digitali e soft commitment tracking.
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
