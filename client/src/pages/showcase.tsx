import { useState } from "react";
import { useRoute, Link } from "wouter";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  ArrowLeft,
  ArrowRight,
  Target,
  TrendingUp,
  Users,
  Briefcase,
  Globe,
  Calendar,
  Building2,
  FileText,
  Lock,
  Check,
  BarChart3,
  Lightbulb,
  Rocket,
  HandCoins,
  ShieldCheck,
  KeyRound,
} from "lucide-react";

interface ShowcaseProject {
  slug: string;
  name: string;
  oneLiner: string;
  accessMode: "free" | "nda" | "password";
  password?: string;
  ndaText?: string;
  sector: string;
  stage: string;
  status: string;
  website: string;
  registrationDate: string;
  currency: string;
  targetRaise: number;
  currentRaise: number;
  instrument: string;
  valuation: string;
  minTicket: string;
  maxTicket: string;
  teamLead: string;
  highlights: string[];
  problem: string;
  solution: string;
  businessModel: string;
  market: string;
  traction: string;
  useOfFunds: { label: string; pct: number }[];
  kpis: { label: string; value: string }[];
  team: { name: string; role: string; experience: string }[];
  commitments: { name: string; amount: number; status: string }[];
  documents: { title: string; gated: boolean }[];
}

const showcaseProjects: ShowcaseProject[] = [
  {
    slug: "velo-energia",
    name: "Vèlo Energia",
    oneLiner: "Micro-turbine eoliche urbane per condomini e PMI",
    accessMode: "password",
    password: "velo2025",
    sector: "CleanTech / Energy",
    stage: "Seed",
    status: "active",
    website: "veloenergia.it",
    registrationDate: "2024-03-15",
    currency: "EUR",
    targetRaise: 1500000,
    currentRaise: 920000,
    instrument: "SAFE",
    valuation: "€6M pre-money",
    minTicket: "€25.000",
    maxTicket: "€200.000",
    teamLead: "Ing. Marco Bianchi",
    highlights: ["Brevetto EU concesso", "12 installazioni pilota", "LOI da 3 utility"],
    problem: "Le PMI e i condomini italiani pagano bollette energetiche sempre più alte, ma non hanno accesso a soluzioni di energia rinnovabile su scala ridotta. I pannelli solari richiedono ampi spazi e le soluzioni eoliche tradizionali sono troppo grandi e rumorose per contesti urbani.",
    solution: "Vèlo Energia ha sviluppato micro-turbine eoliche verticali brevettate, silenziose (< 35dB), compatte (1.2m x 0.8m) e installabili su tetti, balconi e facciate. Ogni unità genera fino a 2.5 kW con venti da 3 m/s, coprendo fino al 40% del fabbisogno energetico di un appartamento medio.",
    businessModel: "Modello B2B2C: vendita diretta alle amministrazioni condominiali e PMI con contratti di manutenzione annuali (margine 72%). Canale indiretto tramite installatori certificati (rete di 45 partner). Revenue ricorrente da monitoring SaaS (€29/mese per unità).",
    market: "TAM €4.2B (micro-eolico europeo), SAM €890M (Italia + DACH), SOM €120M (primi 5 anni). Mercato in crescita del 18% CAGR trainato da incentivi EU Green Deal e caro-energia.",
    traction: "12 installazioni pilota completate a Milano e Torino. 3 LOI firmate con utility regionali (A2A, Iren, Hera). Pipeline commerciale di €2.8M. Revenue run-rate €180K. Partnership con Politecnico di Milano per R&D.",
    useOfFunds: [
      { label: "R&D e certificazioni", pct: 35 },
      { label: "Produzione e supply chain", pct: 25 },
      { label: "Sales & Marketing", pct: 20 },
      { label: "Team hiring", pct: 15 },
      { label: "Working capital", pct: 5 },
    ],
    kpis: [
      { label: "Revenue Run-Rate", value: "€180K" },
      { label: "Installazioni", value: "12" },
      { label: "Pipeline", value: "€2.8M" },
      { label: "Partner installatori", value: "45" },
      { label: "Efficienza turbina", value: "38%" },
      { label: "Payback cliente", value: "4.2 anni" },
    ],
    team: [
      { name: "Marco Bianchi", role: "CEO & Co-founder", experience: "15 anni in Enel Green Power, ex Head of Innovation" },
      { name: "Giulia Rossi", role: "CTO & Co-founder", experience: "PhD Ingegneria Energetica PoliMi, 8 brevetti" },
      { name: "Andrea Conti", role: "COO", experience: "Ex McKinsey, 10 anni operations industriali" },
      { name: "Sara Marchetti", role: "Head of Sales", experience: "Ex Siemens Energy, key account B2B" },
    ],
    commitments: [
      { name: "CDP Venture Capital", amount: 300000, status: "soft_committed" },
      { name: "Investitore Anonimo", amount: 200000, status: "confirmed" },
      { name: "Italian Angels for Growth", amount: 150000, status: "soft_committed" },
      { name: "Investitore Anonimo", amount: 120000, status: "interested" },
      { name: "Investitore Anonimo", amount: 150000, status: "soft_committed" },
    ],
    documents: [
      { title: "Pitch Deck - Vèlo Energia 2025", gated: true },
      { title: "Financial Model 5Y", gated: true },
      { title: "Brevetto EU - Certificato", gated: true },
      { title: "Executive Summary", gated: false },
      { title: "Report Installazioni Pilota", gated: true },
    ],
  },
  {
    slug: "payroll-ai",
    name: "Payroll AI",
    oneLiner: "Automazione buste paga con AI per commercialisti",
    accessMode: "free",
    sector: "FinTech / HR Tech",
    stage: "Pre-Seed",
    status: "active",
    website: "payrollai.it",
    registrationDate: "2024-09-01",
    currency: "EUR",
    targetRaise: 800000,
    currentRaise: 340000,
    instrument: "Equity",
    valuation: "€3.2M pre-money",
    minTicket: "€10.000",
    maxTicket: "€100.000",
    teamLead: "Dott.ssa Elena Ferraro",
    highlights: ["45 studi commercialisti attivi", "€8K MRR", "Crescita 22% MoM"],
    problem: "I commercialisti italiani gestiscono manualmente centinaia di buste paga ogni mese, con processi ripetitivi e ad alto rischio di errore. Il 68% degli studi sotto i 10 dipendenti usa ancora Excel o software legacy degli anni 2000. Ogni errore costa in media €450 tra sanzioni e correzioni.",
    solution: "Payroll AI automatizza l'intero ciclo paghe con intelligenza artificiale: importazione automatica presenze, calcolo contributi e imposte in tempo reale, generazione CU e F24, e anomaly detection che segnala errori prima dell'invio. Riduce il tempo di elaborazione del 75% e gli errori del 94%.",
    businessModel: "SaaS B2B con pricing per cedolino (€1.20/cedolino). Abbonamento base €149/mese per studio (fino a 200 cedolini). Piano Enterprise per studi associati. Margine lordo 85%. LTV/CAC ratio 8.2x.",
    market: "TAM €1.8B (payroll software Europa meridionale), SAM €420M (Italia), SOM €45M (primi 5 anni, studi < 20 dipendenti). 200.000 studi commercialisti in Italia, penetrazione digitale al 32%.",
    traction: "45 studi commercialisti paganti, 12.000 cedolini/mese processati. MRR €8K con crescita 22% MoM. NPS 72. Churn mensile 1.8%. Partnership con Ordine Commercialisti di Milano per distribuzione.",
    useOfFunds: [
      { label: "Sviluppo prodotto & AI", pct: 40 },
      { label: "Sales & Marketing", pct: 30 },
      { label: "Team engineering", pct: 20 },
      { label: "Legal & compliance", pct: 10 },
    ],
    kpis: [
      { label: "MRR", value: "€8K" },
      { label: "Studi attivi", value: "45" },
      { label: "Cedolini/mese", value: "12K" },
      { label: "Crescita MoM", value: "22%" },
      { label: "NPS", value: "72" },
      { label: "Churn", value: "1.8%" },
    ],
    team: [
      { name: "Elena Ferraro", role: "CEO & Co-founder", experience: "8 anni in Deloitte Consulting, specializzazione HR Tech" },
      { name: "Matteo Riva", role: "CTO & Co-founder", experience: "Ex Google, ML Engineer, 12 anni AI/NLP" },
      { name: "Francesca Gallo", role: "Head of Product", experience: "Ex Zucchetti, product manager payroll software" },
    ],
    commitments: [
      { name: "Primo Ventures", amount: 150000, status: "confirmed" },
      { name: "Investitore Anonimo", amount: 80000, status: "soft_committed" },
      { name: "Investitore Anonimo", amount: 60000, status: "interested" },
      { name: "Investitore Anonimo", amount: 50000, status: "soft_committed" },
    ],
    documents: [
      { title: "Pitch Deck - Payroll AI", gated: true },
      { title: "Financial Projections", gated: true },
      { title: "Product Demo Video", gated: false },
      { title: "Market Analysis Report", gated: true },
    ],
  },
  {
    slug: "farmchain",
    name: "FarmChain",
    oneLiner: "Tracciabilità blockchain per la filiera agroalimentare DOP",
    accessMode: "nda",
    ndaText: "Il sottoscritto (\"Parte Ricevente\") si impegna a mantenere strettamente riservate tutte le informazioni, i dati, i documenti e il materiale (\"Informazioni Riservate\") relativi al progetto FarmChain e alla sua tecnologia proprietaria di tracciabilità blockchain per la filiera agroalimentare DOP.\n\nLa Parte Ricevente si impegna a:\n1. Non divulgare le Informazioni Riservate a terzi senza il preventivo consenso scritto della Parte Divulgante.\n2. Utilizzare le Informazioni Riservate esclusivamente ai fini della valutazione dell'opportunità di investimento.\n3. Adottare tutte le misure ragionevoli per proteggere la riservatezza delle Informazioni Riservate.\n4. Restituire o distruggere tutte le Informazioni Riservate su richiesta della Parte Divulgante.\n\nQuesto accordo è regolato dalla legge italiana e ha una durata di 24 mesi dalla data di accettazione.",
    sector: "AgriTech / Blockchain",
    stage: "Seed",
    status: "active",
    website: "farmchain.io",
    registrationDate: "2024-06-20",
    currency: "EUR",
    targetRaise: 2000000,
    currentRaise: 1450000,
    instrument: "Convertible Note",
    valuation: "€8M cap",
    minTicket: "€25.000",
    maxTicket: "€250.000",
    teamLead: "Dott. Luca Moretti",
    highlights: ["Partnership con Coldiretti", "3 consorzi DOP integrati", "Revenue €180K ARR"],
    problem: "La contraffazione nel settore agroalimentare italiano DOP/IGP vale €3.2B annui. I consumatori non possono verificare l'autenticità dei prodotti, i consorzi di tutela faticano a tracciare la filiera, e i produttori onesti perdono margine a causa della concorrenza sleale.",
    solution: "FarmChain offre una piattaforma blockchain per la tracciabilità completa della filiera DOP: dal campo alla tavola. Ogni passaggio viene registrato su ledger immutabile con QR code NFC-enabled sui prodotti. Il consumatore scansiona e vede l'intera storia del prodotto, con certificazioni verificate on-chain.",
    businessModel: "SaaS B2B per consorzi e produttori (€500-2000/mese per produttore). Revenue share su certificazioni premium (€0.02/QR scan). Licensing tecnologia a GDO per private label. Margine lordo 78%.",
    market: "TAM €2.8B (agritech traceability globale), SAM €650M (Europa DOP/IGP), SOM €80M (Italia, primi 5 anni). 850 prodotti DOP/IGP italiani, 180.000 produttori nella filiera.",
    traction: "3 consorzi DOP integrati (Parmigiano, Prosciutto di Parma, Mozzarella di Bufala). 120 produttori attivi sulla piattaforma. ARR €180K. 2.3M QR scansionati in 12 mesi. Partnership strategica con Coldiretti. Pilota con Esselunga per tracciabilità in-store.",
    useOfFunds: [
      { label: "Sviluppo piattaforma", pct: 30 },
      { label: "Espansione commerciale", pct: 25 },
      { label: "Partnership & BD", pct: 20 },
      { label: "Team & operations", pct: 15 },
      { label: "Compliance & legal", pct: 10 },
    ],
    kpis: [
      { label: "ARR", value: "€180K" },
      { label: "Produttori attivi", value: "120" },
      { label: "Consorzi DOP", value: "3" },
      { label: "QR scansionati", value: "2.3M" },
      { label: "Crescita ARR YoY", value: "240%" },
      { label: "Retention", value: "96%" },
    ],
    team: [
      { name: "Luca Moretti", role: "CEO & Co-founder", experience: "10 anni IBM Blockchain, ex Solution Architect" },
      { name: "Chiara Baldi", role: "CTO & Co-founder", experience: "PhD Computer Science UniBO, esperta DLT" },
      { name: "Giovanni Piras", role: "Head of Partnerships", experience: "Ex Coldiretti, 15 anni agribusiness" },
      { name: "Marta Colombo", role: "Head of Product", experience: "Ex SAP, supply chain management" },
    ],
    commitments: [
      { name: "P101 Ventures", amount: 400000, status: "confirmed" },
      { name: "Investitore Anonimo", amount: 300000, status: "soft_committed" },
      { name: "Investitore Anonimo", amount: 250000, status: "confirmed" },
      { name: "LVenture Group", amount: 200000, status: "soft_committed" },
      { name: "Investitore Anonimo", amount: 150000, status: "interested" },
      { name: "Investitore Anonimo", amount: 150000, status: "soft_committed" },
    ],
    documents: [
      { title: "Pitch Deck - FarmChain", gated: true },
      { title: "Technical Whitepaper", gated: true },
      { title: "Financial Model 5Y", gated: true },
      { title: "Partnership Agreements", gated: true },
      { title: "Executive Summary", gated: false },
      { title: "Case Study - Parmigiano Reggiano", gated: false },
    ],
  },
];

