import { useState, useCallback } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import {
  FileText,
  Upload,
  Check,
  ArrowRight,
  Lock,
  BarChart3,
  LayoutDashboard,
  FolderOpen,
  PenTool,
  Shield,
  Globe,
  Clock,
  ArrowDown,
  Rocket,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

import heroDashboardImg from "../assets/images/hero-dashboard.png";
import featureSecurityImg from "../assets/images/feature-security.png";
import featureAnalyticsImg from "../assets/images/feature-analytics.png";
import featureDataroomImg from "../assets/images/feature-dataroom.png";
import featureNdaImg from "../assets/images/feature-nda.png";
import featureFundraisingImg from "../assets/images/feature-fundraising.png";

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
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "complete">("idle");
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { user } = useAuth();

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      const droppedFile = e.dataTransfer.files?.[0];
      const acceptedTypes = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/msword",
      ];
      const acceptedExts = [".pdf", ".pptx", ".ppt", ".xlsx", ".xls", ".docx", ".doc"];
      const ext = droppedFile?.name?.toLowerCase().match(/\.[^.]+$/)?.[0];
      if (droppedFile && (acceptedTypes.includes(droppedFile.type) || (ext && acceptedExts.includes(ext)))) {
        handleUpload(droppedFile);
      } else {
        toast({
          title: "Formato non valido",
          description: "Formati supportati: PDF, PowerPoint, Excel, Word",
          variant: "destructive",
        });
      }
    },
    [toast]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = e.target.files?.[0];
      if (selectedFile) {
        const acceptedTypes = [
          "application/pdf",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          "application/vnd.ms-powerpoint",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/msword",
        ];
        const acceptedExts = [".pdf", ".pptx", ".ppt", ".xlsx", ".xls", ".docx", ".doc"];
        const ext = selectedFile.name.toLowerCase().match(/\.[^.]+$/)?.[0];
        if (acceptedTypes.includes(selectedFile.type) || (ext && acceptedExts.includes(ext))) {
          handleUpload(selectedFile);
        } else {
          toast({
            title: "Formato non valido",
            description: "Formati supportati: PDF, PowerPoint, Excel, Word",
            variant: "destructive",
          });
        }
      }
    },
    [toast]
  );

  const handleUpload = async (uploadFile: File) => {
    setFile(uploadFile);
    setUploadState("uploading");
    setProgress(10);

    try {
      const urlResponse = await fetch("/api/uploads/request-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: uploadFile.name,
          size: uploadFile.size,
          contentType: uploadFile.type,
        }),
      });

      if (!urlResponse.ok) {
        navigate("/auth");
        return;
      }

      const { uploadURL, objectPath } = await urlResponse.json();
      setProgress(30);

      await fetch(uploadURL, {
        method: "PUT",
        body: uploadFile,
        headers: { "Content-Type": uploadFile.type },
      });

      setProgress(70);

      const title = uploadFile.name.replace(/\.(pdf|pptx?|xlsx?|docx?)$/i, "");
      const saveResponse = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title,
          originalFilename: uploadFile.name,
          objectPath,
          fileSize: uploadFile.size,
          mimeType: uploadFile.type,
        }),
      });

      if (!saveResponse.ok) {
        throw new Error("Impossibile salvare");
      }

      const doc = await saveResponse.json();
      setProgress(100);
      setUploadState("complete");

      toast({ title: "Documento caricato!" });

      setTimeout(() => {
        navigate(`/d/${doc.shareId}`);
      }, 800);
    } catch (error) {
      setUploadState("idle");
      setFile(null);
      toast({
        title: "Accedi per caricare",
        description: "Effettua il login per caricare documenti",
      });
      setTimeout(() => {
        navigate("/auth");
      }, 1500);
    }
  };

  const freeFeatures = [
    "Upload 1 documento",
    "Link condivisibili",
    "Visualizzatore integrato",
    "Statistiche visualizzazioni",
  ];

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

  const trustPoints = [
    { icon: Shield, title: "256-bit Encryption", description: "Crittografia di livello bancario per tutti i dati e i file." },
    { icon: Globe, title: "GDPR Compliant", description: "Piena conformita alle normative europee sulla privacy." },
    { icon: PenTool, title: "Firma Legalmente Vincolante", description: "NDA con valore legale riconosciuto." },
    { icon: Clock, title: "99.9% Uptime", description: "Infrastruttura affidabile, scalabile e sempre disponibile." },
  ];

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between h-16 gap-4">
            <FoolShareLogo size="md" linkTo="/" />

            <div className="hidden md:flex items-center gap-6">
              <button
                onClick={() => scrollToSection("funzionalita")}
                className="text-sm text-muted-foreground transition-colors"
                data-testid="nav-funzionalita"
              >
                Funzionalita
              </button>
              <button
                onClick={() => scrollToSection("prezzi")}
                className="text-sm text-muted-foreground transition-colors"
                data-testid="nav-prezzi"
              >
                Prezzi
              </button>
              <button
                onClick={() => scrollToSection("sicurezza")}
                className="text-sm text-muted-foreground transition-colors"
                data-testid="nav-sicurezza"
              >
                Sicurezza
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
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
                      Inizia gratis
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main>
        <section className="relative pt-36 pb-16 px-6 overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "radial-gradient(ellipse 80% 60% at 50% 0%, hsl(var(--primary) / 0.06), transparent 70%)",
            }}
          />
          <div
            className="absolute top-[30%] left-[10%] w-[400px] h-[400px] rounded-full pointer-events-none"
            style={{
              background: "radial-gradient(circle, hsl(var(--primary) / 0.04), transparent 70%)",
            }}
          />
          <div
            className="absolute top-[20%] right-[5%] w-[300px] h-[300px] rounded-full pointer-events-none"
            style={{
              background: "radial-gradient(circle, hsl(var(--muted-foreground) / 0.03), transparent 70%)",
            }}
          />

          <div className="relative max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border bg-muted/50 text-xs font-medium mb-8">
              <Shield className="w-3.5 h-3.5" />
              Data Room & Fundraising OS per professionisti
            </div>

            <h1
              className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] mb-6"
              style={{ letterSpacing: "-0.03em" }}
            >
              Document Sharing
              <br />
              Data Room & Fundraising
              <br />
              <span className="text-muted-foreground">in un'unica piattaforma</span>
            </h1>

            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              Condividi documenti con NDA digitali e accesso controllato. Crea Project Room
              per gestire il tuo round di investimento con data room dedicata e soft commitment tracking.
            </p>

            <div className="flex items-center justify-center gap-3 flex-wrap mb-10">
              <Link href={user ? "/dashboard" : "/auth"}>
                <Button size="lg" data-testid="button-cta-hero">
                  Inizia gratis
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="lg"
                onClick={() => scrollToSection("funzionalita")}
                data-testid="button-scopri"
              >
                Scopri di piu
                <ArrowDown className="w-4 h-4 ml-2" />
              </Button>
            </div>

            <div className="flex items-center justify-center gap-6 flex-wrap text-sm text-muted-foreground mb-16">
              <span className="flex items-center gap-1.5" data-testid="text-trust-1">
                <Check className="w-4 h-4" />
                Nessuna carta di credito
              </span>
              <span className="flex items-center gap-1.5" data-testid="text-trust-2">
                <Check className="w-4 h-4" />
                Setup in 30 secondi
              </span>
              <span className="flex items-center gap-1.5" data-testid="text-trust-3">
                <Check className="w-4 h-4" />
                GDPR compliant
              </span>
            </div>
          </div>

          <div className="relative max-w-5xl mx-auto">
            <div className="rounded-md border bg-card/80 backdrop-blur-sm p-2 sm:p-3">
              <img
                src={heroDashboardImg}
                alt="FoolShare Dashboard - Condivisione documenti professionale"
                className="w-full rounded-md"
                data-testid="img-hero-dashboard"
              />
            </div>
            <div
              className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-[80%] h-16 rounded-full pointer-events-none"
              style={{
                background: "radial-gradient(ellipse, hsl(var(--primary) / 0.08), transparent 70%)",
                filter: "blur(20px)",
              }}
            />
          </div>
        </section>

        <section id="upload" className="py-20 px-6">
          <div className="max-w-xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-semibold mb-2" style={{ letterSpacing: "-0.02em" }}>
                Carica il tuo primo documento
              </h2>
              <p className="text-muted-foreground text-sm">
                Trascina un file o clicca per selezionarlo dal tuo dispositivo
              </p>
            </div>
            <Card className="rounded-md">
              <CardContent className="p-0">
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`
                    relative rounded-md transition-all duration-200
                    ${
                      dragActive
                        ? "bg-muted ring-2 ring-foreground ring-offset-2 ring-offset-background"
                        : "bg-muted/40"
                    }
                    ${uploadState !== "idle" ? "pointer-events-none" : "cursor-pointer"}
                  `}
                >
                  <div className="p-10">
                    {uploadState === "idle" && (
                      <>
                        <input
                          type="file"
                          accept=".pdf,.pptx,.ppt,.xlsx,.xls,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
                          onChange={handleFileSelect}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          data-testid="input-file-upload-hero"
                        />
                        <div className="w-14 h-14 rounded-md bg-background border flex items-center justify-center mx-auto mb-5">
                          <Upload className="w-6 h-6" />
                        </div>
                        <p className="text-base font-medium mb-1.5 text-center">Trascina qui il tuo documento</p>
                        <p className="text-sm text-muted-foreground text-center">
                          oppure clicca per selezionare un file
                        </p>
                      </>
                    )}

                    {uploadState === "uploading" && file && (
                      <div className="space-y-5">
                        <div className="w-14 h-14 rounded-md bg-background border flex items-center justify-center mx-auto animate-pulse">
                          <FileText className="w-6 h-6" />
                        </div>
                        <div className="text-center">
                          <p className="font-medium text-sm truncate max-w-xs mx-auto">{file.name}</p>
                          <p className="text-xs text-muted-foreground mt-1.5">Caricamento in corso...</p>
                        </div>
                        <div className="max-w-xs mx-auto">
                          <Progress value={progress} className="h-1.5" />
                        </div>
                      </div>
                    )}

                    {uploadState === "complete" && file && (
                      <div className="space-y-4">
                        <div className="w-14 h-14 rounded-md bg-foreground flex items-center justify-center mx-auto">
                          <Check className="w-6 h-6 text-background" />
                        </div>
                        <div className="text-center">
                          <p className="font-medium text-sm">Caricato con successo!</p>
                          <p className="text-xs text-muted-foreground mt-1">Reindirizzamento...</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            <p className="text-center text-xs text-muted-foreground mt-4">
              PDF, PowerPoint, Excel, Word - Fino a 50MB
            </p>
          </div>
        </section>

        <section id="funzionalita" className="py-28 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-20">
              <Badge variant="secondary" className="mb-4">
                Funzionalita
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
                Tutto cio di cui hai bisogno
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Strumenti professionali per condividere documenti, proteggere informazioni sensibili e gestire il tuo fundraising in modo strutturato.
              </p>
            </div>

            <div className="space-y-24">
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div>
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Condivisione Sicura
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Proteggi i tuoi documenti con NDA digitali, firme elettroniche e accesso controllato.
                    Ogni file viene condiviso con un link unico e tracciabile, accessibile solo agli utenti autorizzati.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Link protetti con password
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Accesso limitato per email
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Blocco download e copia
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Condivisione documenti sicura
                    </li>
                  </ul>
                </div>
                <div className="rounded-md border bg-card/50 p-3">
                  <img
                    src={featureSecurityImg}
                    alt="Condivisione documenti sicura"
                    className="w-full rounded-md"
                    data-testid="img-feature-security"
                  />
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div className="order-2 lg:order-1 rounded-md border bg-card/50 p-3">
                  <img
                    src={featureAnalyticsImg}
                    alt="Analytics avanzati per documenti"
                    className="w-full rounded-md"
                    data-testid="img-feature-analytics"
                  />
                </div>
                <div className="order-1 lg:order-2">
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Analytics Avanzati
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Monitora chi visualizza i tuoi documenti, per quanto tempo e da dove.
                    Ottieni insight strategici per ottimizzare presentazioni e fundraising.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Visualizzazioni in tempo reale
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Grafici giornalieri e settimanali
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Geolocalizzazione visitatori
                    </li>
                  </ul>
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div>
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <FolderOpen className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Data Room Professionale
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Organizza i tuoi documenti in cartelle strutturate con permessi granulari.
                    Perfetto per due diligence, investor relations e partnership.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Cartelle con link dedicati
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Permessi per cartella
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Organizzazione con tag
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Data room per documentazione aziendale
                    </li>
                  </ul>
                </div>
                <div className="rounded-md border bg-card/50 p-3">
                  <img
                    src={featureDataroomImg}
                    alt="Data room per organizzazione documenti"
                    className="w-full rounded-md"
                    data-testid="img-feature-dataroom"
                  />
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div className="order-2 lg:order-1 rounded-md border bg-card/50 p-3">
                  <img
                    src={featureNdaImg}
                    alt="Firma NDA digitale legalmente vincolante"
                    className="w-full rounded-md"
                    data-testid="img-feature-nda"
                  />
                </div>
                <div className="order-1 lg:order-2">
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <PenTool className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Firma NDA Digitale
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Richiedi la firma di NDA legalmente vincolanti prima dell'accesso ai documenti.
                    Template standard IT/EN incluso o caricamento di NDA personalizzati.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Template NDA bilingue incluso
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Caricamento NDA personalizzato
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Firma elettronica certificata
                    </li>
                  </ul>
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div>
                  <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center mb-5">
                    <Rocket className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold mb-3" style={{ letterSpacing: "-0.01em" }}>
                    Project Room & Fundraising
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-6">
                    Apri una Project Room dedicata, presenta la tua startup e gestisci il fundraising in modo professionale.
                    Trasforma la condivisione documentale in uno strumento operativo per raccogliere capitali.
                  </p>
                  <ul className="space-y-2.5">
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Pagina progetto personalizzata
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Data Room integrata
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Accesso controllato per investitori
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Raccolta soft commitment
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Tracking dei ticket
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Barra di avanzamento verso il target
                    </li>
                    <li className="flex items-center gap-2.5 text-sm text-muted-foreground">
                      <Check className="w-4 h-4 shrink-0" />
                      Investitori visibili o anonimi
                    </li>
                  </ul>
                </div>
                <div className="rounded-md border bg-card/50 p-3">
                  <img
                    src={featureFundraisingImg}
                    alt="Project Room e Fundraising OS"
                    className="w-full rounded-md"
                    data-testid="img-feature-fundraising"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-28 px-6 bg-muted/20">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
                Come funziona
              </h2>
              <p className="text-lg text-muted-foreground">Tre semplici passaggi per condividere i tuoi documenti</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8 relative">
              <div className="hidden md:block absolute top-10 left-[20%] right-[20%] h-px bg-border" />

              <div className="text-center relative">
                <div className="w-12 h-12 rounded-full bg-foreground text-background flex items-center justify-center mx-auto mb-5 text-sm font-semibold relative z-10">
                  1
                </div>
                <h3 className="font-semibold mb-2">Carica</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Trascina il tuo documento o selezionalo dal dispositivo
                </p>
              </div>

              <div className="text-center relative">
                <div className="w-12 h-12 rounded-full bg-foreground text-background flex items-center justify-center mx-auto mb-5 text-sm font-semibold relative z-10">
                  2
                </div>
                <h3 className="font-semibold mb-2">Configura</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Imposta visibilita, permessi e richiedi firma NDA
                </p>
              </div>

              <div className="text-center relative">
                <div className="w-12 h-12 rounded-full bg-foreground text-background flex items-center justify-center mx-auto mb-5 text-sm font-semibold relative z-10">
                  3
                </div>
                <h3 className="font-semibold mb-2">Condividi</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Ottieni il link e monitora visualizzazioni e download
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="sicurezza" className="py-28 px-6">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4">
                Sicurezza
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
                Progettato per professionisti
                <br />
                <span className="text-muted-foreground">e aziende</span>
              </h2>
              <p className="text-lg text-muted-foreground max-w-xl mx-auto">
                Sicurezza di livello enterprise per la protezione dei tuoi documenti piu sensibili.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trustPoints.map((point, index) => {
                const Icon = point.icon;
                return (
                  <Card key={index} className="rounded-md text-center">
                    <CardContent className="p-6">
                      <div className="w-11 h-11 rounded-md bg-muted flex items-center justify-center mx-auto mb-4">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="font-semibold text-sm mb-1.5">{point.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{point.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="mt-16">
              <div className="text-center mb-10">
                <Badge variant="secondary" className="mb-4">Tecnologia Brevettata</Badge>
                <h2 className="text-3xl sm:text-4xl font-bold mb-3" style={{ letterSpacing: "-0.02em" }}>
                  Sicurezza senza compromessi
                </h2>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                  FoolShare e l'ecosistema Fragmentalis: la prima piattaforma al mondo basata sulla Polverizzazione del Dato.
                </p>
              </div>

              <Card className="rounded-md overflow-visible">
                <CardContent className="p-8 sm:p-10">
                  <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-5">
                        <div className="w-12 h-12 rounded-md bg-foreground flex items-center justify-center">
                          <Shield className="w-6 h-6 text-background" />
                        </div>
                        <div>
                          <h3 className="font-bold text-xl leading-tight">Powered by Fragmentalis</h3>
                          <p className="text-xs text-muted-foreground font-medium">Data Pulverization — Brevettata in Italia, Europa e USA</p>
                        </div>
                      </div>
                      <p className="text-muted-foreground leading-relaxed mb-4">
                        FoolShare e costruita sulla tecnologia proprietaria <strong className="text-foreground">Fragmentalis Data Pulverization</strong>:{" "}
                        un sistema brevettato che <strong className="text-foreground">polverizza i dati</strong> in frammenti crittografati distribuiti su nodi indipendenti.
                      </p>
                      <p className="text-muted-foreground leading-relaxed mb-6">
                        Nessun singolo nodo contiene informazioni utilizzabili. Anche in caso di violazione totale, e{" "}
                        <strong className="text-foreground">matematicamente impossibile</strong> ricostruire i dati originali. Non e una promessa: e fisica e matematica.
                      </p>
                      <ul className="space-y-3 mb-6">
                        <li className="flex items-center gap-2.5 text-sm">
                          <div className="w-5 h-5 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                          <span className="text-muted-foreground"><strong className="text-foreground">Brevetto italiano, europeo e statunitense</strong></span>
                        </li>
                        <li className="flex items-center gap-2.5 text-sm">
                          <div className="w-5 h-5 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                          <span className="text-muted-foreground">Nessun server centrale — nessun single point of failure</span>
                        </li>
                        <li className="flex items-center gap-2.5 text-sm">
                          <div className="w-5 h-5 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                          <span className="text-muted-foreground">Zero possibilita di ricostruzione dei dati — by design</span>
                        </li>
                        <li className="flex items-center gap-2.5 text-sm">
                          <div className="w-5 h-5 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                          <span className="text-muted-foreground">Architettura distribuita e resiliente al 100%</span>
                        </li>
                      </ul>
                      <a
                        href="https://fragmentalis.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4"
                        data-testid="link-fragmentalis"
                      >
                        Scopri Fragmentalis
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <div className="lg:w-[380px] shrink-0 space-y-4">
                      <div className="rounded-md bg-muted/50 p-6">
                        <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                          WhatsApp, Telegram, Signal? I loro server centrali sono un{" "}
                          <strong className="text-foreground">punto unico di vulnerabilita</strong>.
                        </p>
                        <p className="font-bold text-sm">
                          FoolShare + Fragmentalis = sicurezza distribuita brevettata.
                        </p>
                      </div>
                      <div className="rounded-md border bg-card p-6">
                        <div className="flex items-center gap-2 mb-3">
                          <Lock className="w-4 h-4" />
                          <span className="font-bold text-sm">IT</span>
                          <span className="text-xs text-muted-foreground">/</span>
                          <span className="font-bold text-sm">EU</span>
                          <span className="text-xs text-muted-foreground">/</span>
                          <span className="font-bold text-sm">USA</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          La tecnologia di Polverizzazione del Dato e protetta da brevetti concessi in Italia, Europa e Stati Uniti d'America.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-md overflow-visible mt-6">
                <CardContent className="p-8 sm:p-10">
                  <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-5">
                        <div className="w-12 h-12 rounded-md bg-foreground flex items-center justify-center">
                          <Lock className="w-6 h-6 text-background" />
                        </div>
                        <div>
                          <h3 className="font-bold text-xl leading-tight">StreamSafer</h3>
                          <p className="text-xs text-muted-foreground font-medium">Il Comunicatore Aziendale Sicuro</p>
                        </div>
                      </div>
                      <p className="text-muted-foreground leading-relaxed mb-4">
                        <strong className="text-foreground">StreamSafer</strong> e il mobile communicator aziendale progettato per le comunicazioni sicure
                        di ultima generazione. Basato sulla stessa architettura brevettata di Fragmentalis.
                      </p>
                      <p className="text-muted-foreground leading-relaxed mb-6">
                        Resistente al <strong className="text-foreground">99% dei data leak e attacchi hacker</strong>, con crittografia{" "}
                        <strong className="text-foreground">Quantum Resistant</strong>: pronto per le minacce di oggi e del futuro post-quantistico.
                      </p>
                      <ul className="space-y-3 mb-6">
                        <li className="flex items-center gap-2.5 text-sm">
                          <div className="w-5 h-5 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                          <span className="text-muted-foreground"><strong className="text-foreground">Quantum Resistant</strong> — crittografia post-quantistica</span>
                        </li>
                        <li className="flex items-center gap-2.5 text-sm">
                          <div className="w-5 h-5 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                          <span className="text-muted-foreground">Resistente al 99% di data leak e attacchi hacker</span>
                        </li>
                        <li className="flex items-center gap-2.5 text-sm">
                          <div className="w-5 h-5 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                          <span className="text-muted-foreground">Comunicazioni aziendali end-to-end sicure</span>
                        </li>
                        <li className="flex items-center gap-2.5 text-sm">
                          <div className="w-5 h-5 rounded-full bg-foreground/10 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                          <span className="text-muted-foreground">Polverizzazione del Dato su architettura distribuita</span>
                        </li>
                      </ul>
                    </div>
                    <div className="lg:w-[380px] shrink-0">
                      <div className="rounded-md overflow-hidden border">
                        <iframe
                          src="https://www.youtube.com/embed/NPKMP_7GWTc"
                          title="StreamSafer — Comunicatore Aziendale Sicuro"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full aspect-video"
                          data-testid="video-streamsafer"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-3 text-center">
                        Guarda StreamSafer in azione
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section id="prezzi" className="py-28 px-6 bg-muted/20">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4">
                Prezzi
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
                Prezzi semplici e trasparenti
              </h2>
              <p className="text-lg text-muted-foreground">
                Inizia gratis, scegli il piano adatto a te.
              </p>
              <p className="text-lg font-semibold mt-2">
                Provalo Subito — 3 GG Gratis
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              <Card className="rounded-md">
                <CardContent className="p-7">
                  <div className="mb-6">
                    <h3 className="font-semibold text-lg">Free</h3>
                    <div className="mt-2 flex items-baseline gap-1 flex-wrap">
                      <span className="text-4xl font-bold">€0</span>
                      <span className="text-muted-foreground">/mese</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">Perfetto per iniziare</p>
                    <p className="text-xs text-muted-foreground mt-1">4 funzionalita</p>
                  </div>
                  <ul className="space-y-3 mb-7">
                    {freeFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm">
                        <Check className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/dashboard" : "/auth"} className="block">
                    <Button variant="outline" className="w-full" data-testid="button-plan-free">
                      {user ? "Vai alla Dashboard" : "Inizia gratis"}
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card className="rounded-md">
                <CardContent className="p-7">
                  <div className="mb-6">
                    <h3 className="font-semibold text-lg">Premium</h3>
                    <div className="mt-2 flex items-baseline gap-1 flex-wrap">
                      <span className="text-4xl font-bold">€99</span>
                      <span className="text-muted-foreground">/mese</span>
                    </div>
                    <p className="text-xs font-medium mt-1">3 giorni di prova gratuita</p>
                    <p className="text-sm text-muted-foreground mt-2">Per professionisti</p>
                    <p className="text-xs text-muted-foreground mt-1">Data Room completa</p>
                  </div>
                  <ul className="space-y-3 mb-7">
                    {premiumFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm">
                        <Check className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/settings" : "/auth"} className="block">
                    <Button className="w-full" data-testid="button-plan-premium">
                      {user ? "Gestisci Piano" : "Prova gratis 3 giorni"}
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card className="rounded-md ring-2 ring-foreground relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge variant="default">Consigliato</Badge>
                </div>
                <CardContent className="p-7">
                  <div className="mb-6">
                    <h3 className="font-semibold text-lg">Project Room</h3>
                    <div className="mt-2 flex items-baseline gap-1 flex-wrap">
                      <span className="text-4xl font-bold">€199</span>
                      <span className="text-muted-foreground">/mese</span>
                    </div>
                    <p className="text-xs font-medium mt-1">3 giorni di prova gratuita</p>
                    <p className="text-sm text-muted-foreground mt-2">Per startup e fundraising</p>
                    <p className="text-xs text-muted-foreground mt-1">Data Room + Fundraising OS</p>
                  </div>
                  <ul className="space-y-3 mb-7">
                    {projectRoomFeatures.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-sm">
                        <Check className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={user ? "/settings" : "/auth"} className="block">
                    <Button className="w-full" data-testid="button-plan-project-room">
                      {user ? "Gestisci Piano" : "Prova gratis 3 giorni"}
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="relative py-32 px-6 overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "radial-gradient(ellipse 60% 50% at 50% 50%, hsl(var(--primary) / 0.04), transparent 70%)",
            }}
          />
          <div className="relative max-w-3xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4" style={{ letterSpacing: "-0.02em" }}>
              Pronto a condividere
              <br />
              <span className="text-muted-foreground">in modo professionale?</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
              Inizia subito, e gratuito. Nessuna carta di credito richiesta.
            </p>
            <Link href={user ? "/dashboard" : "/auth"}>
              <Button size="lg" data-testid="button-cta-bottom">
                {user ? "Vai alla Dashboard" : "Inizia gratis"}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div className="col-span-2 md:col-span-1">
              <div className="mb-4">
                <FoolShareLogo size="sm" />
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                La piattaforma professionale per la condivisione sicura di documenti.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">Prodotto</h4>
              <ul className="space-y-2">
                <li>
                  <button
                    onClick={() => scrollToSection("funzionalita")}
                    className="text-sm text-muted-foreground transition-colors"
                    data-testid="footer-link-funzionalita"
                  >
                    Funzionalita
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => scrollToSection("prezzi")}
                    className="text-sm text-muted-foreground transition-colors"
                    data-testid="footer-link-prezzi"
                  >
                    Prezzi
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => scrollToSection("sicurezza")}
                    className="text-sm text-muted-foreground transition-colors"
                    data-testid="footer-link-sicurezza"
                  >
                    Sicurezza
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">Legale</h4>
              <ul className="space-y-2">
                <li>
                  <span className="text-sm text-muted-foreground">Privacy</span>
                </li>
                <li>
                  <span className="text-sm text-muted-foreground">Termini</span>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">Supporto</h4>
              <ul className="space-y-2">
                <li>
                  <span className="text-sm text-muted-foreground">Contatti</span>
                </li>
                <li>
                  <span className="text-sm text-muted-foreground">FAQ</span>
                </li>
              </ul>
            </div>
          </div>

          <Separator className="mb-8" />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} FoolShare. Tutti i diritti riservati.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
