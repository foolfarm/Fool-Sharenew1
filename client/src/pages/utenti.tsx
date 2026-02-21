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
} from "lucide-react";

interface DirectoryUser {
  id: string;
  nickname: string | null;
  firstName: string | null;
  lastName: string | null;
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
  usePageMeta("Directory Utenti | FoolShare", "Cerca utenti per nickname e condividi documenti.");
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
      (u.firstName && u.firstName.toLowerCase().includes(q)) ||
      (u.lastName && u.lastName.toLowerCase().includes(q)) ||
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
    return [u.firstName, u.lastName]
      .filter(Boolean)
      .map((n) => n!.charAt(0).toUpperCase())
      .join("") || (u.nickname?.charAt(0).toUpperCase() || "U");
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
            <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Directory Utenti</h1>
          </div>
          <p className="text-muted-foreground" data-testid="text-page-description">
            Cerca un utente per nickname e condividi direttamente un documento.
          </p>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cerca per nickname, nome o azienda..."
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
                      <p className="text-sm text-muted-foreground truncate" data-testid={`text-fullname-${u.id}`}>
                        {[u.firstName, u.lastName].filter(Boolean).join(" ")}
                      </p>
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