function getStatusBadge(status: string) {
  switch (status) {
    case "active":
      return <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">active</Badge>;
    case "closed":
      return <Badge variant="secondary" className="bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20">closed</Badge>;
    case "funded":
      return <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20">funded</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

function getCommitmentBadge(status: string) {
  switch (status) {
    case "confirmed":
      return <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">confirmed</Badge>;
    case "soft_committed":
      return <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20">soft committed</Badge>;
    case "interested":
      return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">interested</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

function formatEur(amount: number): string {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
}

export default function ShowcasePage() {
  const [, params] = useRoute("/showcase/:slug");
  const slug = params?.slug;
  const project = showcaseProjects.find(p => p.slug === slug);
  const [unlocked, setUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [ndaAccepted, setNdaAccepted] = useState(false);

  usePageMeta(
    project ? `${project.name} - Fundraising | FoolShare` : "Progetto | FoolShare",
    project?.oneLiner || "Showcase project on FoolShare"
  );

  if (!project) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">Progetto non trovato</h1>
          <p className="text-muted-foreground">Il progetto richiesto non esiste.</p>
          <Link href="/">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Torna alla home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const needsGate = project.accessMode !== "free" && !unlocked;

  const handlePasswordSubmit = () => {
    if (passwordInput === project.password) {
      setUnlocked(true);
      setPasswordError("");
    } else {
      setPasswordError("Password non corretta. Riprova.");
    }
  };

  const handleNdaAccept = () => {
    if (ndaAccepted) {
      setUnlocked(true);
    }
  };

  const progressPct = Math.round((project.currentRaise / project.targetRaise) * 100);
  const totalCommitted = project.commitments.reduce((sum, c) => sum + c.amount, 0);

  const navBar = (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex items-center justify-between h-14 gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <FoolShareLogo size="sm" linkTo="/" />
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/dashboard">
              <Button size="sm" variant="outline" data-testid="button-showcase-dashboard">
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );

  if (needsGate && project.accessMode === "password") {
    return (
      <div className="min-h-screen bg-background">
        {navBar}
        <div className="flex items-center justify-center min-h-[80vh] px-6">
          <Card className="w-full max-w-md rounded-md">
            <CardContent className="p-8 space-y-6">
              <div className="text-center space-y-2">
                <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                  <KeyRound className="w-6 h-6 text-muted-foreground" />
                </div>
                <h2 className="text-xl font-bold" data-testid="text-gate-title">{project.name}</h2>
                <p className="text-sm text-muted-foreground">
                  Questo progetto è protetto da password. Inserisci la password per accedere.
                </p>
              </div>
              <div className="space-y-3">
                <Input
                  type="password"
                  placeholder="Inserisci password"
                  value={passwordInput}
                  onChange={(e) => { setPasswordInput(e.target.value); setPasswordError(""); }}
                  onKeyDown={(e) => { if (e.key === "Enter") handlePasswordSubmit(); }}
                  data-testid="input-gate-password"
                />
                {passwordError && (
                  <p className="text-sm text-destructive" data-testid="text-gate-error">{passwordError}</p>
                )}
                <Button className="w-full" onClick={handlePasswordSubmit} data-testid="button-gate-submit">
                  <Lock className="w-4 h-4 mr-2" />
                  Accedi
                </Button>
              </div>
              <div className="text-center">
                <Link href="/">
                  <Button variant="ghost" size="sm">
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Torna alla home
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (needsGate && project.accessMode === "nda") {
    return (
      <div className="min-h-screen bg-background">
        {navBar}
        <div className="flex items-center justify-center min-h-[80vh] px-6">
          <Card className="w-full max-w-lg rounded-md">
            <CardContent className="p-8 space-y-6">
              <div className="text-center space-y-2">
                <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                  <ShieldCheck className="w-6 h-6 text-muted-foreground" />
                </div>
                <h2 className="text-xl font-bold" data-testid="text-nda-title">{project.name}</h2>
                <p className="text-sm text-muted-foreground">
                  Per accedere a questo progetto è necessario accettare l'accordo di riservatezza (NDA).
                </p>
              </div>
              <div className="bg-muted/50 rounded-md p-4 max-h-64 overflow-y-auto">
                <h4 className="font-semibold text-sm mb-3">Accordo di Non Divulgazione (NDA)</h4>
                <p className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed" data-testid="text-nda-content">
                  {project.ndaText}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Checkbox
                  id="nda-accept"
                  checked={ndaAccepted}
                  onCheckedChange={(checked) => setNdaAccepted(checked === true)}
                  data-testid="checkbox-nda-accept"
                />
                <label htmlFor="nda-accept" className="text-sm text-muted-foreground cursor-pointer leading-snug">
                  Dichiaro di aver letto e di accettare integralmente l'accordo di riservatezza (NDA) sopra riportato.
                </label>
              </div>
              <Button className="w-full" onClick={handleNdaAccept} disabled={!ndaAccepted} data-testid="button-nda-submit">
                <ShieldCheck className="w-4 h-4 mr-2" />
                Accetta e accedi
              </Button>
              <div className="text-center">
                <Link href="/">
                  <Button variant="ghost" size="sm">
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Torna alla home
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {navBar}

      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" size="sm" data-testid="button-back-home">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Torna alla home
            </Button>
          </Link>
        </div>

        <div className="flex items-start justify-between gap-4 mb-2 flex-wrap">
          <div>
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <h1 className="text-3xl font-bold" style={{ letterSpacing: "-0.02em" }} data-testid="text-showcase-name">
                {project.name}
              </h1>
              {getStatusBadge(project.status)}
            </div>
            <p className="text-lg text-muted-foreground" data-testid="text-showcase-oneliner">{project.oneLiner}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 mt-4 mb-8 text-sm text-muted-foreground flex-wrap">
          <span className="flex items-center gap-1.5"><Briefcase className="w-4 h-4" />{project.sector}</span>
          <span className="flex items-center gap-1.5"><TrendingUp className="w-4 h-4" />{project.stage}</span>
          <span className="flex items-center gap-1.5"><Globe className="w-4 h-4" />{project.website}</span>
          <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" />{project.registrationDate}</span>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="rounded-md">
              <CardContent className="p-6 space-y-6">
                <div>
                  <h3 className="font-semibold text-base mb-2 flex items-center gap-2"><Lightbulb className="w-4 h-4" /> Problema</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{project.problem}</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold text-base mb-2 flex items-center gap-2"><Rocket className="w-4 h-4" /> Soluzione</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{project.solution}</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold text-base mb-2 flex items-center gap-2"><Building2 className="w-4 h-4" /> Business Model</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{project.businessModel}</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold text-base mb-2 flex items-center gap-2"><BarChart3 className="w-4 h-4" /> Mercato</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{project.market}</p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold text-base mb-2 flex items-center gap-2"><Target className="w-4 h-4" /> Traction</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{project.traction}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-md">
              <CardContent className="p-6">
                <h3 className="font-semibold text-base mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4" /> KPIs</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {project.kpis.map((kpi, i) => (
                    <div key={i} className="p-3 rounded-md bg-muted/50" data-testid={`kpi-${i}`}>
                      <p className="text-xs text-muted-foreground mb-1">{kpi.label}</p>
                      <p className="text-lg font-semibold">{kpi.value}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-md">
              <CardContent className="p-6">
                <h3 className="font-semibold text-base mb-4 flex items-center gap-2"><Users className="w-4 h-4" /> Team</h3>
                <div className="space-y-4">
                  {project.team.map((member, i) => (
                    <div key={i} className="flex items-start gap-3" data-testid={`team-member-${i}`}>
                      <Avatar className="h-10 w-10 shrink-0">
                        <AvatarFallback className="text-xs">
                          {member.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{member.name}</p>
                        <p className="text-xs text-muted-foreground">{member.role}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{member.experience}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-md">
              <CardContent className="p-6">
                <h3 className="font-semibold text-base mb-4 flex items-center gap-2"><FileText className="w-4 h-4" /> Documenti</h3>
                <div className="space-y-2">
                  {project.documents.map((doc, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 p-3 rounded-md bg-muted/30 flex-wrap" data-testid={`doc-${i}`}>
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="text-sm">{doc.title}</span>
                      </div>
                      {doc.gated ? (
                        <Badge variant="secondary" className="text-[10px] no-default-hover-elevate no-default-active-elevate">
                          <Lock className="w-3 h-3 mr-1" />
                          NDA Required
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 no-default-hover-elevate no-default-active-elevate">
                          Pubblico
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="rounded-md">
              <CardContent className="p-6 space-y-4">
                <h3 className="font-semibold text-base flex items-center gap-2"><HandCoins className="w-4 h-4" /> Fundraising</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-sm flex-wrap">
                    <span className="text-muted-foreground">Raccolti</span>
                    <span className="font-semibold">{formatEur(project.currentRaise)}</span>
                  </div>
                  <Progress value={progressPct} className="h-2.5" />
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground flex-wrap">
                    <span>{progressPct}% dell'obiettivo</span>
                    <span>Target: {formatEur(project.targetRaise)}</span>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-muted-foreground">Strumento</span>
                    <span className="font-medium">{project.instrument}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-muted-foreground">Valutazione</span>
                    <span className="font-medium">{project.valuation}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-muted-foreground">Ticket min</span>
                    <span className="font-medium">{project.minTicket}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-muted-foreground">Ticket max</span>
                    <span className="font-medium">{project.maxTicket}</span>
                  </div>
                </div>
                <Separator />
                <Button className="w-full" disabled data-testid="button-showcase-commit">
                  <HandCoins className="w-4 h-4 mr-2" />
                  Progetto demo
                </Button>
              </CardContent>
            </Card>

            <Card className="rounded-md">
              <CardContent className="p-6">
                <h3 className="font-semibold text-base mb-4 flex items-center gap-2"><HandCoins className="w-4 h-4" /> Use of Funds</h3>
                <div className="space-y-3">
                  {project.useOfFunds.map((item, i) => (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-sm flex-wrap">
                        <span className="text-muted-foreground">{item.label}</span>
                        <span className="font-medium">{item.pct}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-1.5">
                        <div className="bg-primary h-1.5 rounded-full" style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-md">
              <CardContent className="p-6">
                <h3 className="font-semibold text-base mb-1 flex items-center gap-2"><TrendingUp className="w-4 h-4" /> Commitments</h3>
                <p className="text-xs text-muted-foreground mb-4">
                  {project.commitments.length} investitori - Totale: {formatEur(totalCommitted)}
                </p>
                <div className="space-y-2">
                  {project.commitments.map((c, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 text-sm flex-wrap" data-testid={`commitment-${i}`}>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7 shrink-0">
                          <AvatarFallback className="text-[10px]">
                            {c.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{c.name}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium">{formatEur(c.amount)}</span>
                        {getCommitmentBadge(c.status)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-12 text-center py-10 border-t">
          <h3 className="text-xl font-semibold mb-2" style={{ letterSpacing: "-0.01em" }}>
            Vuoi creare la tua Project Room?
          </h3>
          <p className="text-muted-foreground text-sm mb-5">
            Gestisci il tuo round di investimento con data room sicura e soft commitment tracking.
          </p>
          <Link href="/project-rooms/new">
            <Button size="lg" data-testid="button-showcase-cta">
              Crea Project Room
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
