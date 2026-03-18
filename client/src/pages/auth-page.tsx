import { useState, useEffect } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Mail, Lock, User, FileText, Phone } from "lucide-react";
import { SiGoogle, SiApple } from "react-icons/si";
import { useLocation, Link } from "wouter";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { passwordSchema } from "@shared/schema";

export default function AuthPage() {
  usePageMeta("Accedi | FoolShare", "Accedi a FoolShare per gestire e condividere i tuoi documenti in modo sicuro.");
  const { user, loginMutation, registerMutation, logoutMutation } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerFirstName, setRegisterFirstName] = useState("");
  const [registerLastName, setRegisterLastName] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);

  const initialTab = new URLSearchParams(window.location.search).get("tab") === "register" ? "register" : "login";
  const [activeTab, setActiveTab] = useState(initialTab);

  const [forgotPasswordMode, setForgotPasswordMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const { data: googleAvailable } = useQuery<{ available: boolean }>({
    queryKey: ["/api/auth/google/available"],
    staleTime: Infinity,
  });

  const { data: appleAvailable } = useQuery<{ available: boolean; clientId: string | null }>({
    queryKey: ["/api/auth/apple/available"],
    staleTime: Infinity,
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauth = params.get("oauth");
    const error = params.get("error");
    
    if (oauth === "success") {
      queryClient.clear();
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      window.history.replaceState({}, "", "/auth");
      navigate("/dashboard");
    }
    
    if (error) {
      const messages: Record<string, string> = {
        google_failed: "Accesso con Google non riuscito. Riprova.",
        apple_failed: "Accesso con Apple non riuscito. Riprova.",
        apple_not_configured: "Accesso con Apple non configurato.",
      };
      toast({
        title: "Errore di accesso",
        description: messages[error] || "Si è verificato un errore. Riprova.",
        variant: "destructive",
      });
      window.history.replaceState({}, "", "/auth");
    }
  }, []);

  if (user) {
    return (
      <div className="min-h-screen bg-background">
        <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex items-center justify-between h-16">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
              <ThemeToggle />
            </div>
          </div>
        </nav>
        <div className="flex min-h-screen pt-16 items-center justify-center p-6">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Sei già connesso</CardTitle>
              <CardDescription>
                Hai effettuato l'accesso come <strong>{user.email}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                className="w-full"
                onClick={() => navigate("/dashboard")}
                data-testid="button-go-dashboard"
              >
                Vai alla Dashboard
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  logoutMutation.mutate(undefined, {
                    onSuccess: () => {
                      navigate("/auth");
                    },
                  });
                }}
                disabled={logoutMutation.isPending}
                data-testid="button-logout-switch"
              >
                {logoutMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Esci e accedi con un altro account"
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await loginMutation.mutateAsync({ email: loginEmail, password: loginPassword });
      navigate("/dashboard");
    } catch (error) {
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disclaimerAccepted) return;
    const pwResult = passwordSchema.safeParse(registerPassword);
    if (!pwResult.success) {
      toast({ title: "Errore", description: pwResult.error.issues[0]?.message || "Password non valida", variant: "destructive" });
      return;
    }
    try {
      const referralCode = new URLSearchParams(window.location.search).get("ref") || undefined;
      await registerMutation.mutateAsync({
        email: registerEmail,
        password: registerPassword,
        firstName: registerFirstName || undefined,
        lastName: registerLastName || undefined,
        phone: registerPhone || undefined,
        referralCode,
        disclaimerAccepted: true,
      });
      navigate("/dashboard");
    } catch (error) {
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const res = await fetch("/api/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      if (res.ok) {
        setForgotSent(true);
        toast({
          title: "Email inviata",
          description: "Se l'email è registrata, riceverai una nuova password.",
        });
      } else {
        toast({
          title: "Errore",
          description: "Si è verificato un errore. Riprova più tardi.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Errore",
        description: "Si è verificato un errore. Riprova più tardi.",
        variant: "destructive",
      });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = "/api/auth/google";
  };

  const handleAppleLogin = async () => {
    const clientId = appleAvailable?.clientId;
    if (!clientId) return;
    try {
      const res = await fetch("/api/auth/apple/init", { credentials: "include" });
      if (!res.ok) return;
      const { state, nonce } = await res.json();
      const redirectUri = encodeURIComponent(`${window.location.origin}/api/auth/apple/callback`);
      const scope = "name email";
      const responseType = "id_token";
      const responseMode = "form_post";
      const appleUrl = `https://appleid.apple.com/auth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}&response_type=${responseType}&response_mode=${responseMode}&state=${encodeURIComponent(state)}&nonce=${encodeURIComponent(nonce)}`;
      window.location.href = appleUrl;
    } catch {
      toast({
        title: "Errore",
        description: "Impossibile avviare l'accesso con Apple. Riprova.",
        variant: "destructive",
      });
    }
  };

  const showSocialButtons = googleAvailable?.available || appleAvailable?.available;

  const SocialButtons = () => (
    <>
      {showSocialButtons && (
        <div className="space-y-3">
          {googleAvailable?.available && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleLogin}
              data-testid="button-google-login"
            >
              <SiGoogle className="w-4 h-4 mr-2" />
              Continua con Google
            </Button>
          )}
          {appleAvailable?.available && (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleAppleLogin}
              data-testid="button-apple-login"
            >
              <SiApple className="w-4 h-4 mr-2" />
              Continua con Apple
            </Button>
          )}
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">oppure</span>
            </div>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between h-16">
            <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            <ThemeToggle />
          </div>
        </div>
      </nav>

      <div className="flex min-h-screen pt-16">
        <div className="flex-1 flex items-center justify-center p-6">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Benvenuto</CardTitle>
              <CardDescription>
                Accedi o crea un account per iniziare
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="login" data-testid="tab-login">Accedi</TabsTrigger>
                  <TabsTrigger value="register" data-testid="tab-register">Registrati</TabsTrigger>
                </TabsList>
                
                <TabsContent value="login">
                  <div className="space-y-4">
                    <SocialButtons />
                    <form onSubmit={handleLogin} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="login-email">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="login-email"
                            type="email"
                            placeholder="nome@esempio.com"
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            className="pl-10"
                            required
                            data-testid="input-login-email"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="login-password">Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="login-password"
                            type="password"
                            placeholder="••••••••"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            className="pl-10"
                            required
                            data-testid="input-login-password"
                          />
                        </div>
                      </div>
                      <Button 
                        type="submit" 
                        className="w-full" 
                        disabled={loginMutation.isPending}
                        data-testid="button-login-submit"
                      >
                        {loginMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          "Accedi"
                        )}
                      </Button>
                    </form>
                    <div className="text-center pt-2">
                      <button
                        type="button"
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                        onClick={() => { setForgotPasswordMode(true); setForgotSent(false); setForgotEmail(""); }}
                        data-testid="button-forgot-password"
                      >
                        Password dimenticata?
                      </button>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="register">
                  <div className="space-y-4">
                    <SocialButtons />
                    <form onSubmit={handleRegister} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="register-firstname">Nome</Label>
                          <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              id="register-firstname"
                              type="text"
                              placeholder="Mario"
                              value={registerFirstName}
                              onChange={(e) => setRegisterFirstName(e.target.value)}
                              className="pl-10"
                              data-testid="input-register-firstname"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="register-lastname">Cognome</Label>
                          <Input
                            id="register-lastname"
                            type="text"
                            placeholder="Rossi"
                            value={registerLastName}
                            onChange={(e) => setRegisterLastName(e.target.value)}
                            data-testid="input-register-lastname"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="register-email">Email</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="register-email"
                            type="email"
                            placeholder="nome@esempio.com"
                            value={registerEmail}
                            onChange={(e) => setRegisterEmail(e.target.value)}
                            className="pl-10"
                            required
                            data-testid="input-register-email"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="register-phone">Telefono</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="register-phone"
                            type="tel"
                            placeholder="+39 333 1234567"
                            value={registerPhone}
                            onChange={(e) => setRegisterPhone(e.target.value)}
                            className="pl-10"
                            data-testid="input-register-phone"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="register-password">Password</Label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <Input
                            id="register-password"
                            type="password"
                            placeholder="Minimo 12 caratteri (lettere + numeri)"
                            value={registerPassword}
                            onChange={(e) => setRegisterPassword(e.target.value)}
                            className="pl-10"
                            required
                            minLength={12}
                            data-testid="input-register-password"
                          />
                        </div>
                      </div>
                      <div className="space-y-3 rounded-lg border p-3">
                        <p className="text-xs font-semibold text-foreground">Termini di utilizzo e Disclaimer</p>
                        <ScrollArea className="h-32 rounded border bg-muted/30 p-3">
                          <div className="space-y-3 text-xs text-muted-foreground leading-relaxed pr-3">
                            <p>
                              Utilizzando FoolShare, l'utente riconosce e accetta che la piattaforma fornisce esclusivamente
                              un servizio tecnologico di condivisione documenti, gestione data room e strumenti di fundraising.
                              FoolShare non fornisce consulenza finanziaria, legale o di investimento di alcun tipo.
                            </p>
                            <p className="font-semibold text-foreground">Servizio sperimentale e best effort</p>
                            <p>
                              FoolShare e un servizio sperimentale fornito in modalita "best effort". Tutti i servizi offerti
                              dalla piattaforma sono erogati senza garanzia di continuita, disponibilita o risultato.
                              L'utilizzo della piattaforma avviene interamente a uso e pericolo dell'utente, che ne assume
                              ogni rischio connesso.
                            </p>
                            <p className="font-semibold text-foreground">Esonero di responsabilita</p>
                            <p>
                              Folfarm S.p.A., titolare del servizio FoolShare, e i suoi amministratori, dipendenti
                              e collaboratori sono esonerati da qualsiasi responsabilita diretta o indiretta derivante da:
                            </p>
                            <ul className="list-disc pl-4 space-y-1">
                              <li>Decisioni di investimento prese dagli utenti sulla base di documenti condivisi tramite la piattaforma</li>
                              <li>Perdite finanziarie di qualsiasi natura legate all'utilizzo della piattaforma</li>
                              <li>Accuratezza, completezza o veridicita dei contenuti caricati dagli utenti</li>
                              <li>Interruzioni del servizio, perdita di dati o malfunzionamenti tecnici</li>
                              <li>Utilizzo improprio della piattaforma da parte di terzi</li>
                            </ul>
                            <p className="font-semibold text-foreground">Trattamento dei dati personali</p>
                            <p>
                              FoolShare rispetta pienamente il Regolamento (UE) 2016/679 (GDPR) e la normativa italiana
                              vigente in materia di protezione dei dati personali. FoolShare non accede, non utilizza e non
                              condivide in alcun modo i dati personali degli utenti al di fuori di quanto strettamente
                              necessario per l'erogazione del servizio.
                            </p>
                            <p>
                              L'utente puo in qualsiasi momento richiedere l'accesso, la rettifica o la cancellazione
                              dei propri dati personali contattando info@foolshare.com.
                            </p>
                          </div>
                        </ScrollArea>
                        <div className="flex items-start gap-3">
                          <Checkbox
                            id="accept-disclaimer"
                            checked={disclaimerAccepted}
                            onCheckedChange={(c) => setDisclaimerAccepted(c === true)}
                            data-testid="checkbox-accept-disclaimer"
                          />
                          <label htmlFor="accept-disclaimer" className="text-xs leading-relaxed cursor-pointer">
                            Ho letto e accetto i{" "}
                            <a href="/termini" target="_blank" className="underline hover:text-foreground">Termini di Servizio</a>,
                            il disclaimer e l'{" "}
                            <a href="/privacy" target="_blank" className="underline hover:text-foreground">Informativa sulla Privacy</a>{" "}
                            di FoolShare.
                          </label>
                        </div>
                      </div>
                      <Button 
                        type="submit" 
                        className="w-full" 
                        disabled={registerMutation.isPending || !disclaimerAccepted}
                        data-testid="button-register-submit"
                      >
                        {registerMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          "Crea account"
                        )}
                      </Button>
                    </form>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div className="hidden lg:flex flex-1 items-center justify-center bg-muted/30 p-12">
          <div className="max-w-md text-center">
            <div className="w-20 h-20 rounded-2xl bg-foreground flex items-center justify-center mx-auto mb-8">
              <FileText className="w-10 h-10 text-background" />
            </div>
            <h2 className="text-2xl font-semibold mb-4">
              Condividi documenti in modo professionale
            </h2>
            <p className="text-muted-foreground">
              Carica Documenti e crea Data Room ottieni un link e condividi. 
              Traccia le visualizzazioni e proteggi i tuoi documenti con firma.
            </p>
          </div>
        </div>
      </div>
      <Dialog open={forgotPasswordMode} onOpenChange={setForgotPasswordMode}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Recupera Password</DialogTitle>
            <DialogDescription>
              Inserisci la tua email e ti invieremo una nuova password.
            </DialogDescription>
          </DialogHeader>
          {forgotSent ? (
            <div className="space-y-4 py-4">
              <p className="text-sm text-center text-muted-foreground" data-testid="text-forgot-success">
                Se l'email è registrata, riceverai a breve una nuova password. Controlla la tua casella di posta.
              </p>
              <Button
                className="w-full"
                onClick={() => { setForgotPasswordMode(false); setForgotSent(false); }}
                data-testid="button-forgot-close"
              >
                Torna al login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleForgotPassword} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="forgot-email"
                    type="email"
                    placeholder="nome@esempio.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="pl-10"
                    required
                    data-testid="input-forgot-email"
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={forgotLoading}
                data-testid="button-forgot-submit"
              >
                {forgotLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Invia nuova password"
                )}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
