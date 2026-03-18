import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Mail,
  CreditCard,
  Trash2,
  FileText,
  Palette,
  Globe,
  User,
  Settings,
  Crown,
  AlertTriangle,
  Check,
  Loader2,
  ArrowLeft,
  Building2,
  Gift,
  Copy,
} from "lucide-react";
import { Link } from "wouter";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import type { User as UserType } from "@shared/schema";

type SettingsSection = "account" | "email" | "billing" | "delete" | "upload" | "appearance" | "domain" | "company" | "referral";

export default function SettingsPage() {
  usePageMeta("Impostazioni | FoolShare", "Gestisci il tuo account, abbonamento e preferenze FoolShare.");
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<SettingsSection>("account");

  const { data: userData, isLoading: userLoading } = useQuery<UserType>({
    queryKey: ["/api/user"],
    enabled: !!user,
  });

  const isPro = userData?.subscriptionStatus === "premium" || userData?.subscriptionStatus === "project_room";

  if (authLoading || userLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Please log in to access settings.</p>
      </div>
    );
  }

  const accountItems = [
    { id: "account" as const, label: "Account", icon: User },
    { id: "email" as const, label: "Email", icon: Mail },
    { id: "billing" as const, label: "Billing", icon: CreditCard },
    { id: "referral" as const, label: "Porta un Amico", icon: Gift },
    { id: "delete" as const, label: "Delete", icon: Trash2 },
  ];

  const settingsItems = [
    { id: "company" as const, label: "Dati Azienda / NDA", icon: Building2, pro: false },
    { id: "upload" as const, label: "Default Upload Settings", icon: FileText, pro: true },
    { id: "appearance" as const, label: "Customize Appearance", icon: Palette, pro: true },
    { id: "domain" as const, label: "Domain", icon: Globe, pro: true },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm">Back to Dashboard</span>
            </Link>
            <Separator orientation="vertical" className="h-4" />
            <h1 className="text-lg font-semibold">Settings</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <aside className="w-64 shrink-0">
            <nav className="space-y-6">
              {/* Account Section */}
              <div>
                <div className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground">
                  <User className="h-4 w-4" />
                  Account
                </div>
                <div className="space-y-1">
                  {accountItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveSection(item.id)}
                      data-testid={`nav-${item.id}`}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${
                        activeSection === item.id
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover-elevate"
                      }`}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Settings Section */}
              <div>
                <div className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground">
                  <Settings className="h-4 w-4" />
                  Settings
                </div>
                <div className="space-y-1">
                  {settingsItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveSection(item.id)}
                      data-testid={`nav-${item.id}`}
                      className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors ${
                        activeSection === item.id
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover-elevate"
                      }`}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                      {item.pro && (
                        <Badge variant="secondary" className="ml-auto text-xs">
                          Pro
                        </Badge>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 max-w-2xl">
            {activeSection === "account" && <AccountSection user={userData} />}
            {activeSection === "email" && <EmailSection user={userData} />}
            {activeSection === "billing" && <BillingSection user={userData} isPro={isPro} />}
            {activeSection === "referral" && <ReferralSection user={userData} />}
            {activeSection === "delete" && <DeleteSection />}
            {activeSection === "company" && <CompanySection user={userData} />}
            {activeSection === "upload" && <UploadSettingsSection user={userData} isPro={isPro} />}
            {activeSection === "appearance" && <AppearanceSection user={userData} isPro={isPro} />}
            {activeSection === "domain" && <DomainSection user={userData} isPro={isPro} />}
          </main>
        </div>
      </div>
    </div>
  );
}

