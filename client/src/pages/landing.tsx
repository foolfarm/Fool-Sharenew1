import { useState, useEffect, useRef } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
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
  Clock,
  Rocket,
  Send,
  Zap,
  Menu,
  X,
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

export default function LandingPage() {
  usePageMeta(
    "FoolShare - Data Room Sicura e Fundraising OS per Professionisti",
    "Condividi documenti in modo sicuro con NDA digitali, analytics avanzati e accesso controllato. Crea Project Room per gestire il tuo round di investimento con data room dedicata e soft commitment tracking."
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
    const t = setTimeout(() => setHeroVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  const freeFeatures = [
    "Upload 1 documento",
    "Link condivisibili",
    "Visualizzatore integrato",
    "Statistiche base",
  ];

  const premiumFeatures = [
    "20 MB di storage incluso",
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
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <FoolShareLogo size="md" linkTo="/" />

            <div className="hidden md:flex items-center gap-6">
              <button
                onClick={() => scrollToSection("funzionalita")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                data-testid="nav-funzionalita"
              >
                Funzionalità
              </button>
              <button
                onClick={() => scrollToSection("prezzi")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                data-testid="nav-prezzi"
              >
                Prezzi
              </button>
              <Link href="/faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-faq">
                FAQ
              </Link>
              <Link href="/contattaci" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="nav-contattaci">
                Contattaci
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
                  <Button size="sm" data-testid="button-go-dashboard">
                    <LayoutDashboard className="w-3.5 h-3.5 mr-1" />
                    Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link href="/auth">
                    <Button variant="ghost" size="sm" data-testid="button-login">
                      Accedi
                    </Button>
                  </Link>
                  <Link href="/auth">
                    <Button size="sm" data-testid="button-signup">
                      Registrati
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-background/95 backdrop-blur-md">
            <div className="max-w-5xl mx-auto px-4 py-3 flex flex-col gap-1">
              <button
                onClick={() => { scrollToSection("funzionalita"); setMobileMenuOpen(false); }}
                className="text-sm text-muted-foreground text-left py-2"
                data-testid="mobile-nav-funzionalita"
              >
                Funzionalità
              </button>
              <button
                onClick={() => { scrollToSection("prezzi"); setMobileMenuOpen(false); }}
                className="text-sm text-muted-foreground text-left py-2"
                data-testid="mobile-nav-prezzi"
              >
                Prezzi
              </button>
              <Link href="/faq" onClick={() => setMobileMenuOpen(false)} className="text-sm text-muted-foreground py-2" data-testid="mobile-nav-faq">
                FAQ
              </Link>
              <Link href="/contattaci" onClick={() => setMobileMenuOpen(false)} className="text-sm text-muted-foreground py-2" data-testid="mobile-nav-contattaci">
                Contattaci
              </Link>
            </div>
          </div>
        )}
      </nav>

      <main>
        <section className="pt-28 pb-6 px-6">
          <div
            className="max-w-3xl mx-auto text-center"
            style={{
              opacity: heroVisible ? 1 : 0,
              transform: heroVisible ? "translateY(0)" : "translateY(24px)",
              transition: "all 0.7s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <p className="text-sm text-muted-foreground mb-6" data-testid="text-hero-trial">
              Prova gratis 7 giorni · Nessuna carta richiesta
            </p>

            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] mb-6"
              style={{ letterSpacing: "-0.03em" }}
            >
              Condividi documenti{" "}
              <span style={{ color: "hsl(var(--primary))" }}>in modo sicuro</span>
            </h1>

            <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-8 leading-relaxed">
              Data room sicure, NDA digitali, analytics e fundraising. La piattaforma professionale per la condivisione documentale.
            </p>

            <div className="flex items-center justify-center gap-3 mb-4">
              <Link href={user ? "/dashboard" : "/auth"}>
                <Button size="lg" className="h-12 px-8 text-base font-medium rounded-lg" data-testid="button-cta-hero">
                  {user ? "Vai alla Dashboard" : "Inizia gratis"}
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>

            <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground mt-6">
              <span className="flex items-center gap-1.5" data-testid="text-trust-1">
                <Shield className="w-3.5 h-3.5 shrink-0" />
                Crittografia 256-bit
              </span>
              <span className="flex items-center gap-1.5" data-testid="text-trust-2">
                <Globe className="w-3.5 h-3.5 shrink-0" />
                GDPR compliant
              </span>
              <span className="flex items-center gap-1.5" data-testid="text-trust-3">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                99.9% uptime
              </span>
            </div>
          </div>
        </section>

        <section className="px-6 pb-16 pt-8">
          <div
            className="max-w-4xl mx-auto"
            style={{
              opacity: heroVisible ? 1 : 0,
              transform: heroVisible ? "translateY(0) scale(1)" : "translateY(30px) scale(0.97)",
              transition: "all 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.3s",
            }}
          >
            <div className="rounded-lg border bg-card p-2 shadow-xl">
              <img
                src={heroDashboardImg}
                alt="FoolShare Dashboard"
                className="w-full rounded-md"
                data-testid="img-hero-dashboard"
              />
            </div>
          </div>
        </section>

        <section id="funzionalita" className="py-20 px-6 border-t">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12" style={{ letterSpacing: "-0.02em" }}>
              Tutto ciò di cui hai bisogno
            </h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center" data-testid="feature-block-sharing">
                <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center mx-auto mb-3">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-sm mb-1">Condivisione Sicura</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Link protetti, password, accesso per email e blocco download.
                </p>
              </div>

              <div className="text-center" data-testid="feature-block-nda">
                <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center mx-auto mb-3">
                  <Shield className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-sm mb-1">NDA Digitale</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Firma elettronica certificata. Template IT/EN o NDA personalizzato.
                </p>
              </div>

              <div className="text-center" data-testid="feature-block-analytics">
                <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center mx-auto mb-3">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-sm mb-1">Analytics</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Chi ha visto i tuoi documenti, quando e da dove. In tempo reale.
                </p>
              </div>

              <div className="text-center" data-testid="feature-block-fundraising">
                <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center mx-auto mb-3">
                  <Rocket className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-sm mb-1">Fundraising OS</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Project Room, data room, soft commitment e M&A integrati.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="prezzi" className="py-20 px-6 bg-muted/30 border-t">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>
                Prezzi semplici e trasparenti
              </h2>
              <p className="text-sm text-muted-foreground">
                Prova gratis 7 giorni, nessuna carta di credito richiesta.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 items-start">
              <Card className="rounded-lg" data-testid="card-plan-free">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-base mb-1">Free</h3>
                  <div className="flex items-baseline gap-1 mb-1">
                    <span className="text-3xl font-bold">€0</span>
                    <span className="text-muted-foreground text-sm">/mese</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-5">Perfetto per iniziare</p>

                  <ul className="space-y-2.5 mb-6">
                    {freeFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <Check className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/dashboard" : "/auth"} className="block">
                    <Button variant="outline" className="w-full" data-testid="button-plan-free">
                      {user ? "Vai alla Dashboard" : "Registrati"}
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card className="rounded-lg ring-2 ring-foreground relative" data-testid="card-plan-premium">
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                  <span className="bg-foreground text-background text-[10px] font-semibold px-3 py-1 rounded-full">
                    Consigliato
                  </span>
                </div>
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-base">Premium</h3>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted">7 GG gratis</span>
                  </div>
                  <div className="flex items-baseline gap-1 mb-1">
                    <span className="text-3xl font-bold">€49</span>
                    <span className="text-muted-foreground text-sm">/mese</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-5">Tutto incluso per professionisti</p>

                  <ul className="space-y-2.5 mb-6">
                    {premiumFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "hsl(var(--primary))" }} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/settings" : "/auth"} className="block">
                    <Button className="w-full" data-testid="button-plan-premium">
                      {user ? "Gestisci Piano" : "Prova gratis 7 giorni"}
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>

            <p className="text-xs text-muted-foreground text-center mt-6">
              Hai bisogno di più storage? <Link href={user ? "/add-ons" : "/auth"}><span className="text-primary font-medium hover:underline cursor-pointer">Scopri gli add-on storage</span></Link> a partire da €99/mese.
            </p>
          </div>
        </section>

        <section className="py-16 px-6 border-t">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>
              Pronto a iniziare?
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              Registrati gratis in 30 secondi. Nessuna carta di credito.
            </p>
            <Link href={user ? "/dashboard" : "/auth"}>
              <Button size="lg" className="h-12 px-8 rounded-lg" data-testid="button-cta-bottom">
                {user ? "Vai alla Dashboard" : "Registrati gratis"}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </section>

        <section id="contatti" className="py-16 px-6 bg-muted/30 border-t">
          <div className="max-w-lg mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-xl font-bold mb-2">Hai domande?</h2>
              <p className="text-sm text-muted-foreground">
                Compila il form e ti ricontatteremo.
              </p>
            </div>

            {contactSent ? (
              <Card className="rounded-lg">
                <CardContent className="p-8 text-center">
                  <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ background: "hsl(var(--primary) / 0.1)" }}>
                    <Check className="w-6 h-6" style={{ color: "hsl(var(--primary))" }} />
                  </div>
                  <h3 className="text-lg font-semibold mb-1">Messaggio inviato</h3>
                  <p className="text-muted-foreground text-sm">Ti ricontatteremo al più presto.</p>
                </CardContent>
              </Card>
            ) : (
              <Card className="rounded-lg">
                <CardContent className="p-6">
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
                        <label className="text-xs font-medium mb-1 block">Nome e Cognome *</label>
                        <input
                          type="text"
                          required
                          value={contactForm.fullName}
                          onChange={(e) => setContactForm(p => ({ ...p, fullName: e.target.value }))}
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                          data-testid="input-contact-fullname"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1 block">Azienda *</label>
                        <input
                          type="text"
                          required
                          value={contactForm.company}
                          onChange={(e) => setContactForm(p => ({ ...p, company: e.target.value }))}
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                          data-testid="input-contact-company"
                        />
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium mb-1 block">Email *</label>
                        <input
                          type="email"
                          required
                          value={contactForm.email}
                          onChange={(e) => setContactForm(p => ({ ...p, email: e.target.value }))}
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                          data-testid="input-contact-email"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1 block">Telefono</label>
                        <input
                          type="tel"
                          value={contactForm.phone}
                          onChange={(e) => setContactForm(p => ({ ...p, phone: e.target.value }))}
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                          data-testid="input-contact-phone"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1 block">Messaggio *</label>
                      <textarea
                        required
                        rows={3}
                        value={contactForm.message}
                        onChange={(e) => setContactForm(p => ({ ...p, message: e.target.value }))}
                        className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                        data-testid="input-contact-message"
                      />
                    </div>
                    <div className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        id="contact-privacy"
                        checked={contactPrivacy}
                        onChange={(e) => setContactPrivacy(e.target.checked)}
                        className="mt-0.5 shrink-0"
                        data-testid="checkbox-contact-privacy"
                      />
                      <label htmlFor="contact-privacy" className="text-[11px] text-muted-foreground leading-relaxed">
                        Acconsento al trattamento dei dati personali ai sensi del GDPR.
                      </label>
                    </div>
                    <Button type="submit" className="w-full" disabled={contactSending} data-testid="button-contact-submit">
                      {contactSending ? "Invio..." : "Invia messaggio"}
                      {!contactSending && <Send className="w-4 h-4 ml-2" />}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <FoolShareLogo size="sm" />
              <Separator orientation="vertical" className="h-4 hidden sm:block" />
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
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
