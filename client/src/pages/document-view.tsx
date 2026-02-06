import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Download, ArrowLeft, Copy, Eye, Shield, Lock, Mail, PenTool } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { SignatureModal } from "@/components/SignatureModal";
import type { Document } from "@shared/schema";

export default function DocumentViewPage() {
  usePageMeta("Visualizza Documento | FoolShare", "Visualizza il documento condiviso in modo sicuro.");
  const [match, params] = useRoute("/d/:shareId");
  const shareId = params?.shareId;
  const { toast } = useToast();
  const [ndaAccepted, setNdaAccepted] = useState(false);
  const [ndaToken, setNdaToken] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);
  const [signerEmail, setSignerEmail] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleOverlayWheel = useCallback((e: React.WheelEvent) => {
    try {
      iframeRef.current?.contentWindow?.scrollBy(0, e.deltaY);
    } catch {
    }
  }, []);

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
        title: "Error",
        description: "Unable to accept terms",
        variant: "destructive",
      });
    },
  });

  const verifyPasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/documents/verify-password/${shareId}`, { password });
      return res.json();
    },
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      toast({ title: "Access granted" });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Invalid password",
        variant: "destructive",
      });
    },
  });

  const verifyEmailMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/documents/verify-email/${shareId}`, { email });
      return res.json();
    },
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      toast({ title: "Access granted" });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Your email is not authorized to view this document",
        variant: "destructive",
      });
    },
  });

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link copied" });
  };

  const handleDownload = () => {
    if (document && document.allowDownload) {
      let url = `/api/documents/download/${shareId}`;
      const params = new URLSearchParams();
      if (accessToken) params.set("accessToken", accessToken);
      if (ndaToken) params.set("token", ndaToken);
      if (signerEmail) params.set("signerEmail", signerEmail);
      if (params.toString()) url += `?${params.toString()}`;
      window.open(url, "_blank");
    }
  };

  const handlePrint = () => {
    if (document && document.allowPrint) {
      window.print();
    }
  };

  const handleAcceptNda = () => {
    if (ndaAccepted) {
      acceptNdaMutation.mutate();
    }
  };

  // Disable context menu and keyboard shortcuts if copying not allowed
  // This hook must be before any early returns to satisfy React's rules of hooks
  useEffect(() => {
    if (!document?.allowCopying) {
      const handleContextMenu = (e: MouseEvent) => e.preventDefault();
      const handleKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && (e.key === "c" || e.key === "p")) {
          e.preventDefault();
        }
      };
      window.addEventListener("contextmenu", handleContextMenu);
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("contextmenu", handleContextMenu);
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [document?.allowCopying]);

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
          <h1 className="text-lg font-medium mb-2">Document not found</h1>
          <p className="text-sm text-muted-foreground mb-6">
            The document may have been removed or the link is invalid
          </p>
          <Link href="/">
            <Button size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Show password entry screen for private visibility
  if (document.visibility === "private" && !accessToken) {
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
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-medium mb-2">{document.title}</h1>
              <p className="text-sm text-muted-foreground">
                This document is password protected
              </p>
            </div>

            <div className="space-y-4">
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && verifyPasswordMutation.mutate()}
                data-testid="input-password"
              />
              <div className="flex gap-3">
                <Link href="/" className="flex-1">
                  <Button variant="outline" className="w-full" size="sm">
                    Cancel
                  </Button>
                </Link>
                <Button
                  onClick={() => verifyPasswordMutation.mutate()}
                  disabled={!password || verifyPasswordMutation.isPending}
                  className="flex-1"
                  size="sm"
                  data-testid="button-verify-password"
                >
                  {verifyPasswordMutation.isPending ? "Verifying..." : "Access"}
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Show email verification screen for limited visibility
  if (document.visibility === "limited" && !accessToken) {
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
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-medium mb-2">{document.title}</h1>
              <p className="text-sm text-muted-foreground">
                This document is shared with specific people
              </p>
            </div>

            <div className="space-y-4">
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && verifyEmailMutation.mutate()}
                data-testid="input-email"
              />
              <div className="flex gap-3">
                <Link href="/" className="flex-1">
                  <Button variant="outline" className="w-full" size="sm">
                    Cancel
                  </Button>
                </Link>
                <Button
                  onClick={() => verifyEmailMutation.mutate()}
                  disabled={!email || verifyEmailMutation.isPending}
                  className="flex-1"
                  size="sm"
                  data-testid="button-verify-email"
                >
                  {verifyEmailMutation.isPending ? "Verifying..." : "Access"}
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Show signature requirement screen if document requires signature and not yet signed
  // This replaces the NDA checkbox flow when requiresSignature is true
  if (document.requiresSignature && !signerEmail) {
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
          <div className="w-full max-w-md text-center">
            <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
              <PenTool className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-medium mb-2">{document.title}</h1>
            <p className="text-sm text-muted-foreground mb-6">
              Per visualizzare questo documento è necessario firmare un accordo di non divulgazione (NDA)
            </p>
            <Button onClick={() => setSignatureModalOpen(true)} data-testid="button-open-signature">
              <PenTool className="w-4 h-4 mr-2" />
              Firma NDA
            </Button>
            <SignatureModal
              open={signatureModalOpen}
              onOpenChange={setSignatureModalOpen}
              shareId={shareId!}
              documentTitle={document.title}
              onSignatureComplete={(email) => {
                setSignerEmail(email);
              }}
            />
          </div>
        </main>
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
                To view this document you must accept the following terms
              </p>
            </div>

            <div className="border rounded-lg p-4 mb-6">
              <h3 className="font-medium text-sm mb-3">Non-Disclosure Agreement (NDA)</h3>
              <div className="text-xs text-muted-foreground whitespace-pre-wrap max-h-48 overflow-y-auto">
                {document.ndaText || "This document is confidential. By accepting, you agree not to disclose, copy, or distribute its content."}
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
                I have read and accept the terms of the non-disclosure agreement
              </label>
            </div>

            <div className="flex gap-3">
              <Link href="/" className="flex-1">
                <Button variant="outline" className="w-full" size="sm">
                  Cancel
                </Button>
              </Link>
              <Button
                onClick={handleAcceptNda}
                disabled={!ndaAccepted || acceptNdaMutation.isPending}
                className="flex-1"
                size="sm"
                data-testid="button-accept-nda"
              >
                {acceptNdaMutation.isPending ? "Accepting..." : "Accept and view"}
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const buildPdfUrl = () => {
    let url = `/api/documents/view/${shareId}`;
    const params = new URLSearchParams();
    if (accessToken) params.set("accessToken", accessToken);
    if (ndaToken) params.set("token", ndaToken);
    if (signerEmail) params.set("signerEmail", signerEmail);
    if (params.toString()) url += `?${params.toString()}`;
    const hideToolbar = !document.allowDownload || !document.allowPrint;
    if (hideToolbar) url += "#toolbar=0";
    return url;
  };

  const pdfUrl = buildPdfUrl();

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
                  {document.visibility === "private" && (
                    <span className="flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      Private
                    </span>
                  )}
                  {document.visibility === "limited" && (
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      Limited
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
              {document.allowDownload && (
                <Button size="sm" onClick={handleDownload} data-testid="button-download">
                  <Download className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">Download</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 bg-muted/30 relative">
        <iframe
          ref={iframeRef}
          src={pdfUrl}
          className="w-full h-full min-h-[calc(100vh-3.5rem)]"
          title={document.title}
          data-testid="iframe-pdf-viewer"
        />
        {!document.allowCopying && (
          <div
            className="absolute inset-0 z-10"
            style={{ userSelect: "none", cursor: "default" }}
            onMouseDown={(e) => e.preventDefault()}
            onContextMenu={(e) => e.preventDefault()}
            onWheel={handleOverlayWheel}
            data-testid="overlay-copy-protection"
          />
        )}
      </main>
    </div>
  );
}