function AccountSection({ user }: { user?: UserType }) {
  const { toast } = useToast();
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [phone, setPhone] = useState((user as any)?.phone || "");
  const [companyName, setCompanyName] = useState(user?.companyName || "");
  const [nickname, setNickname] = useState(user?.nickname || "");
  const [visibleInCommunity, setVisibleInCommunity] = useState(user?.visibleInCommunity !== "false");
  const [profileImageUrl, setProfileImageUrl] = useState(user?.profileImageUrl || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", "/api/user/settings", {
        firstName: firstName || null,
        lastName: lastName || null,
        phone: phone || null,
        companyName: companyName || null,
        profileImageUrl: profileImageUrl || null,
        nickname: nickname || null,
        visibleInCommunity: visibleInCommunity ? "true" : "false",
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({ title: "Salvato", description: "I dati del profilo sono stati aggiornati." });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile salvare i dati del profilo.", variant: "destructive" });
    },
  });

  const passwordMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/user/change-password", {
        currentPassword: currentPassword || undefined,
        newPassword,
        confirmPassword,
      });
      return res.json();
    },
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({ title: "Salvato", description: "La password è stata aggiornata." });
    },
    onError: (error: any) => {
      const message = error?.message || "Impossibile aggiornare la password.";
      toast({ title: "Errore", description: message, variant: "destructive" });
    },
  });

  const initials = [firstName, lastName].filter(Boolean).map(n => n.charAt(0).toUpperCase()).join("") || (user?.email?.charAt(0).toUpperCase() || "U");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profilo</CardTitle>
          <CardDescription>Gestisci le informazioni del tuo account.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              {profileImageUrl && <AvatarImage src={profileImageUrl} alt="Foto profilo" data-testid="img-avatar" />}
              <AvatarFallback className="text-lg">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-2">
              <Label>URL foto profilo</Label>
              <Input
                value={profileImageUrl}
                onChange={(e) => setProfileImageUrl(e.target.value)}
                placeholder="https://esempio.com/foto.jpg"
                data-testid="input-profile-image-url"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Nome"
                data-testid="input-first-name"
              />
            </div>
            <div className="space-y-2">
              <Label>Cognome</Label>
              <Input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Cognome"
                data-testid="input-last-name"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Telefono</Label>
            <Input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+39 333 1234567"
              data-testid="input-phone"
            />
          </div>

          <div className="space-y-2">
            <Label>Nickname</Label>
            <Input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="es. GioRos"
              data-testid="input-nickname"
            />
            <p className="text-sm text-muted-foreground">
              Il tuo nickname pubblico nella Community. Se non impostato, verrà generato automaticamente un nickname di fantasia.
            </p>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label>Visibile nella Community</Label>
              <p className="text-sm text-muted-foreground">
                Se disattivato, il tuo profilo non apparirà nella directory utenti.
              </p>
            </div>
            <Switch
              checked={visibleInCommunity}
              onCheckedChange={setVisibleInCommunity}
              data-testid="switch-visible-in-community"
            />
          </div>

          <div className="space-y-2">
            <Label>Ragione Sociale / Nome Account</Label>
            <Input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="es. Foolfarm Spa"
              data-testid="input-account-company-name"
            />
            <p className="text-sm text-muted-foreground">
              Questo nome verrà utilizzato come mittente nelle email di condivisione documenti.
            </p>
          </div>

          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="w-full"
            data-testid="button-save-account"
          >
            {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Salva profilo
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cambia Password</CardTitle>
          <CardDescription>
            {user?.password ? "Aggiorna la tua password di accesso." : "Imposta una password per il tuo account."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {user?.password && (
            <div className="space-y-2">
              <Label>Password attuale</Label>
              <Input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Inserisci la password attuale"
                data-testid="input-current-password"
              />
            </div>
          )}
          <div className="space-y-2">
            <Label>Nuova password</Label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Inserisci la nuova password"
              data-testid="input-new-password"
            />
          </div>
          <div className="space-y-2">
            <Label>Conferma password</Label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Conferma la nuova password"
              data-testid="input-confirm-password"
            />
          </div>
          <Button
            onClick={() => passwordMutation.mutate()}
            disabled={passwordMutation.isPending || !newPassword || !confirmPassword || newPassword !== confirmPassword}
            className="w-full"
            data-testid="button-change-password"
          >
            {passwordMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {user?.password ? "Aggiorna password" : "Imposta password"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function EmailSection({ user }: { user?: UserType }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Email</CardTitle>
        <CardDescription>Your email address linked to this account.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Current Email</Label>
          <div className="flex items-center gap-2">
            <Input value={user?.email || "Not set"} disabled className="bg-muted" />
            <Badge variant="outline" className="shrink-0">
              <Check className="h-3 w-3 mr-1" />
              Verified
            </Badge>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Email is managed through your Replit account authentication.
        </p>
      </CardContent>
    </Card>
  );
}

function BillingSection({ user, isPro }: { user?: UserType; isPro: boolean }) {
  const { toast } = useToast();

  const hasStripe = !!user?.stripeSubscriptionId;

  const upgradeMutation = useMutation({
    mutationFn: async (plan: string = "premium") => {
      const res = await apiRequest("POST", "/api/stripe/create-checkout", { plan });
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile avviare il processo di pagamento.",
        variant: "destructive",
      });
    },
  });

  const portalMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/stripe/create-portal-session");
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile aprire il portale di fatturazione.",
        variant: "destructive",
      });
    },
  });

  const trialEnd = user?.subscriptionExpiresAt
    ? new Date(user.subscriptionExpiresAt).toLocaleDateString("it-IT", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fatturazione</CardTitle>
        <CardDescription>Gestisci il tuo abbonamento e i dettagli di pagamento.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50">
          <Crown className={`h-5 w-5 ${isPro ? "text-yellow-500" : "text-muted-foreground"}`} />
          <div className="flex-1">
            <p className="font-medium">
              {user?.subscriptionStatus === "project_room" ? "Piano Project Room" : isPro ? "Piano Premium" : "Piano Free"}
            </p>
            {user?.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) > new Date() && (
              <p className="text-sm text-muted-foreground">
                Il periodo di prova scade il <strong>{trialEnd}</strong>
              </p>
            )}
            {(user?.subscriptionStatus === "premium" || user?.subscriptionStatus === "project_room") && (
              <p className="text-sm text-muted-foreground">
                Il tuo abbonamento è attivo.
              </p>
            )}
            {!isPro && (
              <p className="text-sm text-muted-foreground">
                Passa a Premium o Project Room per sbloccare tutte le funzionalità.
              </p>
            )}
          </div>
        </div>

        {!isPro && (
          <div className="grid grid-cols-2 gap-3">
            <Button
              onClick={() => upgradeMutation.mutate("premium")}
              disabled={upgradeMutation.isPending}
              variant="outline"
              data-testid="button-upgrade-premium"
            >
              {upgradeMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Prova Premium - 7 giorni gratis
            </Button>
            <Button
              onClick={() => upgradeMutation.mutate("project_room")}
              disabled={upgradeMutation.isPending}
              data-testid="button-upgrade-project-room"
            >
              {upgradeMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Prova Project Room - 7 giorni gratis
            </Button>
          </div>
        )}
        {user?.subscriptionStatus === "premium" && (
          <Button
            onClick={() => upgradeMutation.mutate("project_room")}
            disabled={upgradeMutation.isPending}
            className="w-full"
            data-testid="button-upgrade-to-project-room"
          >
            {upgradeMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Passa a Project Room €99/mese
          </Button>
        )}
        {isPro && hasStripe && (
          <Button
            onClick={() => portalMutation.mutate()}
            disabled={portalMutation.isPending}
            variant="outline"
            className="w-full"
            data-testid="button-manage-subscription"
          >
            {portalMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Gestisci abbonamento
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function DeleteSection() {
  const { toast } = useToast();
  const [confirmText, setConfirmText] = useState("");

  const handleDelete = () => {
    if (confirmText.toLowerCase() !== "delete") {
      toast({
        title: "Confirmation Required",
        description: "Please type 'delete' to confirm account deletion.",
        variant: "destructive",
      });
      return;
    }
    toast({
      title: "Account Deletion",
      description: "Please contact support to delete your account.",
    });
  };

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="text-destructive flex items-center gap-2 flex-wrap">
          <AlertTriangle className="h-5 w-5" />
          Delete Account
        </CardTitle>
        <CardDescription>
          Permanently delete your account and all associated data.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-4 rounded-lg bg-destructive/10 text-sm">
          <p className="font-medium text-destructive">Warning: This action cannot be undone.</p>
          <p className="mt-1 text-muted-foreground">
            All your documents, settings, and subscription will be permanently deleted.
          </p>
        </div>
        <div className="space-y-2">
          <Label>Type "delete" to confirm</Label>
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="delete"
            data-testid="input-delete-confirm"
          />
        </div>
        <Button
          variant="destructive"
          onClick={handleDelete}
          disabled={confirmText.toLowerCase() !== "delete"}
          className="w-full"
          data-testid="button-delete-account"
        >
          Delete My Account
        </Button>
      </CardContent>
    </Card>
  );
}

function ReferralSection({ user }: { user?: UserType }) {
  const { toast } = useToast();

  const { data: referralData, isLoading } = useQuery<{
    referralCode: string;
    freeMonthsEarned: number;
    totalReferrals: number;
    maxFreeMonths: number;
  }>({
    queryKey: ["/api/referrals"],
    enabled: !!user,
  });

  const code = referralData?.referralCode || (user as any)?.referralCode || "";
  const referralLink = code
    ? `${window.location.origin}/auth?ref=${code}`
    : "";

  const monthsEarned = referralData?.freeMonthsEarned ?? parseInt((user as any)?.freeMonthsEarned || "0", 10);
  const maxMonths = referralData?.maxFreeMonths ?? 6;
  const totalReferrals = referralData?.totalReferrals ?? 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 flex-wrap">
            <Gift className="h-5 w-5" />
            Porta un Amico
          </CardTitle>
          <CardDescription>
            Invita i tuoi amici su FoolShare e guadagna mesi gratuiti della piattaforma.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 rounded-lg bg-muted/50 space-y-2">
            <p className="text-sm font-medium">Come funziona:</p>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>1. Condividi il tuo link personale con i tuoi contatti</li>
              <li>2. Quando un amico si registra tramite il tuo link, guadagni 1 mese gratis</li>
              <li>3. Puoi accumulare fino a {maxMonths} mesi gratuiti</li>
            </ul>
          </div>

          <div className="space-y-2">
            <Label>Il tuo link di invito</Label>
            {isLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm text-muted-foreground">Caricamento...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={referralLink}
                  className="font-mono text-sm"
                  data-testid="input-referral-link"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    navigator.clipboard.writeText(referralLink);
                    toast({ title: "Link copiato!", description: "Condividilo con i tuoi amici." });
                  }}
                  data-testid="button-copy-referral"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>I tuoi progressi</CardTitle>
          <CardDescription>
            Hai invitato {totalReferrals} {totalReferrals === 1 ? "amico" : "amici"} e guadagnato {monthsEarned} {monthsEarned === 1 ? "mese" : "mesi"} gratuiti.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-sm text-muted-foreground">
              Progressi: <span className="font-semibold text-foreground">{monthsEarned}</span> / {maxMonths} mesi
            </span>
            <Badge variant="secondary">{Math.round((monthsEarned / maxMonths) * 100)}%</Badge>
          </div>
          <div className="w-full bg-muted rounded-full h-3">
            <div
              className="bg-primary h-3 rounded-full transition-all"
              style={{ width: `${Math.min(100, (monthsEarned / maxMonths) * 100)}%` }}
            />
          </div>
          <div className="grid grid-cols-6 gap-1">
            {Array.from({ length: maxMonths }).map((_, i) => (
              <div
                key={i}
                className={`h-2 rounded-full ${i < monthsEarned ? "bg-primary" : "bg-muted"}`}
                data-testid={`referral-month-${i}`}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function UploadSettingsSection({ user, isPro }: { user?: UserType; isPro: boolean }) {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    visibility: user?.defaultVisibility || "standard",
    allowDownload: user?.defaultAllowDownload === "true",
    allowIndexing: user?.defaultAllowIndexing === "true",
    allowCopying: user?.defaultAllowCopying === "true",
    allowEmbedding: user?.defaultAllowEmbedding || "any",
    applyToExisting: false,
  });

  const saveMutation = useMutation({
    mutationFn: async (data: typeof settings) => {
      const res = await apiRequest("PATCH", "/api/user/settings", {
        defaultVisibility: data.visibility,
        defaultAllowDownload: data.allowDownload ? "true" : "false",
        defaultAllowIndexing: data.allowIndexing ? "true" : "false",
        defaultAllowCopying: data.allowCopying ? "true" : "false",
        defaultAllowEmbedding: data.allowEmbedding,
        applyToExisting: data.applyToExisting,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({ title: "Settings saved", description: "Your upload defaults have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not save settings.", variant: "destructive" });
    },
  });

  if (!isPro) {
    return <ProFeatureGate feature="Default Upload Settings" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Default Upload Settings</CardTitle>
        <CardDescription>
          These settings will be automatically applied to all new document uploads.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label>Visibility</Label>
          <Select
            value={settings.visibility}
            onValueChange={(v) => setSettings((s) => ({ ...s, visibility: v }))}
          >
            <SelectTrigger data-testid="select-visibility">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standard">Standard - Richiede registrazione (Sicurezza Base)</SelectItem>
              <SelectItem value="public">Public - Chiunque con il link (Meno Sicuro)</SelectItem>
              <SelectItem value="private">Private - Protetto da password (Sicurezza Media)</SelectItem>
              <SelectItem value="limited">Limited - Solo email specifiche (Massima Sicurezza)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label>Allow downloading</Label>
            <p className="text-sm text-muted-foreground">Users can download the document</p>
          </div>
          <Switch
            checked={settings.allowDownload}
            onCheckedChange={(c) => setSettings((s) => ({ ...s, allowDownload: c }))}
            data-testid="switch-allow-download"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label>Allow indexing by search engines</Label>
            <p className="text-sm text-muted-foreground">Document appears in search results</p>
          </div>
          <Switch
            checked={settings.allowIndexing}
            onCheckedChange={(c) => setSettings((s) => ({ ...s, allowIndexing: c }))}
            data-testid="switch-allow-indexing"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label>Allow copying text</Label>
            <p className="text-sm text-muted-foreground">Users can select and copy text</p>
          </div>
          <Switch
            checked={settings.allowCopying}
            onCheckedChange={(c) => setSettings((s) => ({ ...s, allowCopying: c }))}
            data-testid="switch-allow-copying"
          />
        </div>

        <div className="space-y-2">
          <Label>Allow embedding</Label>
          <Select
            value={settings.allowEmbedding}
            onValueChange={(v) => setSettings((s) => ({ ...s, allowEmbedding: v }))}
          >
            <SelectTrigger data-testid="select-embedding">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any Website</SelectItem>
              <SelectItem value="none">None</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Separator />

        <div className="flex items-center gap-2">
          <Switch
            checked={settings.applyToExisting}
            onCheckedChange={(c) => setSettings((s) => ({ ...s, applyToExisting: c }))}
            data-testid="switch-apply-existing"
          />
          <Label className="cursor-pointer">Apply to all existing documents</Label>
        </div>

        <Button
          onClick={() => saveMutation.mutate(settings)}
          disabled={saveMutation.isPending}
          className="w-full"
          data-testid="button-save-upload-settings"
        >
          {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Save
        </Button>
      </CardContent>
    </Card>
  );
}

function AppearanceSection({ user, isPro }: { user?: UserType; isPro: boolean }) {
  const { toast } = useToast();
  const [settings, setSettings] = useState({
    colorTheme: user?.colorTheme || "dark",
    logoType: user?.logoType || "default",
    customLogoUrl: user?.customLogoUrl || "",
    hideShareButton: user?.hideShareButton === "true",
    hideDownloadButton: user?.hideDownloadButton === "true",
    hideEmbedLink: user?.hideEmbedLink === "true",
  });

  const saveMutation = useMutation({
    mutationFn: async (data: typeof settings) => {
      const res = await apiRequest("PATCH", "/api/user/settings", {
        colorTheme: data.colorTheme,
        logoType: data.logoType,
        customLogoUrl: data.customLogoUrl || null,
        hideShareButton: data.hideShareButton ? "true" : "false",
        hideDownloadButton: data.hideDownloadButton ? "true" : "false",
        hideEmbedLink: data.hideEmbedLink ? "true" : "false",
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({ title: "Settings saved", description: "Your appearance settings have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not save settings.", variant: "destructive" });
    },
  });

  if (!isPro) {
    return <ProFeatureGate feature="Customize Appearance" />;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Custom Appearance</CardTitle>
          <CardDescription>
            Customize the appearance of your shared documents.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Color Theme</Label>
            <div className="flex gap-2">
              <Button
                variant={settings.colorTheme === "dark" ? "default" : "outline"}
                onClick={() => setSettings((s) => ({ ...s, colorTheme: "dark" }))}
                data-testid="button-theme-dark"
              >
                Dark
              </Button>
              <Button
                variant={settings.colorTheme === "bright" ? "default" : "outline"}
                onClick={() => setSettings((s) => ({ ...s, colorTheme: "bright" }))}
                data-testid="button-theme-bright"
              >
                Bright
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Logo</Label>
            <div className="flex gap-2">
              <Button
                variant={settings.logoType === "default" ? "default" : "outline"}
                onClick={() => setSettings((s) => ({ ...s, logoType: "default" }))}
                data-testid="button-logo-default"
              >
                Default
              </Button>
              <Button
                variant={settings.logoType === "none" ? "default" : "outline"}
                onClick={() => setSettings((s) => ({ ...s, logoType: "none" }))}
                data-testid="button-logo-none"
              >
                None
              </Button>
              <Button
                variant={settings.logoType === "custom" ? "default" : "outline"}
                onClick={() => setSettings((s) => ({ ...s, logoType: "custom" }))}
                data-testid="button-logo-custom"
              >
                Custom
              </Button>
            </div>
            {settings.logoType === "custom" && (
              <Input
                placeholder="Logo URL"
                value={settings.customLogoUrl}
                onChange={(e) => setSettings((s) => ({ ...s, customLogoUrl: e.target.value }))}
                className="mt-2"
                data-testid="input-logo-url"
              />
            )}
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Hide Share Button</Label>
            </div>
            <Switch
              checked={settings.hideShareButton}
              onCheckedChange={(c) => setSettings((s) => ({ ...s, hideShareButton: c }))}
              data-testid="switch-hide-share"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Hide Download Button</Label>
              <p className="text-sm text-muted-foreground">
                Downloading can be disabled per document in default settings.
              </p>
            </div>
            <Switch
              checked={settings.hideDownloadButton}
              onCheckedChange={(c) => setSettings((s) => ({ ...s, hideDownloadButton: c }))}
              data-testid="switch-hide-download"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label>Hide Embed External Window Link</Label>
              <p className="text-sm text-muted-foreground">
                Used when embedding documents.
              </p>
            </div>
            <Switch
              checked={settings.hideEmbedLink}
              onCheckedChange={(c) => setSettings((s) => ({ ...s, hideEmbedLink: c }))}
              data-testid="switch-hide-embed"
            />
          </div>

          <Button
            onClick={() => saveMutation.mutate(settings)}
            disabled={saveMutation.isPending}
            className="w-full"
            data-testid="button-save-appearance"
          >
            {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save
          </Button>
        </CardContent>
      </Card>

      {/* Preview Card */}
      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`rounded-lg border p-4 ${settings.colorTheme === "dark" ? "bg-zinc-900" : "bg-white"}`}>
            <div className={`flex items-center justify-between mb-4 ${settings.colorTheme === "dark" ? "text-white" : "text-black"}`}>
              <span className="font-medium">document.pdf</span>
              <div className="flex items-center gap-2">
                {!settings.hideDownloadButton && (
                  <span className="text-sm opacity-70">Download</span>
                )}
                <span className="text-sm opacity-50">Menu</span>
              </div>
            </div>
            <div className={`aspect-[4/3] rounded border ${settings.colorTheme === "dark" ? "bg-zinc-800 border-zinc-700" : "bg-gray-100 border-gray-200"}`}>
              <div className="flex items-center justify-center h-full">
                <span className={`text-sm ${settings.colorTheme === "dark" ? "text-zinc-500" : "text-gray-400"}`}>
                  Document Preview
                </span>
              </div>
            </div>
            <div className={`flex items-center justify-center mt-4 gap-2 ${settings.colorTheme === "dark" ? "text-white" : "text-black"}`}>
              <span className="text-sm opacity-70">1 / 1</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DomainSection({ user, isPro }: { user?: UserType; isPro: boolean }) {
  const { toast } = useToast();
  const [domainType, setDomainType] = useState<"default" | "subdomain">(
    user?.subdomain ? "subdomain" : "default"
  );
  const [subdomain, setSubdomain] = useState(user?.subdomain || "");

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", "/api/user/settings", {
        subdomain: domainType === "subdomain" ? subdomain : null,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({ title: "Settings saved", description: "Your domain settings have been updated." });
    },
    onError: () => {
      toast({ title: "Error", description: "Could not save settings.", variant: "destructive" });
    },
  });

  if (!isPro) {
    return <ProFeatureGate feature="Custom Domain" />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Custom Domain</CardTitle>
        <CardDescription>
          Set a custom subdomain for your documents.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <Label>Domain</Label>
          <div className="space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="radio"
                checked={domainType === "default"}
                onChange={() => setDomainType("default")}
                className="mt-1"
              />
              <div>
                <p className="font-medium">Default</p>
                <p className="text-sm text-muted-foreground">www.foolshare.xyz</p>
              </div>
            </label>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="radio"
                checked={domainType === "subdomain"}
                onChange={() => setDomainType("subdomain")}
                className="mt-1"
              />
              <div>
                <p className="font-medium">Subdomain</p>
                <p className="text-sm text-muted-foreground">yourcompany.foolshare.xyz</p>
              </div>
            </label>
          </div>
        </div>

        {domainType === "subdomain" && (
          <div className="space-y-2">
            <Label>Choose Subdomain</Label>
            <p className="text-sm text-muted-foreground">
              Custom foolshare.xyz subdomain for your documents.
            </p>
            <div className="flex items-center gap-2">
              <Input
                value={subdomain}
                onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                placeholder="yourcompany"
                data-testid="input-subdomain"
              />
              <span className="text-muted-foreground shrink-0">.foolshare.xyz</span>
            </div>
          </div>
        )}

        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || (domainType === "subdomain" && !subdomain)}
          className="w-full"
          data-testid="button-save-domain"
        >
          {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Save
        </Button>
      </CardContent>
    </Card>
  );
}

function CompanySection({ user }: { user?: UserType }) {
  const { toast } = useToast();
  const [companyName, setCompanyName] = useState(user?.companyName || "");
  const [companyAddress, setCompanyAddress] = useState(user?.companyAddress || "");
  const [companyVat, setCompanyVat] = useState(user?.companyVat || "");
  const [companyTaxCode, setCompanyTaxCode] = useState(user?.companyTaxCode || "");
  const [companyLegalRep, setCompanyLegalRep] = useState(user?.companyLegalRep || "");
  const [companyRole, setCompanyRole] = useState(user?.companyRole || "");
  const [companyEmail, setCompanyEmail] = useState(user?.companyEmail || "");
  const [companyPec, setCompanyPec] = useState(user?.companyPec || "");

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", "/api/user/settings", {
        companyName: companyName || null,
        companyAddress: companyAddress || null,
        companyVat: companyVat || null,
        companyTaxCode: companyTaxCode || null,
        companyLegalRep: companyLegalRep || null,
        companyRole: companyRole || null,
        companyEmail: companyEmail || null,
        companyPec: companyPec || null,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({ title: "Salvato", description: "I dati aziendali sono stati aggiornati." });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile salvare i dati aziendali.", variant: "destructive" });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dati Azienda</CardTitle>
        <CardDescription>
          Questi dati verranno utilizzati come parte divulgante nel template NDA standard.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Ragione Sociale</Label>
          <Input
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Nome della società"
            data-testid="input-company-name"
          />
        </div>

        <div className="space-y-2">
          <Label>Sede Legale</Label>
          <Input
            value={companyAddress}
            onChange={(e) => setCompanyAddress(e.target.value)}
            placeholder="Indirizzo della sede legale"
            data-testid="input-company-address"
          />
        </div>

        <div className="space-y-2">
          <Label>P.IVA</Label>
          <Input
            value={companyVat}
            onChange={(e) => setCompanyVat(e.target.value)}
            placeholder="Partita IVA"
            data-testid="input-company-vat"
          />
        </div>

        <div className="space-y-2">
          <Label>Codice Fiscale</Label>
          <Input
            value={companyTaxCode}
            onChange={(e) => setCompanyTaxCode(e.target.value)}
            placeholder="Codice Fiscale"
            data-testid="input-company-tax-code"
          />
        </div>

        <div className="space-y-2">
          <Label>Legale Rappresentante</Label>
          <Input
            value={companyLegalRep}
            onChange={(e) => setCompanyLegalRep(e.target.value)}
            placeholder="Nome e cognome del legale rappresentante"
            data-testid="input-company-legal-rep"
          />
          <p className="text-sm text-muted-foreground">Se lasciato vuoto, verrà usato il nome dell'account ({user?.firstName} {user?.lastName}).</p>
        </div>

        <div className="space-y-2">
          <Label>Ruolo</Label>
          <Input
            value={companyRole}
            onChange={(e) => setCompanyRole(e.target.value)}
            placeholder="es. CEO, CTO, Amministratore Delegato"
            data-testid="input-company-role"
          />
        </div>

        <div className="space-y-2">
          <Label>Email</Label>
          <Input
            value={companyEmail}
            onChange={(e) => setCompanyEmail(e.target.value)}
            placeholder="Email aziendale"
            data-testid="input-company-email"
          />
          <p className="text-sm text-muted-foreground">Se lasciato vuoto, verrà usata l'email dell'account ({user?.email}).</p>
        </div>

        <div className="space-y-2">
          <Label>PEC</Label>
          <Input
            value={companyPec}
            onChange={(e) => setCompanyPec(e.target.value)}
            placeholder="Indirizzo PEC (opzionale)"
            data-testid="input-company-pec"
          />
          <p className="text-sm text-muted-foreground">Opzionale.</p>
        </div>

        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          className="w-full"
          data-testid="button-save-company"
        >
          {saveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Salva
        </Button>
      </CardContent>
    </Card>
  );
}

function ProFeatureGate({ feature }: { feature: string }) {
  return (
    <Card>
      <CardContent className="py-12">
        <div className="text-center space-y-4">
          <Crown className="h-12 w-12 mx-auto text-yellow-500" />
          <h3 className="text-lg font-semibold">{feature}</h3>
          <p className="text-muted-foreground max-w-sm mx-auto">
            This feature is available for Pro subscribers. Upgrade to unlock all premium features.
          </p>
          <Button asChild>
            <a href="/pricing">Upgrade to Pro</a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
