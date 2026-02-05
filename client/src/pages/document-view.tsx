import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Download, ArrowLeft, Share2, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Document } from "@shared/schema";

export default function DocumentViewPage() {
  const [match, params] = useRoute("/d/:shareId");
  const shareId = params?.shareId;
  const { toast } = useToast();

  const { data: document, isLoading, error } = useQuery<Document>({
    queryKey: ["/api/documents/share", shareId],
    queryFn: async () => {
      const res = await fetch(`/api/documents/share/${shareId}`);
      if (!res.ok) {
        throw new Error("Document not found");
      }
      return res.json();
    },
    enabled: !!shareId,
  });

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link copiato negli appunti" });
  };

  const handleDownload = () => {
    if (document) {
      window.open(`/api/documents/download/${shareId}`, "_blank");
    }
  };

  if (!match) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/80 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16 gap-4">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        </header>
        <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
          <Skeleton className="w-full max-w-4xl h-[80vh] mx-4" />
        </div>
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center px-4">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-serif font-bold mb-2">Documento non trovato</h1>
          <p className="text-muted-foreground mb-6">
            Il documento che stai cercando non esiste o è stato rimosso.
          </p>
          <Link href="/">
            <Button>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Torna alla home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const pdfUrl = `/api/documents/view/${shareId}`;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/">
                <Button size="icon" variant="ghost" data-testid="button-back">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FileText className="w-4 h-4 text-primary" />
              </div>
              <div className="min-w-0">
                <h1 className="font-medium truncate" data-testid="text-document-title">
                  {document.title}
                </h1>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Eye className="w-3 h-3" />
                  <span>{document.viewCount} visualizzazioni</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={handleCopyLink}
                data-testid="button-share"
              >
                <Share2 className="w-4 h-4" />
              </Button>
              <Button onClick={handleDownload} data-testid="button-download">
                <Download className="w-4 h-4 mr-2" />
                <span className="hidden sm:inline">Scarica</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <div className="flex-1 bg-muted/30">
          <iframe
            src={pdfUrl}
            className="w-full h-full min-h-[calc(100vh-4rem)]"
            title={document.title}
            data-testid="iframe-pdf-viewer"
          />
        </div>
      </main>

      <footer className="border-t py-4 px-4 bg-background">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-primary flex items-center justify-center">
              <FileText className="w-3 h-3 text-primary-foreground" />
            </div>
            <span className="font-serif font-bold text-xs">FoolShare</span>
          </div>
          <p className="text-muted-foreground text-xs">
            Condividi documenti in modo professionale
          </p>
        </div>
      </footer>
    </div>
  );
}
