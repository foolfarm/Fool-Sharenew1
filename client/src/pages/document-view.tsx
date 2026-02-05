import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Download, ArrowLeft, Copy, Eye } from "lucide-react";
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
    toast({ title: "Link copiato" });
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
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        </header>
        <div className="flex items-center justify-center h-[calc(100vh-3.5rem)]">
          <Skeleton className="w-full max-w-4xl h-[80vh] mx-4" />
        </div>
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center px-4">
          <div className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto mb-4">
            <FileText className="w-5 h-5 text-muted-foreground" />
          </div>
          <h1 className="text-lg font-medium mb-2">Documento non trovato</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Il documento potrebbe essere stato rimosso
          </p>
          <Link href="/">
            <Button size="sm">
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
      <header className="border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/">
                <Button size="icon" variant="ghost" className="h-8 w-8" data-testid="button-back">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <div className="min-w-0">
                <h1 className="font-medium text-sm truncate" data-testid="text-document-title">
                  {document.title}
                </h1>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Eye className="w-3 h-3" />
                  <span>{document.viewCount}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={handleCopyLink}
                data-testid="button-share"
              >
                <Copy className="w-4 h-4" />
              </Button>
              <Button size="sm" onClick={handleDownload} data-testid="button-download">
                <Download className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Scarica</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 bg-muted/30">
        <iframe
          src={pdfUrl}
          className="w-full h-full min-h-[calc(100vh-3.5rem)]"
          title={document.title}
          data-testid="iframe-pdf-viewer"
        />
      </main>
    </div>
  );
}
