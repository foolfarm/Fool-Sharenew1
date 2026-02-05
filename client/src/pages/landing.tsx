import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FileText, Upload, Check, X, Share2, Shield, Eye, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";

export default function LandingPage() {
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "complete">("idle");
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();
  const [, navigate] = useLocation();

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
    if (droppedFile && droppedFile.type === "application/pdf") {
      handleUpload(droppedFile);
    } else {
      toast({
        title: "Formato non valido",
        description: "Carica solo file PDF",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type === "application/pdf") {
        handleUpload(selectedFile);
      } else {
        toast({
          title: "Formato non valido",
          description: "Carica solo file PDF",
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
      // Request upload URL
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
        // User not logged in, redirect to login
        window.location.href = "/api/login";
        return;
      }

      const { uploadURL, objectPath } = await urlResponse.json();
      setProgress(30);

      // Upload file
      await fetch(uploadURL, {
        method: "PUT",
        body: uploadFile,
        headers: { "Content-Type": uploadFile.type },
      });

      setProgress(70);

      // Save document
      const title = uploadFile.name.replace(/\.pdf$/i, "");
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

      // Redirect to document view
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
        window.location.href = "/api/login";
      }, 1500);
    }
  };

  const freeFeatures = [
    { text: "Upload PDF illimitati", included: true },
    { text: "Link condivisibili", included: true },
    { text: "Visualizzatore integrato", included: true },
    { text: "Statistiche visualizzazioni", included: true },
    { text: "Download conteggio", included: true },
    { text: "Max 4 firme NDA/mese", included: true },
    { text: "Analytics avanzate", included: false },
    { text: "Dominio personalizzato", included: false },
    { text: "Rimozione branding", included: false },
  ];

  const premiumFeatures = [
    { text: "Upload PDF illimitati", included: true },
    { text: "Link condivisibili", included: true },
    { text: "Visualizzatore integrato", included: true },
    { text: "Statistiche visualizzazioni", included: true },
    { text: "Download conteggio", included: true },
    { text: "Firme NDA illimitate", included: true },
    { text: "Analytics avanzate", included: true },
    { text: "Dominio personalizzato", included: true },
    { text: "Rimozione branding", included: true },
  ];

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <FileText className="w-5 h-5" />
              <span className="font-medium">FoolShare</span>
            </Link>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <a href="/api/login">
                <Button variant="ghost" size="sm" data-testid="button-login">
                  Accedi
                </Button>
              </a>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-14">
        <section className="py-16 px-6">
          <div className="max-w-2xl mx-auto text-center mb-8">
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight mb-4">
              Condividi PDF online
            </h1>
            <p className="text-muted-foreground">
              Carica, condividi e visualizza documenti PDF. Gratis.
            </p>
          </div>

          <div className="max-w-xl mx-auto">
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`
                relative border-2 border-dashed rounded-lg p-12 text-center transition-all
                ${dragActive 
                  ? "border-foreground bg-muted/50" 
                  : "border-muted-foreground/30 hover:border-muted-foreground/50 hover:bg-muted/30"
                }
                ${uploadState !== "idle" ? "pointer-events-none" : "cursor-pointer"}
              `}
            >
              {uploadState === "idle" && (
                <>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileSelect}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    data-testid="input-file-upload-hero"
                  />
                  <div className="w-16 h-16 rounded-full border-2 border-dashed flex items-center justify-center mx-auto mb-4">
                    <Upload className="w-7 h-7 text-muted-foreground" />
                  </div>
                  <p className="text-lg font-medium mb-2">
                    Trascina qui il tuo PDF
                  </p>
                  <p className="text-sm text-muted-foreground mb-4">
                    oppure clicca per selezionare
                  </p>
                  <Button variant="outline" size="sm" className="pointer-events-none">
                    Seleziona file
                  </Button>
                </>
              )}

              {uploadState === "uploading" && file && (
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-medium text-sm truncate max-w-xs mx-auto">{file.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">Caricamento in corso...</p>
                  </div>
                  <div className="max-w-xs mx-auto">
                    <Progress value={progress} className="h-1" />
                  </div>
                </div>
              )}

              {uploadState === "complete" && file && (
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-full bg-foreground flex items-center justify-center mx-auto">
                    <Check className="w-5 h-5 text-background" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">Caricato!</p>
                    <p className="text-xs text-muted-foreground mt-1">Reindirizzamento...</p>
                  </div>
                </div>
              )}
            </div>

            <p className="text-center text-xs text-muted-foreground mt-4">
              Supporta file PDF fino a 50MB
            </p>
          </div>
        </section>

        <section className="py-16 px-6 border-t">
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-4 gap-8">
              <div className="text-center">
                <div className="w-10 h-10 rounded-full border flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-4 h-4" />
                </div>
                <h3 className="font-medium text-sm mb-1">Carica</h3>
                <p className="text-xs text-muted-foreground">
                  Trascina il PDF
                </p>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full border flex items-center justify-center mx-auto mb-3">
                  <Share2 className="w-4 h-4" />
                </div>
                <h3 className="font-medium text-sm mb-1">Condividi</h3>
                <p className="text-xs text-muted-foreground">
                  Ottieni il link
                </p>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full border flex items-center justify-center mx-auto mb-3">
                  <Shield className="w-4 h-4" />
                </div>
                <h3 className="font-medium text-sm mb-1">Firma NDA</h3>
                <p className="text-xs text-muted-foreground">
                  Proteggi i documenti
                </p>
              </div>
              <div className="text-center">
                <div className="w-10 h-10 rounded-full border flex items-center justify-center mx-auto mb-3">
                  <Eye className="w-4 h-4" />
                </div>
                <h3 className="font-medium text-sm mb-1">Visualizza</h3>
                <p className="text-xs text-muted-foreground">
                  Senza registrazione
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 px-6 border-t bg-muted/30">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-xl font-medium mb-2">Piani e Prezzi</h2>
              <p className="text-sm text-muted-foreground">
                Scegli il piano adatto alle tue esigenze
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
              <div className="border rounded-lg p-6 bg-background">
                <div className="mb-5">
                  <h3 className="font-medium">Free</h3>
                  <div className="mt-1">
                    <span className="text-2xl font-medium">€0</span>
                    <span className="text-sm text-muted-foreground">/mese</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Per uso personale
                  </p>
                </div>
                <ul className="space-y-2 mb-5">
                  {freeFeatures.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs">
                      {feature.included ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-muted-foreground/40" />
                      )}
                      <span className={feature.included ? "" : "text-muted-foreground/40"}>
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>
                <a href="/api/login">
                  <Button variant="outline" size="sm" className="w-full" data-testid="button-plan-free">
                    Inizia gratis
                  </Button>
                </a>
              </div>

              <div className="border rounded-lg p-6 bg-background relative">
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2">
                  <span className="bg-foreground text-background text-[10px] px-2.5 py-0.5 rounded-full">
                    Consigliato
                  </span>
                </div>
                <div className="mb-5">
                  <h3 className="font-medium">Premium</h3>
                  <div className="mt-1">
                    <span className="text-2xl font-medium">€19,90</span>
                    <span className="text-sm text-muted-foreground">/mese</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Per professionisti
                  </p>
                </div>
                <ul className="space-y-2 mb-5">
                  {premiumFeatures.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs">
                      <Check className="w-3.5 h-3.5" />
                      <span>{feature.text}</span>
                    </li>
                  ))}
                </ul>
                <a href="/api/login">
                  <Button size="sm" className="w-full" data-testid="button-plan-premium">
                    Prova Premium
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-6 px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="w-4 h-4" />
            <span>FoolShare</span>
          </div>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()}
          </p>
        </div>
      </footer>
    </div>
  );
}
