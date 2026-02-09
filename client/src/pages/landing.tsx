import { useState, useCallback } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FileText, Upload, Check, X, ArrowRight, Zap, Lock, BarChart3, LayoutDashboard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

export default function LandingPage() {
  usePageMeta("FoolShare - Condivisione Documenti Sicura e Professionale", "Condividi documenti PDF, PowerPoint, Excel e Word in modo sicuro con accesso controllato, firma NDA digitale, analytics avanzati e link condivisibili. La piattaforma professionale per aziende e professionisti.");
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

  const handleDrop = useCallback((e: React.DragEvent) => {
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
  }, [toast]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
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
  }, [toast]);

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
    "Firme NDA illimitate",
    "Analytics avanzate",
    "Condivisioni Documenti e Cartelle",
    "Rimozione branding",
    "Setting Avanzati",
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
                <FileText className="w-4 h-4 text-background" />
              </div>
              <span className="font-semibold text-lg tracking-tight">FoolShare</span>
            </Link>
            <div className="flex items-center gap-2">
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
        {/* Hero */}
        <section className="pt-32 pb-20 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border bg-muted/50 text-xs font-medium mb-6">
              <Zap className="w-3 h-3" />
              Condividi documenti in pochi secondi
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.1] mb-5">
              Condividi documenti
              <br />
              <span className="text-muted-foreground">in modo professionale</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-10">
              Carica Documenti e crea Data Room ottieni un link e condividi. 
              Traccia le visualizzazioni e proteggi i tuoi documenti con firma.
            </p>

            {/* Upload Area */}
            <div className="max-w-lg mx-auto">
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                className={`
                  relative rounded-2xl transition-all duration-200
                  ${dragActive 
                    ? "bg-muted ring-2 ring-foreground ring-offset-2 ring-offset-background" 
                    : "bg-muted/40 hover:bg-muted/60"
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
                      <div className="w-14 h-14 rounded-xl bg-background border flex items-center justify-center mx-auto mb-5">
                        <Upload className="w-6 h-6" />
                      </div>
                      <p className="text-base font-medium mb-1.5">
                        Trascina qui il tuo documento
                      </p>
                      <p className="text-sm text-muted-foreground">
                        oppure clicca per selezionare un file
                      </p>
                    </>
                  )}

                  {uploadState === "uploading" && file && (
                    <div className="space-y-5">
                      <div className="w-14 h-14 rounded-xl bg-background border flex items-center justify-center mx-auto animate-pulse">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div>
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
                      <div className="w-14 h-14 rounded-xl bg-foreground flex items-center justify-center mx-auto">
                        <Check className="w-6 h-6 text-background" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">Caricato con successo!</p>
                        <p className="text-xs text-muted-foreground mt-1">Reindirizzamento...</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <p className="text-center text-xs text-muted-foreground mt-4">
                PDF, PowerPoint, Excel, Word • Fino a 50MB
              </p>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-20 px-6 border-t">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-14">
              <h2 className="text-2xl font-semibold mb-3">Come funziona</h2>
              <p className="text-muted-foreground">
                Tre semplici passaggi per condividere i tuoi documenti
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center p-6">
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-xs font-medium text-muted-foreground mb-2">01</div>
                <h3 className="font-medium mb-2">Carica</h3>
                <p className="text-sm text-muted-foreground">
                  Trascina il tuo documento o selezionalo dal dispositivo
                </p>
              </div>
              
              <div className="text-center p-6">
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="text-xs font-medium text-muted-foreground mb-2">02</div>
                <h3 className="font-medium mb-2">Configura</h3>
                <p className="text-sm text-muted-foreground">
                  Imposta visibilità, permessi e richiedi firma NDA
                </p>
              </div>
              
              <div className="text-center p-6">
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div className="text-xs font-medium text-muted-foreground mb-2">03</div>
                <h3 className="font-medium mb-2">Condividi</h3>
                <p className="text-sm text-muted-foreground">
                  Ottieni il link e monitora visualizzazioni e download
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section className="py-20 px-6 bg-muted/30">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-2xl font-semibold mb-3">Prezzi semplici</h2>
              <p className="text-muted-foreground">
                Inizia gratis, passa a Premium quando ne hai bisogno
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {/* Free */}
              <div className="rounded-2xl border bg-background p-7">
                <div className="mb-6">
                  <h3 className="font-medium text-lg">Free</h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-semibold">€0</span>
                    <span className="text-muted-foreground">/mese</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Perfetto per iniziare
                  </p>
                </div>
                <ul className="space-y-3 mb-7">
                  {freeFeatures.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-sm">
                      <Check className="w-4 h-4 text-muted-foreground" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link href={user ? "/dashboard" : "/auth"} className="block">
                  <Button variant="outline" className="w-full" data-testid="button-plan-free">
                    {user ? "Vai alla Dashboard" : "Inizia gratis"}
                  </Button>
                </Link>
              </div>

              {/* Premium */}
              <div className="rounded-2xl bg-foreground text-background p-7 relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="bg-background text-foreground text-xs font-medium px-3 py-1 rounded-full">
                    Consigliato
                  </span>
                </div>
                <div className="mb-6">
                  <h3 className="font-medium text-lg">Premium</h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-semibold">€99</span>
                    <span className="opacity-70">/mese</span>
                  </div>
                  <p className="text-sm opacity-70 mt-2">
                    Per professionisti e team
                  </p>
                </div>
                <ul className="space-y-3 mb-7">
                  {premiumFeatures.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-sm">
                      <Check className="w-4 h-4 opacity-70" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link href={user ? "/settings" : "/auth"} className="block">
                  <Button 
                    variant="secondary" 
                    className="w-full bg-background text-foreground hover:bg-background/90" 
                    data-testid="button-plan-premium"
                  >
                    {user ? "Gestisci Piano" : "Prova Premium"}
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 px-6 border-t">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-2xl font-semibold mb-3">
              Pronto a condividere?
            </h2>
            <p className="text-muted-foreground mb-8">
              Inizia subito, è gratuito. Nessuna carta di credito richiesta.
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

      {/* Footer */}
      <footer className="border-t py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-foreground flex items-center justify-center">
              <FileText className="w-3.5 h-3.5 text-background" />
            </div>
            <span className="font-medium">FoolShare</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} FoolShare. Tutti i diritti riservati.
          </p>
        </div>
      </footer>
    </div>
  );
}
