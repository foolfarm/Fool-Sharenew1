import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Link } from "wouter";
import {
  Search,
  Send,
  ArrowLeft,
  Users,
  Building2,
  Copy,
  Check,
  ExternalLink,
  AtSign,
  Settings,
  Share2,
} from "lucide-react";

interface DirectoryUser {
  id: string;
  nickname: string | null;
  profileImageUrl: string | null;
  companyName: string | null;
}

interface UserDocument {
  id: string;
  title: string;
  shareId: string;
  originalFilename: string;
}

export default function UtentiPage() {
  usePageMeta("Community | FoolShare", "Cerca utenti per nickname e condividi documenti.");
  const { user } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<DirectoryUser | null>(null);
  const [selectedDocId, setSelectedDocId] = useState("");
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareResult, setShareResult] = useState<{ shareLink: string; recipientNickname: string } | null>(null);

  const { data: users = [], isLoading } = useQuery<DirectoryUser[]>({
    queryKey: ["/api/users/directory"],
    enabled: !!user,
  });

  const { data: myDocs = [] } = useQuery<UserDocument[]>({
    queryKey: ["/api/documents"],
    enabled: !!user && shareDialogOpen,
  });

  const shareMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/documents/share-to-user", {
        documentId: selectedDocId,
        recipientUserId: selectedUser?.id,
      });
      return res.json();
    },
    onSuccess: (data) => {
      setShareResult({ shareLink: data.shareLink, recipientNickname: data.recipientNickname });
      toast({ title: "Documento condiviso", description: `Link pronto per ${data.recipientNickname}` });
    },
    onError: (error: any) => {
      toast({ title: "Errore", description: error.message || "Impossibile condividere il documento.", variant: "destructive" });
    },
  });

  const filteredUsers = users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (u.nickname && u.nickname.toLowerCase().includes(q)) ||
      (u.companyName && u.companyName.toLowerCase().includes(q))
    );
  });

  const openShareDialog = (u: DirectoryUser) => {
    setSelectedUser(u);
    setSelectedDocId("");
    setShareResult(null);
    setCopied(false);
    setShareDialogOpen(true);
  };

  const handleCopyLink = async () => {
    if (!shareResult) return;
    const fullLink = `${window.location.origin}${shareResult.shareLink}`;
    await navigator.clipboard.writeText(fullLink);
    setCopied(true);
    toast({ title: "Link copiato" });
    setTimeout(() => setCopied(false), 2000);
  };

  const getInitials = (u: DirectoryUser) => {
    if (u.nickname) {
      return u.nickname.charAt(0).toUpperCase();
    }
    return "U";
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Effettua il login per accedere alla directory utenti.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" data-testid="button-back-dashboard">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Dashboard
              </Button>
            </Link>
            <FoolShareLogo size="sm" />
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Users className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Community</h1>
          </div>
          <p className="text-muted-foreground" data-testid="text-page-description">
            La community di FoolShare ti permette di trovare altri utenti e condividere documenti in modo diretto e sicuro.
          </p>
        </div>

        <Card className="mb-8 bg-muted/30 border-dashed" data-testid="card-how-it-works">
          <CardContent className="p-5 sm:p-6">
            <h2 className="text-base font-semibold mb-4">Come funziona</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="flex gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <AtSign className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium mb-0.5">Nickname univoco</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Ogni utente registrato riceve un nickname univoco che lo identifica sulla piattaforma.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <Settings className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium mb-0.5">Personalizzabile</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Puoi modificare il tuo nickname in qualsiasi momento dalle impostazioni del tuo profilo.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="shrink-0 w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                  <Share2 className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium mb-0.5">Condividi documenti</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Cerca un utente per nickname e inviagli un documento direttamente con un click.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cerca per nickname o azienda..."
            className="pl-10"
            data-testid="input-search-users"
          />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-12">
            <Users className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
            <p className="text-muted-foreground" data-testid="text-no-results">
              {search ? "Nessun utente trovato per la ricerca." : "Nessun utente registrato nella directory."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUsers.map((u) => (
              <Card
                key={u.id}
                className="transition-all duration-200 hover:shadow-md cursor-pointer"
                data-testid={`card-user-${u.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      {u.profileImageUrl && <AvatarImage src={u.profileImageUrl} alt={u.nickname || ""} />}
                      <AvatarFallback className="text-sm">{getInitials(u)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate" data-testid={`text-nickname-${u.id}`}>
                          @{u.nickname}
                        </p>
                        {u.id === user?.id && (
                          <Badge variant="secondary" className="text-xs shrink-0">Tu</Badge>
                        )}
                      </div>
                      {u.companyName && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Building2 className="w-3 h-3 text-muted-foreground" />
                          <p className="text-xs text-muted-foreground truncate">{u.companyName}</p>
                        </div>
                      )}
                    </div>
                    {u.id !== user?.id && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openShareDialog(u)}
                        data-testid={`button-share-to-${u.id}`}
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="mt-6 text-sm text-muted-foreground text-center">
          {filteredUsers.length} {filteredUsers.length === 1 ? "utente" : "utenti"} {search ? "trovati" : "registrati"}
        </div>
      </main>

      <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invia Documento</DialogTitle>
            <DialogDescription>
              Seleziona un documento da condividere con @{selectedUser?.nickname}
            </DialogDescription>
          </DialogHeader>

          {shareResult ? (
            <div className="space-y-4 py-2">
              <div className="rounded-lg border p-4 space-y-3">
                <p className="text-sm font-medium">Link di condivisione pronto:</p>
                <div className="flex items-center gap-2">
                  <Input
                    value={`${window.location.origin}${shareResult.shareLink}`}
                    readOnly
                    className="text-xs"
                    data-testid="input-share-link"
                  />
                  <Button size="sm" variant="outline" onClick={handleCopyLink} data-testid="button-copy-link">
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Condividi questo link con @{shareResult.recipientNickname} o inviaglielo via email.
                </p>
              </div>
              <div className="flex gap-2">
                <Link href={shareResult.shareLink} className="flex-1">
                  <Button variant="outline" className="w-full" data-testid="button-open-link">
                    <ExternalLink className="w-4 h-4 mr-1" />
                    Apri documento
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>Documento</Label>
                <Select value={selectedDocId} onValueChange={setSelectedDocId}>
                  <SelectTrigger data-testid="select-document">
                    <SelectValue placeholder="Seleziona un documento..." />
                  </SelectTrigger>
                  <SelectContent>
                    {myDocs.map((doc) => (
                      <SelectItem key={doc.id} value={doc.id}>
                        {doc.title || doc.originalFilename}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <DialogFooter>
            {shareResult ? (
              <Button onClick={() => setShareDialogOpen(false)} data-testid="button-close-share">
                Chiudi
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setShareDialogOpen(false)} data-testid="button-cancel-share">
                  Annulla
                </Button>
                <Button
                  onClick={() => shareMutation.mutate()}
                  disabled={!selectedDocId || shareMutation.isPending}
                  data-testid="button-send-document"
                >
                  {shareMutation.isPending ? "Invio..." : "Invia"}
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
