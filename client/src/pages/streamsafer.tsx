import { useState } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Shield,
  Lock,
  Smartphone,
  Check,
  ArrowRight,
  Building2,
  Scale,
  Landmark,
  Rocket,
  Loader2,
  Send,
  Puzzle,
  Eye,
  Server,
} from "lucide-react";
import { Link } from "wouter";
import fragmentalisHeroImg from "../assets/images/fragmentalis-hero.png";

export default function StreamSaferPage() {
  usePageMeta("StreamSafer — Comunicatore Aziendale Sicuro | FoolShare", "Comunicazioni aziendali quantum-resistant. Polverizzazione del Dato brevettata.");
  const { toast } = useToast();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [privacy, setPrivacy] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!privacy) {
      toast({ title: "Errore", description: "Devi accettare la privacy policy.", variant: "destructive" });
      return;
    }
    setSending(true);
    const form = e.currentTarget;
    const data = {
      fullName: (form.elements.namedItem("fullName") as HTMLInputElement).value,
      company: (form.elements.namedItem("company") as HTMLInputElement).value,
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      phone: (form.elements.namedItem("phone") as HTMLInputElement).value || undefined,
      message: (form.elements.namedItem("message") as HTMLTextAreaElement).value,
      privacy: true,
    };
    try {
      await apiRequest("POST", "/api/contact", data);
      setSent(true);
      toast({ title: "Inviato", description: "La tua richiesta e stata inviata. Ti risponderemo entro 24h." });
    } catch {
      toast({ title: "Errore", description: "Impossibile inviare il messaggio. Riprova.", variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const features = [
    { icon: Shield, title: "Quantum-Resistant", desc: "Crittografia avanzata resistente ai futuri attacchi quantistici." },
    { icon: Puzzle, title: "Data Pulverization", desc: "I dati vengono polverizzati e distribuiti su nodi separati." },
    { icon: Eye, title: "Zero Metadata", desc: "Nessuna profilazione. Nessuna tracciabilita." },
    { icon: Building2, title: "Enterprise Governance", desc: "Controlli centralizzati per compliance e policy aziendali." },
    { icon: Smartphone, title: "Mobile-First", desc: "Pensato per top manager e team critici." },
    { icon: Server, title: "FoolShare Integration", desc: "Data Room, Document Vault, Secure Sharing, NDA & Signatures." },
  ];

  const useCases = [
    "Chat sicure tra board e management",
    "Comunicazioni riservate per operazioni M&A",
    "Scambio documenti sensibili",
    "Coordinamento investitori",
    "Comunicazione legale protetta",
    "Gestione crisi e incident response",
  ];

  const audiences = [
    { icon: Building2, title: "Enterprise & Corporate", desc: "Top management, legal, compliance, security." },
    { icon: Rocket, title: "Scaleup & VC", desc: "Founder, investor relations, fundraising." },
    { icon: Scale, title: "Legal & Advisory", desc: "Studi, consulenti, advisor strategici." },
    { icon: Landmark, title: "Financial & Regulated", desc: "Finanza, insurance, public sector." },
  ];

  const comparisons = [
    { traditional: "Server centralizzati", streamsafer: "Decentralizzato" },
    { traditional: "Crittografia classica", streamsafer: "Quantum-resistant" },
    { traditional: "Metadati tracciabili", streamsafer: "Zero metadata" },
    { traditional: "Rischio breach", streamsafer: "Data-proof" },
    { traditional: "Cloud-dependent", streamsafer: "Architecture-driven" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <Link href="/">
            <FoolShareLogo size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button size="sm" asChild>
              <a href="#contatti">Richiedi Demo</a>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <img src={fragmentalisHeroImg} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.92) 100%)" }} />
        <div className="relative max-w-6xl mx-auto px-6 py-20 sm:py-28">
          <div className="flex flex-col lg:flex-row gap-10 lg:gap-16 items-center">
            <div className="flex-1 text-center lg:text-left">
              <Badge className="mb-5 no-default-hover-elevate no-default-active-elevate" style={{ background: "rgba(59,130,246,0.2)", color: "#93c5fd", border: "1px solid rgba(59,130,246,0.3)" }}>
                Powered by Fragmentalis
              </Badge>
              <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4" style={{ letterSpacing: "-0.03em" }}>
                StreamSafer
              </h1>
              <p className="text-lg text-white/70 mb-2">The Secure Mobile Communicator for Enterprise Teams</p>
              <p className="text-white/50 leading-relaxed max-w-lg mb-8">
                Comunicazioni aziendali quantum-resistant, decentralizzate e data-proof. Per board, management, legal, M&A e team strategici.
              </p>
              <div className="flex flex-wrap gap-3 justify-center lg:justify-start">
                <Button size="lg" asChild>
                  <a href="#contatti">Richiedi una Demo</a>
                </Button>
                <Button size="lg" variant="outline" className="border-white/20 text-white" style={{ background: "rgba(255,255,255,0.08)" }} asChild>
                  <a href="#video">Guarda il Video</a>
                </Button>
                <Button size="lg" variant="outline" className="border-white/20 text-white" style={{ background: "rgba(255,255,255,0.08)" }} asChild>
                  <a href="https://fragmentalis.com" target="_blank" rel="noopener noreferrer" data-testid="link-visita-fragmentalis">Visita il sito</a>
                </Button>
              </div>
            </div>
            <div className="w-full lg:w-[420px] shrink-0">
              <div className="rounded-md overflow-hidden border border-white/10" id="video">
                <iframe
                  src="https://www.youtube.com/embed/NPKMP_7GWTc"
                  title="StreamSafer"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full aspect-video"
                  data-testid="video-streamsafer-hero"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>Key Features</h2>
            <p className="text-muted-foreground">Sicurezza strutturale. Non aggiunta.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <Card key={f.title} className="rounded-md overflow-visible">
                <CardContent className="p-6">
                  <f.icon className="w-5 h-5 mb-3 text-muted-foreground" />
                  <h3 className="font-semibold mb-1.5">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col lg:flex-row gap-12 items-start">
            <div className="flex-1">
              <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>
                Powered by Fragmentalis
              </h2>
              <p className="text-sm text-muted-foreground font-medium mb-4">Patented Data Pulverization — IT / EU / USA</p>
              <p className="text-muted-foreground leading-relaxed mb-6">
                Ogni messaggio viene frammentato, crittografato e distribuito. Ricostruito solo sul device autorizzato. Nessun server possiede il dato completo. Nessun attacco puo ricostruirlo.
              </p>
              <h3 className="font-semibold mb-3">Use Cases</h3>
              <ul className="space-y-2">
                {useCases.map((uc) => (
                  <li key={uc} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    {uc}
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:w-[400px] shrink-0">
              <Card className="rounded-md overflow-visible">
                <CardContent className="p-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-4 font-medium text-muted-foreground">App Tradizionali</th>
                        <th className="text-left p-4 font-semibold">StreamSafer</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisons.map((c, i) => (
                        <tr key={i} className={i < comparisons.length - 1 ? "border-b" : ""}>
                          <td className="p-4 text-muted-foreground">{c.traditional}</td>
                          <td className="p-4 font-medium">{c.streamsafer}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>Per chi e StreamSafer</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {audiences.map((a) => (
              <Card key={a.title} className="rounded-md overflow-visible text-center">
                <CardContent className="p-6">
                  <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center mx-auto mb-3">
                    <a.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-sm mb-1">{a.title}</h3>
                  <p className="text-xs text-muted-foreground">{a.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>
            Disponibile come
          </h2>
          <div className="flex flex-wrap gap-3 justify-center mt-6">
            <Badge variant="secondary" className="text-sm py-1.5 px-4">Add-on FoolShare</Badge>
            <Badge variant="secondary" className="text-sm py-1.5 px-4">White-label Enterprise</Badge>
            <Badge variant="secondary" className="text-sm py-1.5 px-4">Custom Deployment</Badge>
            <Badge variant="secondary" className="text-sm py-1.5 px-4">On-prem / Hybrid</Badge>
          </div>
        </div>
      </section>

      <section id="contatti" className="py-20 px-6">
        <div className="max-w-xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>
              Vuoi StreamSafer nella tua azienda?
            </h2>
            <p className="text-muted-foreground">
              Richiedi una demo o un'offerta enterprise. Ti rispondiamo entro 24h.
            </p>
          </div>

          {sent ? (
            <Card className="rounded-md overflow-visible">
              <CardContent className="p-10 text-center">
                <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
                  <Check className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-bold text-lg mb-2">Messaggio Inviato</h3>
                <p className="text-muted-foreground text-sm">Ti risponderemo entro 24 ore lavorative.</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="rounded-md overflow-visible">
              <CardContent className="p-6 sm:p-8">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="fullName">Nome completo *</Label>
                    <Input id="fullName" name="fullName" required data-testid="input-fullname" className="mt-1.5" />
                  </div>
                  <div>
                    <Label htmlFor="company">Azienda *</Label>
                    <Input id="company" name="company" required data-testid="input-company" className="mt-1.5" />
                  </div>
                  <div>
                    <Label htmlFor="email">Email aziendale *</Label>
                    <Input id="email" name="email" type="email" required data-testid="input-email" className="mt-1.5" />
                  </div>
                  <div>
                    <Label htmlFor="phone">Telefono (opzionale)</Label>
                    <Input id="phone" name="phone" type="tel" data-testid="input-phone" className="mt-1.5" />
                  </div>
                  <div>
                    <Label htmlFor="message">Messaggio *</Label>
                    <Textarea id="message" name="message" required rows={4} data-testid="input-message" className="mt-1.5" />
                  </div>
                  <div className="flex items-start gap-2.5 pt-1">
                    <Checkbox
                      id="privacy"
                      checked={privacy}
                      onCheckedChange={(v) => setPrivacy(v === true)}
                      data-testid="checkbox-privacy"
                    />
                    <Label htmlFor="privacy" className="text-sm text-muted-foreground leading-relaxed cursor-pointer">
                      Accetto la privacy policy e il trattamento dei dati personali.
                    </Label>
                  </div>
                  <Button type="submit" className="w-full" disabled={sending || !privacy} data-testid="button-send-contact">
                    {sending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                    Invia Richiesta
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      <footer className="border-t py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <FoolShareLogo size="sm" />
          <p className="text-xs text-muted-foreground">Secure Communication. Re-engineered.</p>
        </div>
      </footer>
    </div>
  );
}
