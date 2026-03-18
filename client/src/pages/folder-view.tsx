import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import {
  FolderOpen,
  FileText,
  Download,
  ArrowLeft,
  Copy,
  Eye,
  Shield,
  Lock,
  Mail,
  LogIn,
  UserPlus,
  ShieldX,
  ScrollText,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";

interface FolderDoc {
  id: string;
  title: string;
  originalFilename: string;
  shareId: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
}

interface FolderData {
  id: string;
  name: string;
  shareId: string;
  visibility: string;
  requiresNda: boolean;
  requiresSignature: boolean;
  ndaText: string | null;
  allowDownload: boolean;
  allowPrint: boolean;
  allowIndexing: boolean;
  allowCopying: boolean;
  allowEmbedding: boolean;
  requiresAuth?: boolean;
  documents?: FolderDoc[];
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function getFileIcon(mimeType: string) {
  return FileText;
}

export default function FolderViewPage() {
  usePageMeta("Cartella Condivisa | FoolShare", "Visualizza la cartella condivisa in modo sicuro.");
  const [match, params] = useRoute("/f/:shareId");
  const shareId = params?.shareId;
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading: authLoading, loginMutation, registerMutation } = useAuth();

  const [ndaAccepted, setNdaAccepted] = useState(false);
  const [ndaToken, setNdaToken] = useState<string | null>(null);
  const [ndaName, setNdaName] = useState("");
  const [ndaEmail, setNdaEmail] = useState("");
  const [ndaPhone, setNdaPhone] = useState("");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regFirstName, setRegFirstName] = useState("");
  const [regLastName, setRegLastName] = useState("");
  const [limitedAccessDenied, setLimitedAccessDenied] = useState(false);
  const [limitedCheckDone, setLimitedCheckDone] = useState(false);

  const { data: folder, isLoading, error } = useQuery<FolderData>({
    queryKey: ["/api/folders/share", shareId, accessToken, ndaToken],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (accessToken) params.set("accessToken", accessToken);
      if (ndaToken) params.set("token", ndaToken);
      const url = `/api/folders/share/${shareId}${params.toString() ? `?${params}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Folder not found");
      return res.json();
    },
    enabled: !!shareId,
  });

  const acceptNdaMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/folders/accept-nda/${shareId}`, {
        name: ndaName,
        email: ndaEmail,
        phone: ndaPhone,
      });
      return res.json();
    },
    onSuccess: (data) => {
      setNdaToken(data.token);
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile accettare i termini", variant: "destructive" });
    },
  });

  const verifyPasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/folders/verify-password/${shareId}`, { password });
      return res.json();
    },
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      toast({ title: "Accesso consentito" });
    },
    onError: () => {
      toast({ title: "Errore", description: "Password non valida", variant: "destructive" });
    },
  });

  const verifyEmailMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/folders/verify-email/${shareId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        const err: any = new Error(data.message || "Verification failed");
        err.errorType = data.error;
        err.email = data.email;
        throw err;
      }
      return data;
    },
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      setLimitedAccessDenied(false);
      setLimitedCheckDone(true);
    },
    onError: (error: any) => {
      setLimitedCheckDone(true);
      if (error.errorType === "email_not_allowed") {
        setLimitedAccessDenied(true);
      }
    },
  });

  useEffect(() => {
    if (
      folder?.visibility === "limited" &&
      !accessToken &&
      isAuthenticated &&
      !authLoading &&
      shareId &&
      !verifyEmailMutation.isPending &&
      !limitedCheckDone
    ) {
      verifyEmailMutation.mutate();
    }
  }, [folder?.visibility, isAuthenticated, authLoading, shareId, accessToken, limitedCheckDone]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link copiato" });
  };

  const handleAcceptNda = () => {
    if (ndaAccepted && ndaName.trim() && ndaEmail.trim() && ndaPhone.trim()) {
      acceptNdaMutation.mutate();
    }
  };

  if (!match) return null;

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
        <div className="max-w-4xl mx-auto p-6 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !folder) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center px-4">
          <div className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto mb-4">
            <FolderOpen className="w-5 h-5 text-muted-foreground" />
          </div>
          <h1 className="text-lg font-medium mb-2" data-testid="text-folder-not-found">Cartella non trovata</h1>
          <p className="text-sm text-muted-foreground mb-6">
            La cartella potrebbe essere stata rimossa o il link non è valido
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Skeleton className="w-14 h-14 rounded-full mx-auto" />
          <Skeleton className="w-48 h-6 mx-auto" />
          <p className="text-sm text-muted-foreground">Verifica accesso in corso...</p>
        </div>
      </div>
    );
  }

  if (folder?.requiresAuth && !isAuthenticated && !authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            </div>
          </div>
        </header>
        <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
                <Lock className="w-7 h-7 text-primary" />
              </div>
              <h1 className="text-2xl font-semibold mb-2" data-testid="text-folder-auth-required">{folder?.name || "Cartella condivisa"}</h1>
              <p className="text-muted-foreground leading-relaxed">
                Questa cartella è riservata agli utenti registrati su FoolShare.
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Registrati gratuitamente o accedi per visualizzare il contenuto.
              </p>
            </div>

            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login" data-testid="tab-folder-auth-login">
                  <LogIn className="w-4 h-4 mr-2" />
                  Accedi
                </TabsTrigger>
                <TabsTrigger value="register" data-testid="tab-folder-auth-register">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Registrati
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="folder-auth-login-email">Email</Label>
                  <Input
                    id="folder-auth-login-email"
                    type="email"
                    placeholder="La tua email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && loginEmail && loginPassword) {
                        loginMutation.mutate({ email: loginEmail, password: loginPassword });
                      }
                    }}
                    data-testid="input-folder-auth-login-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="folder-auth-login-password">Password</Label>
                  <Input
                    id="folder-auth-login-password"
                    type="password"
                    placeholder="La tua password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && loginEmail && loginPassword) {
                        loginMutation.mutate({ email: loginEmail, password: loginPassword });
                      }
                    }}
                    data-testid="input-folder-auth-login-password"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={() => loginMutation.mutate({ email: loginEmail, password: loginPassword })}
                  disabled={!loginEmail || !loginPassword || loginMutation.isPending}
                  data-testid="button-folder-auth-login"
                >
                  {loginMutation.isPending ? "Accesso in corso..." : "Accedi"}
                </Button>
              </TabsContent>

              <TabsContent value="register" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="folder-auth-reg-first-name">Nome</Label>
                    <Input
                      id="folder-auth-reg-first-name"
                      placeholder="Nome"
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      data-testid="input-folder-auth-reg-first-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="folder-auth-reg-last-name">Cognome</Label>
                    <Input
                      id="folder-auth-reg-last-name"
                      placeholder="Cognome"
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      data-testid="input-folder-auth-reg-last-name"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="folder-auth-reg-email">Email</Label>
                  <Input
                    id="folder-auth-reg-email"
                    type="email"
                    placeholder="La tua email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    data-testid="input-folder-auth-reg-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="folder-auth-reg-password">Password</Label>
                  <Input
                    id="folder-auth-reg-password"
                    type="password"
                    placeholder="Minimo 6 caratteri"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    data-testid="input-folder-auth-reg-password"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={() => {
                    registerMutation.mutate({
                      email: regEmail,
                      password: regPassword,
                      firstName: regFirstName || undefined,
                      lastName: regLastName || undefined,
                    });
                  }}
                  disabled={!regEmail || !regPassword || registerMutation.isPending}
                  data-testid="button-folder-auth-register"
                >
                  {registerMutation.isPending ? "Registrazione in corso..." : "Registrati"}
                </Button>
              </TabsContent>
            </Tabs>

            <div className="mt-4">
              <Link href="/">
                <Button variant="outline" className="w-full" size="sm" data-testid="button-folder-auth-cancel">
                  Annulla
                </Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (folder.visibility === "private" && !accessToken) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            </div>
          </div>
        </header>
        <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-medium mb-2" data-testid="text-folder-password-title">{folder.name}</h1>
              <p className="text-sm text-muted-foreground">
                Questa cartella è protetta da password
              </p>
            </div>
            <div className="space-y-4">
              <Input
                type="password"
                placeholder="Inserisci la password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && verifyPasswordMutation.mutate()}
                data-testid="input-folder-password"
              />
              <div className="flex gap-3 flex-wrap">
                <Link href="/" className="flex-1">
                  <Button variant="outline" className="w-full" size="sm">
                    Annulla
                  </Button>
                </Link>
                <Button
                  onClick={() => verifyPasswordMutation.mutate()}
                  disabled={!password || verifyPasswordMutation.isPending}
                  className="flex-1"
                  size="sm"
                  data-testid="button-verify-folder-password"
                >
                  {verifyPasswordMutation.isPending ? "Verifica..." : "Accedi"}
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (folder.visibility === "limited" && !accessToken) {
    if (authLoading || (isAuthenticated && !limitedCheckDone && !verifyEmailMutation.isPending)) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center space-y-4">
            <Skeleton className="w-14 h-14 rounded-full mx-auto" />
            <Skeleton className="w-48 h-6 mx-auto" />
            <p className="text-sm text-muted-foreground">Verifica accesso in corso...</p>
          </div>
        </div>
      );
    }

    if (isAuthenticated && limitedAccessDenied) {
      return (
        <div className="min-h-screen bg-background">
          <header className="border-b bg-background/95 backdrop-blur-sm">
            <div className="max-w-5xl mx-auto px-6">
              <div className="flex items-center justify-between h-14 gap-4">
                <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
              </div>
            </div>
          </header>
          <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
            <div className="w-full max-w-md">
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-full border-2 border-destructive/50 flex items-center justify-center mx-auto mb-4">
                  <ShieldX className="w-6 h-6 text-destructive" />
                </div>
                <h1 className="text-xl font-medium mb-2" data-testid="text-folder-access-denied">Accesso negato</h1>
                <p className="text-sm text-muted-foreground mb-4">
                  L'account {user?.email} non ha accesso a questa cartella. Accedi con un altro account autorizzato.
                </p>
                <Button
                  variant="outline"
                  className="mb-6"
                  onClick={async () => {
                    await apiRequest("POST", "/api/logout");
                    setLimitedCheckDone(false);
                    setLimitedAccessDenied(false);
                    queryClient.invalidateQueries({ queryKey: ["/api/user"] });
                  }}
                  data-testid="button-folder-switch-account"
                >
                  <LogIn className="w-4 h-4 mr-2" />
                  Cambia account
                </Button>
              </div>
            </div>
          </main>
        </div>
      );
    }

    if (!isAuthenticated) {
      return (
        <div className="min-h-screen bg-background">
          <header className="border-b bg-background/95 backdrop-blur-sm">
            <div className="max-w-5xl mx-auto px-6">
              <div className="flex items-center justify-between h-14 gap-4">
                <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
              </div>
            </div>
          </header>
          <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
            <div className="w-full max-w-md">
              <div className="text-center mb-8">
                <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-6 h-6" />
                </div>
                <h1 className="text-xl font-medium mb-2" data-testid="text-folder-limited-title">{folder.name}</h1>
                <p className="text-sm text-muted-foreground">
                  Questa cartella è condivisa con persone specifiche. Accedi o registrati per verificare il tuo accesso.
                </p>
              </div>

              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login" data-testid="tab-folder-login">
                    <LogIn className="w-4 h-4 mr-2" />
                    Accedi
                  </TabsTrigger>
                  <TabsTrigger value="register" data-testid="tab-folder-register">
                    <UserPlus className="w-4 h-4 mr-2" />
                    Registrati
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="folder-login-email">Email</Label>
                    <Input
                      id="folder-login-email"
                      type="email"
                      placeholder="La tua email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && loginEmail && loginPassword) {
                          setLimitedCheckDone(false);
                          setLimitedAccessDenied(false);
                          loginMutation.mutate({ email: loginEmail, password: loginPassword });
                        }
                      }}
                      data-testid="input-folder-login-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="folder-login-password">Password</Label>
                    <Input
                      id="folder-login-password"
                      type="password"
                      placeholder="La tua password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && loginEmail && loginPassword) {
                          setLimitedCheckDone(false);
                          setLimitedAccessDenied(false);
                          loginMutation.mutate({ email: loginEmail, password: loginPassword });
                        }
                      }}
                      data-testid="input-folder-login-password"
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setLimitedCheckDone(false);
                      setLimitedAccessDenied(false);
                      loginMutation.mutate({ email: loginEmail, password: loginPassword });
                    }}
                    disabled={!loginEmail || !loginPassword || loginMutation.isPending}
                    data-testid="button-folder-login"
                  >
                    {loginMutation.isPending ? "Accesso in corso..." : "Accedi"}
                  </Button>
                </TabsContent>

                <TabsContent value="register" className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="folder-reg-first-name">Nome</Label>
                      <Input
                        id="folder-reg-first-name"
                        placeholder="Nome"
                        value={regFirstName}
                        onChange={(e) => setRegFirstName(e.target.value)}
                        data-testid="input-folder-reg-first-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="folder-reg-last-name">Cognome</Label>
                      <Input
                        id="folder-reg-last-name"
                        placeholder="Cognome"
                        value={regLastName}
                        onChange={(e) => setRegLastName(e.target.value)}
                        data-testid="input-folder-reg-last-name"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="folder-reg-email">Email</Label>
                    <Input
                      id="folder-reg-email"
                      type="email"
                      placeholder="La tua email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      data-testid="input-folder-reg-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="folder-reg-password">Password</Label>
                    <Input
                      id="folder-reg-password"
                      type="password"
                      placeholder="Minimo 6 caratteri"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      data-testid="input-folder-reg-password"
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setLimitedCheckDone(false);
                      setLimitedAccessDenied(false);
                      registerMutation.mutate({
                        email: regEmail,
                        password: regPassword,
                        firstName: regFirstName || undefined,
                        lastName: regLastName || undefined,
                      });
                    }}
                    disabled={!regEmail || !regPassword || registerMutation.isPending}
                    data-testid="button-folder-register"
                  >
                    {registerMutation.isPending ? "Registrazione in corso..." : "Registrati"}
                  </Button>
                </TabsContent>
              </Tabs>

              <div className="mt-4">
                <Link href="/">
                  <Button variant="outline" className="w-full" size="sm" data-testid="button-folder-cancel">
                    Annulla
                  </Button>
                </Link>
              </div>
            </div>
          </main>
        </div>
      );
    }
  }

  if (folder.requiresNda && !ndaToken) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            </div>
          </div>
        </header>
        <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4 py-8">
          <div className="w-full max-w-xl flex flex-col items-center gap-6">
            <Card className="w-full">
              <CardContent className="p-0">
                <div className="flex flex-col items-center text-center px-8 pt-8 pb-6 gap-3">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <Shield className="w-6 h-6 text-primary" />
                  </div>
                  <h1 className="text-xl font-semibold" data-testid="text-folder-nda-title">{folder.name}</h1>
                  <p className="text-sm text-muted-foreground">
                    Per visualizzare i documenti di questa cartella devi accettare i seguenti termini
                  </p>
                </div>

                <Separator />

                <div className="px-8 py-6">
                  <div className="flex items-center gap-2 mb-3">
                    <ScrollText className="w-4 h-4 text-muted-foreground" />
                    <h3 className="font-semibold text-sm">Non-Disclosure Agreement (NDA)</h3>
                  </div>
                  <div className="rounded-md bg-muted/40 p-4">
                    <div className="text-xs text-muted-foreground whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed pr-2">
                      {folder.ndaText || `Accedendo a questi documenti, l'utente riconosce che le informazioni contenute sono confidenziali, proprietarie e strategiche.

Accettando questi termini, l'utente si impegna a:

1. Non divulgare, copiare, riprodurre, fotografare, registrare o distribuire il contenuto, in tutto o in parte, a soggetti terzi, in qualsiasi forma.
2. Utilizzare le informazioni esclusivamente per gli scopi autorizzati e concordati con il titolare.
3. Non utilizzare i contenuti per finalità competitive, speculative o commerciali non autorizzate.
4. Non condividere credenziali, link di accesso o contenuti con persone non espressamente autorizzate.
5. Adottare tutte le misure ragionevoli per proteggere la riservatezza delle informazioni.
6. Riconoscere che i contenuti possono includere know-how, strategie, dati sensibili, proprietà intellettuale e informazioni riservate.
7. Accettare che ogni violazione potrà comportare responsabilità civile, penale e risarcitoria.
8. Mantenere l'obbligo di riservatezza anche dopo la cessazione del rapporto o dell'accesso alla piattaforma.

La violazione di uno o più punti potrà comportare azioni legali, richieste di risarcimento danni e l'immediata revoca dell'accesso.

Se non accetti integralmente questi termini, ti invitiamo a non procedere.`}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="px-8 py-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="folder-nda-name">Nome e Cognome <span className="text-destructive">*</span></Label>
                      <Input
                        id="folder-nda-name"
                        value={ndaName}
                        onChange={(e) => setNdaName(e.target.value)}
                        placeholder="Mario Rossi"
                        data-testid="input-folder-nda-name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="folder-nda-email">Email <span className="text-destructive">*</span></Label>
                      <Input
                        id="folder-nda-email"
                        type="email"
                        value={ndaEmail}
                        onChange={(e) => setNdaEmail(e.target.value)}
                        placeholder="mario@esempio.it"
                        data-testid="input-folder-nda-email"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="folder-nda-phone">Numero di cellulare <span className="text-destructive">*</span></Label>
                    <Input
                      id="folder-nda-phone"
                      type="tel"
                      value={ndaPhone}
                      onChange={(e) => setNdaPhone(e.target.value)}
                      placeholder="+39 333 1234567"
                      data-testid="input-folder-nda-phone"
                    />
                  </div>
                </div>

                <Separator />

                <div className="px-8 py-6 space-y-5">
                  <div className="flex items-start gap-3 rounded-md bg-muted/50 p-4">
                    <Checkbox
                      id="folder-accept-nda"
                      checked={ndaAccepted}
                      onCheckedChange={(checked) => setNdaAccepted(checked === true)}
                      className="mt-0.5"
                      data-testid="checkbox-folder-accept-nda"
                    />
                    <label htmlFor="folder-accept-nda" className="text-sm cursor-pointer leading-relaxed">
                      Ho letto e accetto i termini dell'accordo di riservatezza
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Link href="/" className="flex-1">
                      <Button variant="outline" className="w-full">
                        Annulla
                      </Button>
                    </Link>
                    <Button
                      onClick={handleAcceptNda}
                      disabled={!ndaAccepted || !ndaName.trim() || !ndaEmail.trim() || !ndaPhone.trim() || acceptNdaMutation.isPending}
                      className="flex-1"
                      data-testid="button-folder-accept-nda"
                    >
                      {acceptNdaMutation.isPending ? "Accettazione..." : "Accetta e visualizza"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
            <p className="text-xs text-muted-foreground">Powered by foolshare</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b bg-background/95 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
              <Separator orientation="vertical" className="h-6" />
              <div className="flex items-center gap-2 min-w-0">
                <FolderOpen className="w-4 h-4 text-muted-foreground shrink-0" />
                <h1 className="font-medium text-sm truncate" data-testid="text-folder-title">
                  {folder.name}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="no-default-hover-elevate no-default-active-elevate">
                {(folder.documents || []).length} {(folder.documents || []).length === 1 ? "documento" : "documenti"}
              </Badge>
              <Button
                size="icon"
                variant="ghost"
                onClick={handleCopyLink}
                data-testid="button-folder-copy-link"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 py-8 px-6">
        <div className="max-w-4xl mx-auto">
          {folder.requiresNda && (
            <div className="flex items-center gap-2 mb-6 text-sm text-muted-foreground">
              <Shield className="w-4 h-4" />
              <span>Documenti protetti da NDA</span>
            </div>
          )}

          {(!folder.documents || folder.documents.length === 0) ? (
            <div className="text-center py-16">
              <FolderOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-lg font-medium mb-2">Cartella vuota</h2>
              <p className="text-sm text-muted-foreground">
                Non ci sono ancora documenti in questa cartella
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {folder.documents.map((doc) => {
                const docUrl = `/d/${doc.shareId}`;
                return (
                  <a
                    key={doc.id}
                    href={docUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block"
                    data-testid={`link-folder-doc-${doc.id}`}
                  >
                    <Card className="hover-elevate">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate" data-testid={`text-folder-doc-title-${doc.id}`}>
                              {doc.title}
                            </p>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5 flex-wrap">
                              <span>{formatFileSize(doc.fileSize)}</span>
                              <span>{doc.originalFilename}</span>
                              {doc.createdAt && (
                                <span>{new Date(doc.createdAt).toLocaleDateString("it-IT")}</span>
                              )}
                            </div>
                          </div>
                          {folder.allowDownload && (
                            <Download className="w-4 h-4 text-muted-foreground shrink-0" />
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <footer className="border-t py-4 text-center">
        <p className="text-xs text-muted-foreground">Powered by foolshare</p>
      </footer>
    </div>
  );
}
