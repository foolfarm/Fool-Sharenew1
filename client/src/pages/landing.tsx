import { useState, useEffect, useRef } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import {
  Check,
  ArrowRight,
  Lock,
  BarChart3,
  LayoutDashboard,
  Shield,
  Globe,
  FileText,
  Rocket,
  Send,
  Eye,
  Menu,
  X,
  Users,
  TrendingUp,
  FolderLock,
  Handshake,
  Vote,
  ChevronDown,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

import heroDashboardImg from "../assets/images/hero-dashboard.png";

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function useInView(threshold = 0.2) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.unobserve(node); } },
      { threshold }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, visible };
}

function FadeIn({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const { ref, visible } = useInView(0.15);
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(28px)",
        transition: `opacity 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

export default function LandingPage() {
  usePageMeta(
    "FoolShare - Data Room Sicura e Fundraising OS per Professionisti",
    "Condividi documenti in modo sicuro con NDA digitali, analytics avanzati e accesso controllato."
  );
  const [contactForm, setContactForm] = useState({ fullName: "", company: "", email: "", phone: "", message: "" });
  const [contactPrivacy, setContactPrivacy] = useState(false);
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroVisible, setHeroVisible] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    const t = setTimeout(() => setHeroVisible(true), 80);
    return () => clearTimeout(t);
  }, []);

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

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-lg border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <FoolShareLogo size="md" linkTo="/" />

            <div className="hidden md:flex items-center gap-8">
              <button
                onClick={() => scrollToSection("funzionalita")}
                className="text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                data-testid="nav-funzionalita"
              >
                Funzionalità
              </button>
              <button
                onClick={() => scrollToSection("sicurezza")}
                className="text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                data-testid="nav-sicurezza"
              >
                Sicurezza
              </button>
              <button
                onClick={() => scrollToSection("prezzi")}
                className="text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                data-testid="nav-prezzi"
              >
                Prezzi
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="default" size="sm" className="text-[13px] font-semibold gap-1.5" data-testid="nav-progetti-pubblicati">
                    <Rocket className="w-3.5 h-3.5" />
                    Progetti pubblicati
                    <ChevronDown className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild>
                    <Link href="/progetti" className="cursor-pointer" data-testid="nav-progetti-funding">
                      <TrendingUp className="w-4 h-4 mr-2" />
                      Progetti Funding
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/ma-marketplace" className="cursor-pointer" data-testid="nav-progetti-vendita">
                      <Handshake className="w-4 h-4 mr-2" />
                      Progetti in Vendita
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Link href="/faq" className="text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-faq">
                FAQ
              </Link>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                className="md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                data-testid="button-mobile-menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </Button>
              <ThemeToggle />
              {user ? (
                <Link href="/dashboard">
                  <Button size="sm" className="h-9 px-4 text-[13px] font-medium" data-testid="button-go-dashboard">
                    <LayoutDashboard className="w-3.5 h-3.5 mr-1.5" />
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/auth">
                    <Button variant="ghost" size="sm" className="h-9 text-[13px] font-medium" data-testid="button-login">
                      Accedi
                    </Button>
                  </Link>
                  <Link href="/auth">
                    <Button size="sm" className="h-9 px-4 text-[13px] font-medium" data-testid="button-signup">
                      Provalo Gratis
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-background">
            <div className="px-4 py-4 flex flex-col gap-1">
              <button onClick={() => { scrollToSection("funzionalita"); setMobileMenuOpen(false); }} className="text-sm py-2.5 text-left text-muted-foreground" data-testid="mobile-nav-funzionalita">Funzionalità</button>
              <button onClick={() => { scrollToSection("sicurezza"); setMobileMenuOpen(false); }} className="text-sm py-2.5 text-left text-muted-foreground" data-testid="mobile-nav-sicurezza">Sicurezza</button>
              <button onClick={() => { scrollToSection("prezzi"); setMobileMenuOpen(false); }} className="text-sm py-2.5 text-left text-muted-foreground" data-testid="mobile-nav-prezzi">Prezzi</button>
              <div className="py-2">
                <p className="text-xs font-semibold text-foreground mb-1.5">Progetti pubblicati</p>
                <Link href="/progetti" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 text-sm py-2 pl-3 text-muted-foreground" data-testid="mobile-nav-progetti-funding">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Progetti Funding
                </Link>
                <Link href="/ma-marketplace" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 text-sm py-2 pl-3 text-muted-foreground" data-testid="mobile-nav-progetti-vendita">
                  <Handshake className="w-3.5 h-3.5" />
                  Progetti in Vendita
                </Link>
              </div>
              <Link href="/faq" onClick={() => setMobileMenuOpen(false)} className="text-sm py-2.5 text-muted-foreground" data-testid="mobile-nav-faq">FAQ</Link>
            </div>
          </div>
        )}
      </nav>

      <main>
        <section className="relative overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background: "linear-gradient(135deg, hsl(var(--background)) 0%, hsl(var(--muted) / 0.5) 50%, hsl(var(--background)) 100%)",
            }}
          />
          <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 80% 60% at 50% 0%, hsl(var(--primary) / 0.04), transparent 60%)" }} />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-32 sm:pt-40 pb-12 sm:pb-16">
            <div className="max-w-3xl mx-auto text-center" style={{ opacity: heroVisible ? 1 : 0, transform: heroVisible ? "translateY(0)" : "translateY(20px)", transition: "all 0.7s cubic-bezier(0.16,1,0.3,1)" }}>
              <div
                className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium text-muted-foreground mb-8"
                style={{ opacity: heroVisible ? 1 : 0, transition: "opacity 0.5s ease 0.2s" }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                7 giorni gratis · Nessuna carta richiesta
              </div>

              <h1
                className="text-4xl sm:text-5xl md:text-6xl lg:text-[68px] font-bold tracking-tight leading-[1.06] mb-6"
                style={{ letterSpacing: "-0.035em", opacity: heroVisible ? 1 : 0, transform: heroVisible ? "translateY(0)" : "translateY(16px)", transition: "all 0.7s cubic-bezier(0.16,1,0.3,1) 0.15s" }}
              >
                Condividi documenti
                <br />
                <span className="bg-gradient-to-r from-foreground via-foreground/80 to-muted-foreground bg-clip-text text-transparent">
                  con controllo totale
                </span>
              </h1>

              <p
                className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed"
                style={{ opacity: heroVisible ? 1 : 0, transform: heroVisible ? "translateY(0)" : "translateY(16px)", transition: "all 0.7s cubic-bezier(0.16,1,0.3,1) 0.3s" }}
              >
                Data room sicure, NDA con firma digitale, analytics in tempo reale e fundraising OS. La piattaforma professionale per startup e professionisti.
              </p>

              <div
                className="flex flex-col sm:flex-row items-center justify-center gap-3"
                style={{ opacity: heroVisible ? 1 : 0, transform: heroVisible ? "translateY(0)" : "translateY(16px)", transition: "all 0.7s cubic-bezier(0.16,1,0.3,1) 0.45s" }}
              >
                <Link href={user ? "/dashboard" : "/auth"}>
                  <Button size="lg" className="h-12 px-8 text-sm font-semibold rounded-lg shadow-md" data-testid="button-cta-hero">
                    Provalo Gratis 7 giorni
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-12 px-8 text-sm font-medium rounded-lg"
                  onClick={() => scrollToSection("funzionalita")}
                  data-testid="button-scopri"
                >
                  Scopri di più
                </Button>
              </div>
            </div>

            <div
              className="mt-14 sm:mt-20 max-w-5xl mx-auto"
              style={{ opacity: heroVisible ? 1 : 0, transform: heroVisible ? "translateY(0) perspective(1200px) rotateX(0deg)" : "translateY(40px) perspective(1200px) rotateX(2deg)", transition: "all 1s cubic-bezier(0.16,1,0.3,1) 0.5s" }}
            >
              <div className="relative">
                <div className="rounded-xl border bg-card/80 backdrop-blur-sm p-2 sm:p-3 shadow-2xl" style={{ boxShadow: "0 30px 60px -20px rgba(0,0,0,0.15), 0 0 0 1px hsl(var(--border))" }}>
                  <img
                    src={heroDashboardImg}
                    alt="FoolShare Dashboard"
                    className="w-full rounded-lg"
                    data-testid="img-hero-dashboard"
                  />
                </div>
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-[85%] h-16 rounded-[50%] pointer-events-none" style={{ background: "radial-gradient(ellipse, rgba(0,0,0,0.06), transparent 70%)", filter: "blur(12px)" }} />
              </div>
            </div>
          </div>
        </section>

        <section className="py-14 px-4 sm:px-6 border-t border-b bg-muted/20">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight">2.500+</p>
                <p className="text-xs text-muted-foreground mt-1">Documenti condivisi</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight">850+</p>
                <p className="text-xs text-muted-foreground mt-1">NDA firmati</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight">99.9%</p>
                <p className="text-xs text-muted-foreground mt-1">Uptime</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold tracking-tight">50+</p>
                <p className="text-xs text-muted-foreground mt-1">Startup attive</p>
              </div>
            </div>
          </div>
        </section>

        <section id="funzionalita" className="py-24 sm:py-32 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <FadeIn>
              <div className="text-center mb-16 sm:mb-20">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Funzionalità</p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                  Tutto ciò che serve per gestire
                  <br className="hidden sm:block" />
                  <span className="text-muted-foreground"> documenti, fundraising e operazioni straordinarie</span>
                </h2>
              </div>
            </FadeIn>

            <div className="space-y-24 sm:space-y-32">
              <FadeIn>
                <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
                  <div>
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-foreground/5 mb-5">
                      <Lock className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">Condivisione Sicura</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                      Condividi i tuoi documenti con link protetti da password, accesso controllato via email e blocco download. Ogni visualizzazione viene tracciata.
                    </p>
                    <ul className="space-y-2.5">
                      {["Password e accesso per email", "Blocco download e copia", "Link con scadenza temporale", "Watermark personalizzato"].map((item, i) => (
                        <li key={i} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 shrink-0 text-foreground" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="relative rounded-xl border bg-muted/30 p-6 sm:p-8" data-testid="feature-block-sharing">
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-background border">
                        <div className="w-8 h-8 rounded-md bg-foreground/5 flex items-center justify-center shrink-0"><FileText className="w-4 h-4" /></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">Pitch_Deck_2026.pdf</p>
                          <p className="text-[10px] text-muted-foreground">Condiviso · 3 visualizzazioni</p>
                        </div>
                        <div className="flex items-center gap-1"><Lock className="w-3 h-3 text-muted-foreground" /><span className="text-[10px] text-muted-foreground">Protetto</span></div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-background border">
                        <div className="w-8 h-8 rounded-md bg-foreground/5 flex items-center justify-center shrink-0"><FileText className="w-4 h-4" /></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">Financial_Model.xlsx</p>
                          <p className="text-[10px] text-muted-foreground">NDA richiesto · 12 visualizzazioni</p>
                        </div>
                        <div className="flex items-center gap-1"><Shield className="w-3 h-3 text-green-600" /><span className="text-[10px] text-green-600">NDA</span></div>
                      </div>
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-background border">
                        <div className="w-8 h-8 rounded-md bg-foreground/5 flex items-center justify-center shrink-0"><FileText className="w-4 h-4" /></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">Term_Sheet_Draft.pdf</p>
                          <p className="text-[10px] text-muted-foreground">Privato · 1 visualizzazione</p>
                        </div>
                        <div className="flex items-center gap-1"><Eye className="w-3 h-3 text-muted-foreground" /><span className="text-[10px] text-muted-foreground">1 view</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              </FadeIn>

              <FadeIn>
                <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
                  <div className="order-2 md:order-1 relative rounded-xl border bg-muted/30 p-6 sm:p-8" data-testid="feature-block-dataroom">
                    <div className="space-y-3">
                      {[
                        { name: "Due Diligence Q1", docs: 12, nda: true, locked: true },
                        { name: "Contratti Riservati", docs: 8, nda: false, locked: true },
                        { name: "Bilanci 2024-2025", docs: 5, nda: true, locked: false },
                      ].map((folder, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-background border">
                          <div className="w-8 h-8 rounded-md bg-foreground/5 flex items-center justify-center shrink-0">
                            <FolderLock className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">{folder.name}</p>
                            <p className="text-[10px] text-muted-foreground">{folder.docs} documenti</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {folder.nda && (
                              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-green-500/10 text-green-600">NDA</span>
                            )}
                            {folder.locked && (
                              <Lock className="w-3 h-3 text-muted-foreground" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="order-1 md:order-2">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-foreground/5 mb-5">
                      <FolderLock className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">Data Room Sicure</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                      Organizza i tuoi documenti in cartelle sicure con protezione NDA, accesso controllato e permessi granulari. Ideale per due diligence e condivisione con investitori.
                    </p>
                    <ul className="space-y-2.5">
                      {["Cartelle sicure per documenti", "NDA e firma digitale integrati", "Permessi granulari per cartella", "Condivisione con link protetto"].map((item, i) => (
                        <li key={i} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 shrink-0 text-foreground" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </FadeIn>

              <FadeIn>
                <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
                  <div className="order-2 md:order-1 relative rounded-xl border bg-muted/30 p-6 sm:p-8" data-testid="feature-block-analytics">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-semibold">Visualizzazioni ultime 7 giorni</p>
                        <span className="text-[10px] font-medium text-green-600 flex items-center gap-0.5"><TrendingUp className="w-3 h-3" /> +47%</span>
                      </div>
                      <div className="flex items-end gap-1.5 h-20">
                        {[35, 52, 40, 65, 48, 72, 85].map((h, i) => (
                          <div key={i} className="flex-1 rounded-sm bg-foreground/10 relative" style={{ height: `${h}%` }}>
                            {i === 6 && <div className="absolute inset-0 rounded-sm bg-foreground/20" />}
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between text-[9px] text-muted-foreground">
                        <span>Lun</span><span>Mar</span><span>Mer</span><span>Gio</span><span>Ven</span><span>Sab</span><span>Dom</span>
                      </div>
                      <Separator className="my-3" />
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div>
                          <p className="text-lg font-bold">324</p>
                          <p className="text-[10px] text-muted-foreground">Visualizzazioni</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold">18</p>
                          <p className="text-[10px] text-muted-foreground">Viewer unici</p>
                        </div>
                        <div>
                          <p className="text-lg font-bold">2:35</p>
                          <p className="text-[10px] text-muted-foreground">Tempo medio</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="order-1 md:order-2">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-foreground/5 mb-5">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">Analytics in Tempo Reale</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                      Scopri chi visualizza i tuoi documenti, per quanto tempo e da dove. Ricevi notifiche istantanee e prendi decisioni basate sui dati.
                    </p>
                    <ul className="space-y-2.5">
                      {["Tracking per viewer e documento", "Geolocalizzazione e dispositivo", "Notifiche in tempo reale", "Export dati analytics"].map((item, i) => (
                        <li key={i} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 shrink-0 text-foreground" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </FadeIn>

              <FadeIn>
                <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
                  <div>
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-foreground/5 mb-5">
                      <Rocket className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">Fundraising OS</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                      Crea una Project Room dedicata con data room integrata, gestisci soft commitment e traccia l'avanzamento del tuo round di investimento.
                    </p>
                    <ul className="space-y-2.5">
                      {["Project Room con pagina pubblica", "Soft commitment tracking", "Data room con NDA automatico", "Gestione advisor e provvigioni"].map((item, i) => (
                        <li key={i} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 shrink-0 text-foreground" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="relative rounded-xl border bg-muted/30 p-6 sm:p-8" data-testid="feature-block-fundraising">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold">Round Pre-Seed</p>
                          <p className="text-[10px] text-muted-foreground">Target: €500.000</p>
                        </div>
                        <span className="text-xs font-bold text-green-600">68%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-foreground/10">
                        <div className="h-full rounded-full bg-foreground/30" style={{ width: "68%" }} />
                      </div>
                      <div className="space-y-2">
                        {[
                          { name: "Investor A", amount: "€150K", status: "Confermato" },
                          { name: "Investor B", amount: "€100K", status: "Confermato" },
                          { name: "Investor C", amount: "€90K", status: "In trattativa" },
                        ].map((inv, i) => (
                          <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-background border">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full bg-foreground/5 flex items-center justify-center">
                                <Users className="w-3.5 h-3.5" />
                              </div>
                              <div>
                                <p className="text-xs font-medium">{inv.name}</p>
                                <p className="text-[10px] text-muted-foreground">{inv.amount}</p>
                              </div>
                            </div>
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${inv.status === "Confermato" ? "bg-green-500/10 text-green-600" : "bg-amber-500/10 text-amber-600"}`}>{inv.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </FadeIn>

              <FadeIn>
                <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
                  <div className="order-2 md:order-1 relative rounded-xl border bg-muted/30 p-6 sm:p-8" data-testid="feature-block-ma">
                    <div className="space-y-4">
                      <div className="p-3 rounded-lg bg-background border">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded bg-foreground/5 flex items-center justify-center">
                            <Handshake className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600">Anonimo</span>
                        </div>
                        <p className="text-xs font-medium mb-0.5">SaaS B2B — Settore Fintech</p>
                        <p className="text-[10px] text-muted-foreground mb-3">Vendita Equity · 100% quota disponibile</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-2 rounded bg-muted/50 text-center">
                            <p className="text-sm font-bold">€2.5M</p>
                            <p className="text-[9px] text-muted-foreground">Prezzo richiesto</p>
                          </div>
                          <div className="p-2 rounded bg-muted/50 text-center">
                            <p className="text-sm font-bold">3.2x</p>
                            <p className="text-[9px] text-muted-foreground">Revenue multiple</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg bg-background border">
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">3 proposte ricevute</span>
                        </div>
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-green-500/10 text-green-600">1 accettata</span>
                      </div>
                    </div>
                  </div>
                  <div className="order-1 md:order-2">
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-foreground/5 mb-5">
                      <Handshake className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">M&A Marketplace</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                      Vendi la tua azienda in modo riservato attraverso il marketplace anonimo. Gestisci proposte di acquisto, due diligence e broker direttamente dalla piattaforma.
                    </p>
                    <ul className="space-y-2.5">
                      {["Marketplace anonimo per vendita", "Gestione proposte di acquisto", "Data Room per due diligence", "Broker e commissioni automatiche"].map((item, i) => (
                        <li key={i} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 shrink-0 text-foreground" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </FadeIn>

              <FadeIn>
                <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
                  <div>
                    <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-foreground/5 mb-5">
                      <Vote className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">Voting Room</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                      Crea votazioni e sondaggi condivisibili per delibere assembleari, decisioni di team e consultazioni. I partecipanti votano senza registrazione.
                    </p>
                    <ul className="space-y-2.5">
                      {["Votazioni Sì/No e personalizzate", "Link condivisibile senza registrazione", "Risultati in tempo reale", "Gestione apertura e chiusura voto"].map((item, i) => (
                        <li key={i} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 shrink-0 text-foreground" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="relative rounded-xl border bg-muted/30 p-6 sm:p-8" data-testid="feature-block-voting">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-semibold">Approvazione Budget 2026</p>
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-green-500/10 text-green-600">Aperta</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground">12 voti su 15 partecipanti</p>
                      <div className="space-y-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium">Sì</span>
                            <span className="text-xs font-bold text-green-600">75%</span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-foreground/10">
                            <div className="h-full rounded-full bg-green-500/40" style={{ width: "75%" }} />
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium">No</span>
                            <span className="text-xs font-bold text-red-500">25%</span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-foreground/10">
                            <div className="h-full rounded-full bg-red-500/40" style={{ width: "25%" }} />
                          </div>
                        </div>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div className="flex -space-x-1.5">
                          {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="w-6 h-6 rounded-full bg-foreground/10 border-2 border-background flex items-center justify-center">
                              <span className="text-[8px] font-medium">{String.fromCharCode(64 + i)}</span>
                            </div>
                          ))}
                        </div>
                        <span className="text-[10px] text-muted-foreground">+8 altri</span>
                      </div>
                    </div>
                  </div>
                </div>
              </FadeIn>
            </div>
          </div>
        </section>

        <section id="sicurezza" className="py-24 sm:py-32 px-4 sm:px-6 bg-muted/20 border-t">
          <div className="max-w-5xl mx-auto">
            <FadeIn>
              <div className="text-center mb-14">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Sicurezza</p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
                  Sicurezza enterprise-grade
                </h2>
                <p className="text-muted-foreground text-sm max-w-lg mx-auto">
                  I tuoi documenti più sensibili meritano la massima protezione. Crittografia, compliance e controllo degli accessi di livello bancario.
                </p>
              </div>
            </FadeIn>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl overflow-hidden border">
              {[
                { icon: Shield, title: "Crittografia AES-256", desc: "Tutti i file sono crittografati a riposo e in transito." },
                { icon: Globe, title: "GDPR Compliant", desc: "Piena conformità alle normative europee sulla privacy." },
                { icon: Lock, title: "NDA Legalmente Vincolante", desc: "Firma elettronica con valore legale riconosciuto." },
                { icon: Eye, title: "Controllo Accessi", desc: "Gestisci chi può vedere, scaricare o condividere ogni file." },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <FadeIn key={i} delay={i * 80}>
                    <div className="bg-background p-6 sm:p-8 h-full">
                      <Icon className="w-5 h-5 mb-4 text-muted-foreground" />
                      <h3 className="font-semibold text-sm mb-1.5">{item.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  </FadeIn>
                );
              })}
            </div>
          </div>
        </section>

        <section id="prezzi" className="py-24 sm:py-32 px-4 sm:px-6 border-t">
          <div className="max-w-4xl mx-auto">
            <FadeIn>
              <div className="text-center mb-14">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Prezzi</p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
                  Semplici e trasparenti
                </h2>
                <p className="text-muted-foreground text-sm">
                  7 giorni gratis su tutte le funzionalità. Nessuna carta di credito.
                </p>
              </div>
            </FadeIn>

            <FadeIn>
              <div className="grid sm:grid-cols-2 gap-0 border rounded-xl overflow-hidden max-w-2xl mx-auto">
                <div className="p-7 sm:p-8 bg-background border-b sm:border-b-0 sm:border-r" data-testid="card-plan-free">
                  <h3 className="font-semibold text-sm mb-3">Free</h3>
                  <div className="flex items-baseline gap-1 mb-1">
                    <span className="text-4xl font-bold tracking-tight">€0</span>
                    <span className="text-muted-foreground text-sm">/mese</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-6">Perfetto per iniziare</p>

                  <ul className="space-y-3 mb-8">
                    {freeFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm">
                        <Check className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/dashboard" : "/auth"} className="block">
                    <Button variant="outline" className="w-full h-10 text-sm font-medium" data-testid="button-plan-free">
                      {user ? "Vai alla Dashboard" : "Registrati"}
                    </Button>
                  </Link>
                </div>

                <div className="p-7 sm:p-8 bg-foreground text-background relative" data-testid="card-plan-premium">
                  <div className="absolute top-4 right-4">
                    <span className="text-[10px] font-medium px-2.5 py-1 rounded-full bg-background/15 text-background/80">7 GG gratis</span>
                  </div>
                  <h3 className="font-semibold text-sm mb-3">Premium</h3>
                  <div className="flex items-baseline gap-1 mb-1">
                    <span className="text-4xl font-bold tracking-tight">€49</span>
                    <span className="text-background/60 text-sm">/mese</span>
                  </div>
                  <p className="text-xs text-background/60 mb-6">Tutto incluso per professionisti</p>

                  <ul className="space-y-3 mb-8">
                    {premiumFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm">
                        <Check className="w-3.5 h-3.5 text-background/50 shrink-0" />
                        <span className="text-background/90">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/settings" : "/auth"} className="block">
                    <Button className="w-full h-10 text-sm font-medium bg-background text-foreground hover:bg-background/90" data-testid="button-plan-premium">
                      {user ? "Gestisci Piano" : "Provalo Gratis 7 giorni"}
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </div>
            </FadeIn>

            <FadeIn>
              <p className="text-xs text-muted-foreground text-center mt-6">
                Hai bisogno di più storage? <Link href={user ? "/add-ons" : "/auth"}><span className="text-foreground font-medium hover:underline cursor-pointer">Scopri gli add-on storage</span></Link> a partire da €99/mese.
              </p>
            </FadeIn>
          </div>
        </section>

        <section className="py-20 sm:py-24 px-4 sm:px-6 border-t bg-muted/20">
          <FadeIn>
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
                Pronto a iniziare?
              </h2>
              <p className="text-muted-foreground text-sm mb-8">
                Registrati in 30 secondi. 7 giorni gratis, nessuna carta di credito.
              </p>
              <Link href={user ? "/dashboard" : "/auth"}>
                <Button size="lg" className="h-12 px-10 text-sm font-semibold rounded-lg shadow-md" data-testid="button-cta-bottom">
                  Provalo Gratis 7 giorni
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </FadeIn>
        </section>

        <section id="contatti" className="py-20 sm:py-24 px-4 sm:px-6 border-t">
          <div className="max-w-md mx-auto">
            <FadeIn>
              <div className="text-center mb-8">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Contatti</p>
                <h2 className="text-2xl font-bold tracking-tight mb-2">Hai domande?</h2>
                <p className="text-sm text-muted-foreground">Compila il form e ti ricontatteremo.</p>
              </div>
            </FadeIn>

            <FadeIn delay={100}>
              {contactSent ? (
                <div className="rounded-xl border p-8 text-center bg-background">
                  <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center bg-foreground/5">
                    <Check className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-semibold mb-1">Messaggio inviato</h3>
                  <p className="text-muted-foreground text-sm">Ti ricontatteremo al più presto.</p>
                </div>
              ) : (
                <div className="rounded-xl border p-6 bg-background">
                  <form
                    data-testid="form-contact-foolshare"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!contactPrivacy) {
                        toast({ title: "Accetta la privacy policy per continuare", variant: "destructive" });
                        return;
                      }
                      setContactSending(true);
                      try {
                        const res = await fetch("/api/contact", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ ...contactForm, privacy: true, source: "foolshare" }),
                        });
                        if (!res.ok) throw new Error();
                        setContactSent(true);
                      } catch {
                        toast({ title: "Errore nell'invio. Riprova.", variant: "destructive" });
                      } finally {
                        setContactSending(false);
                      }
                    }}
                    className="space-y-3"
                  >
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium mb-1.5 block">Nome e Cognome *</label>
                        <input type="text" required value={contactForm.fullName} onChange={(e) => setContactForm(p => ({ ...p, fullName: e.target.value }))} className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" data-testid="input-contact-fullname" />
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1.5 block">Azienda *</label>
                        <input type="text" required value={contactForm.company} onChange={(e) => setContactForm(p => ({ ...p, company: e.target.value }))} className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" data-testid="input-contact-company" />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium mb-1.5 block">Email *</label>
                        <input type="email" required value={contactForm.email} onChange={(e) => setContactForm(p => ({ ...p, email: e.target.value }))} className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" data-testid="input-contact-email" />
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1.5 block">Telefono</label>
                        <input type="tel" value={contactForm.phone} onChange={(e) => setContactForm(p => ({ ...p, phone: e.target.value }))} className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring" data-testid="input-contact-phone" />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1.5 block">Messaggio *</label>
                      <textarea required rows={3} value={contactForm.message} onChange={(e) => setContactForm(p => ({ ...p, message: e.target.value }))} className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" data-testid="input-contact-message" />
                    </div>
                    <div className="flex items-start gap-2">
                      <input type="checkbox" id="contact-privacy" checked={contactPrivacy} onChange={(e) => setContactPrivacy(e.target.checked)} className="mt-0.5 shrink-0" data-testid="checkbox-contact-privacy" />
                      <label htmlFor="contact-privacy" className="text-[11px] text-muted-foreground leading-relaxed">
                        Acconsento al trattamento dei dati personali ai sensi del GDPR.
                      </label>
                    </div>
                    <Button type="submit" className="w-full h-10 text-sm font-medium" disabled={contactSending} data-testid="button-contact-submit">
                      {contactSending ? "Invio..." : "Invia messaggio"}
                      {!contactSending && <Send className="w-4 h-4 ml-2" />}
                    </Button>
                  </form>
                </div>
              )}
            </FadeIn>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-wrap justify-center">
              <FoolShareLogo size="sm" />
              <Separator orientation="vertical" className="h-4 hidden sm:block" />
              <div className="flex items-center gap-5 text-xs text-muted-foreground">
                <Link href="/privacy" className="hover:text-foreground transition-colors" data-testid="footer-link-privacy">Privacy</Link>
                <Link href="/termini" className="hover:text-foreground transition-colors" data-testid="footer-link-termini">Termini</Link>
                <Link href="/faq" className="hover:text-foreground transition-colors" data-testid="footer-link-faq">FAQ</Link>
                <Link href="/contattaci" className="hover:text-foreground transition-colors" data-testid="footer-link-contattaci">Contattaci</Link>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} FoolShare
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
