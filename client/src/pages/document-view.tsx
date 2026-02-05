import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Download, ArrowLeft, Copy, Eye, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Document } from "@shared/schema";

export default function DocumentViewPage() {
  const [match, params] = useRoute("/d/:shareId");
  const shareId = params?.shareId;
  const { toast } = useToast();
  const [ndaAccepted, setNdaAccepted] = useState(false);
  const [ndaToken, setNdaToken] = useState<string | null>(null);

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

  const acceptNdaMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/documents/accept-nda/${shareId}`);
      return res.json();
    },
    onSuccess: (data) => {
      setNdaToken(data.token);
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile accettare i termini",
        variant: "destructive",
      });
    },
  });

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link copiato" });
  };

  const handleDownload = () => {
    if (document) {
      const url = document.requiresNda && ndaToken
        ? `/api/documents/download/${shareId}?token=${ndaToken}`
        : `/api/documents/download/${shareId}`;
      window.open(url, "_blank");
    }
  };

  const handleAcceptNda = () => {
    if (ndaAccepted) {
      acceptNdaMutation.mutate();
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

  // Show NDA acceptance screen if required and not yet accepted
  if (document.requiresNda && !ndaToken) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <FileText className="w-5 h-5" />
                <span className="font-medium">FoolShare</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
          <div className="w-full max-w-lg">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
                <Shield className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-medium mb-2">{document.title}</h1>
              <p className="text-sm text-muted-foreground">
                Per visualizzare questo documento devi accettare i seguenti termini
              </p>
            </div>

            <div className="border rounded-lg p-4 mb-6">
              <h3 className="font-medium text-sm mb-3">Accordo di riservatezza (NDA)</h3>
              <div className="text-xs text-muted-foreground whitespace-pre-wrap max-h-48 overflow-y-auto">
                {document.ndaText || "Questo documento è confidenziale. Accettando, ti impegni a non divulgare, copiare o distribuire il suo contenuto."}
              </div>
            </div>

            <div className="flex items-start gap-3 mb-6">
              <Checkbox
                id="accept-nda"
                checked={ndaAccepted}
                onCheckedChange={(checked) => setNdaAccepted(checked === true)}
                data-testid="checkbox-accept-nda"
              />
              <label htmlFor="accept-nda" className="text-sm cursor-pointer">
                Ho letto e accetto i termini dell'accordo di riservatezza
              </label>
            </div>

            <div className="flex gap-3">
              <Link href="/" className="flex-1">
                <Button variant="outline" className="w-full" size="sm">
                  Annulla
                </Button>
              </Link>
              <Button
                onClick={handleAcceptNda}
                disabled={!ndaAccepted || acceptNdaMutation.isPending}
                className="flex-1"
                size="sm"
                data-testid="button-accept-nda"
              >
                {acceptNdaMutation.isPending ? "Accettando..." : "Accetta e visualizza"}
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Build PDF URL with token if NDA was accepted
  const pdfUrl = document.requiresNda && ndaToken
    ? `/api/documents/view/${shareId}?token=${ndaToken}`
    : `/api/documents/view/${shareId}`;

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
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {document.viewCount}
                  </span>
                  {document.requiresNda && (
                    <span className="flex items-center gap-1">
                      <Shield className="w-3 h-3" />
                      NDA
                    </span>
                  )}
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
