import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FileText, Search, Users, Crown, Shield, ArrowLeft, Pencil, Trash2, Mail, BarChart3, FolderOpen, Briefcase, Handshake, HardDrive, Clock, Loader2 } from "lucide-react";
import { Link } from "wouter";
import type { User } from "@shared/schema";

interface UserStats {
  documentsCount: number;
  totalFileSize: number;
  foldersCount: number;
  fundingRoomsCount: number;
  maRoomsCount: number;
  lastLogin: string | null;
  createdAt: string | null;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Mai";
  return new Date(dateStr).toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminPage() {
  const { user: authUser } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    subscriptionStatus: "free",
    storageTier: "default",
    isAdmin: "false",
    trialDays: 60,
  });

  // Check if current user is admin
  const { data: currentUser, isLoading: loadingCurrentUser } = useQuery<User>({
    queryKey: ["/api/me"],
  });

  // Get all users (only if admin)
  const { data: users, isLoading: loadingUsers } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    enabled: currentUser?.isAdmin === "true",
  });

  interface PlatformStats {
    totals: { documents: number; totalFileSize: number; folders: number; fundingRooms: number; maRooms: number };
    lastRegisteredUser: { firstName: string | null; lastName: string | null; email: string | null; createdAt: string } | null;
    lastActiveUser: { firstName: string | null; lastName: string | null; email: string | null; updatedAt: string } | null;
    lastFolder: { name: string; createdAt: string; user: { firstName: string | null; lastName: string | null; email: string | null } } | null;
    lastFundingRoom: { name: string; createdAt: string; user: { firstName: string | null; lastName: string | null; email: string | null } } | null;
    lastMaRoom: { name: string; createdAt: string; user: { firstName: string | null; lastName: string | null; email: string | null } } | null;
    lastDocument: { title: string; createdAt: string; user: { firstName: string | null; lastName: string | null; email: string | null } } | null;
    topUploaders: Array<{ firstName: string | null; lastName: string | null; email: string | null; documentsCount: number; totalSize: number }>;
  }

  const { data: platformStats } = useQuery<PlatformStats>({
    queryKey: ["/api/admin/platform-stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/platform-stats");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: currentUser?.isAdmin === "true",
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<User> }) => {
      const res = await apiRequest("PATCH", `/api/admin/users/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setEditingUser(null);
      toast({ title: "Utente aggiornato" });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile aggiornare l'utente", variant: "destructive" });
    },
  });

  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [statsUser, setStatsUser] = useState<User | null>(null);

  const { data: userStats, isLoading: loadingStats } = useQuery<UserStats>({
    queryKey: ["/api/admin/users", statsUser?.id, "stats"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/users/${statsUser!.id}/stats`);
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
    enabled: !!statsUser,
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      setDeletingUserId(id);
      const res = await apiRequest("DELETE", `/api/admin/users/${id}`);
      return res.json();
    },
    onSuccess: () => {
      setDeletingUserId(null);
      setUserToDelete(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({ title: "Utente eliminato" });
    },
    onError: () => {
      setDeletingUserId(null);
      setUserToDelete(null);
      toast({ title: "Errore", description: "Impossibile eliminare l'utente", variant: "destructive" });
    },
  });

  const handleDelete = (user: User) => {
    if (user.id === authUser?.id) {
      toast({ title: "Errore", description: "Non puoi eliminare il tuo stesso account", variant: "destructive" });
      return;
    }
    setUserToDelete(user);
  };

  const confirmDelete = () => {
    if (userToDelete) {
      deleteUserMutation.mutate(userToDelete.id);
    }
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setEditForm({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      email: user.email || "",
      subscriptionStatus: user.subscriptionStatus || "free",
      storageTier: (user as any).storageTier || "default",
      isAdmin: user.isAdmin || "false",
      trialDays: 60,
    });
  };

  const handleSave = () => {
    if (editingUser) {
      const data: any = { ...editForm };
      if (data.subscriptionStatus !== "trial") {
        delete data.trialDays;
      }
      if (data.subscriptionStatus === "free") {
        data.storageTier = "default";
      }
      updateUserMutation.mutate({
        id: editingUser.id,
        data,
      });
    }
  };

  // Loading state
  if (loadingCurrentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Skeleton className="w-64 h-8" />
      </div>
    );
  }

  // Not logged in
  if (!authUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-lg font-medium mb-2">Accesso richiesto</h1>
          <p className="text-sm text-muted-foreground mb-4">Effettua il login per continuare</p>
          <Link href="/auth">
            <Button size="sm">Accedi</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Not admin
  if (currentUser?.isAdmin !== "true") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-lg font-medium mb-2">Accesso negato</h1>
          <p className="text-sm text-muted-foreground mb-4">Non hai i permessi per accedere a questa pagina</p>
          <Link href="/">
            <Button size="sm" variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Torna alla home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const filteredUsers = users?.filter((u) =>
    (u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
     u.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
     u.lastName?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const stats = {
    total: users?.length || 0,
    premium: users?.filter(u => u.subscriptionStatus === "premium" || u.subscriptionStatus === "project_room").length || 0,
    trial: users?.filter(u => u.subscriptionStatus === "trial").length || 0,
    free: users?.filter(u => !u.subscriptionStatus || u.subscriptionStatus === "free").length || 0,
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-3">
              <Link href="/">
                <Button size="icon" variant="ghost" className="h-8 w-8">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                <span className="font-medium">Admin</span>
              </div>
            </div>

            <div className="flex-1 max-w-sm">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Cerca utenti..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9"
                  data-testid="input-search-users"
                />
              </div>
            </div>

            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-medium">Admin Panel</h1>
          <Link href="/admin/newsletter">
            <Button variant="outline" size="sm" data-testid="link-admin-newsletter">
              <Mail className="h-4 w-4 mr-2" />
              Newsletter
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="border rounded-lg p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Users className="w-4 h-4" />
              <span className="text-xs">Totale utenti</span>
            </div>
            <p className="text-2xl font-medium">{stats.total}</p>
          </div>
          <div className="border rounded-lg p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Crown className="w-4 h-4" />
              <span className="text-xs">Premium</span>
            </div>
            <p className="text-2xl font-medium">{stats.premium}</p>
          </div>
          <div className="border rounded-lg p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Crown className="w-4 h-4" />
              <span className="text-xs">Trial</span>
            </div>
            <p className="text-2xl font-medium">{stats.trial}</p>
          </div>
          <div className="border rounded-lg p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Users className="w-4 h-4" />
              <span className="text-xs">Free</span>
            </div>
            <p className="text-2xl font-medium">{stats.free}</p>
          </div>
        </div>

        <h2 className="text-lg font-medium mb-4">Utenti</h2>

        {loadingUsers ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : filteredUsers && filteredUsers.length > 0 ? (
          <div className="border rounded-lg divide-y">
            {filteredUsers.map((user) => (
              <div key={user.id} className="flex items-center justify-between p-4 hover-elevate">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={user.profileImageUrl || undefined} />
                    <AvatarFallback className="text-xs">
                      {(user.firstName?.[0] || "") + (user.lastName?.[0] || "") || user.email?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">
                        {user.firstName} {user.lastName}
                      </span>
                      {user.isAdmin === "true" && (
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                          <Shield className="w-3 h-3 mr-1" />
                          Admin
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant={user.subscriptionStatus === "premium" || user.subscriptionStatus === "project_room" || user.subscriptionStatus === "trial" ? "default" : "outline"}>
                    {user.subscriptionStatus === "trial" ? (
                      <>
                        <Crown className="w-3 h-3 mr-1" />
                        Trial
                        {user.subscriptionExpiresAt && (
                          <span className="ml-1 text-xs opacity-70">
                            ({Math.max(0, Math.ceil((new Date(user.subscriptionExpiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))}gg)
                          </span>
                        )}
                      </>
                    ) : user.subscriptionStatus === "premium" || user.subscriptionStatus === "project_room" ? (
                      <>
                        <Crown className="w-3 h-3 mr-1" />
                        Premium
                        {(user as any).storageTier && (user as any).storageTier !== "default" && (
                          <span className="ml-1 text-xs opacity-70">
                            ({(user as any).storageTier === "plus" ? "250MB" : "1GB"})
                          </span>
                        )}
                      </>
                    ) : (
                      "Free"
                    )}
                  </Badge>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setStatsUser(user)}
                    data-testid={`button-stats-user-${user.id}`}
                    title="Statistiche"
                  >
                    <BarChart3 className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleEdit(user)}
                    data-testid={`button-edit-user-${user.id}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(user)}
                    disabled={user.id === authUser?.id || deletingUserId === user.id}
                    data-testid={`button-delete-user-${user.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 border rounded-lg">
            <Users className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Nessun utente trovato</p>
          </div>
        )}

        {platformStats && (
          <>
            <h2 className="text-lg font-medium mt-10 mb-4">Attività Piattaforma</h2>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-6">
              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <FileText className="w-4 h-4" />
                  <span className="text-xs">Documenti totali</span>
                </div>
                <p className="text-2xl font-medium" data-testid="text-platform-docs">{platformStats.totals.documents}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{formatBytes(platformStats.totals.totalFileSize)}</p>
              </div>
              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <FolderOpen className="w-4 h-4" />
                  <span className="text-xs">Sharing Folder</span>
                </div>
                <p className="text-2xl font-medium" data-testid="text-platform-folders">{platformStats.totals.folders}</p>
              </div>
              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Briefcase className="w-4 h-4" />
                  <span className="text-xs">Funding Room</span>
                </div>
                <p className="text-2xl font-medium" data-testid="text-platform-funding">{platformStats.totals.fundingRooms}</p>
              </div>
              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Handshake className="w-4 h-4" />
                  <span className="text-xs">M&A Room</span>
                </div>
                <p className="text-2xl font-medium" data-testid="text-platform-ma">{platformStats.totals.maRooms}</p>
              </div>
              <div className="border rounded-lg p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Users className="w-4 h-4" />
                  <span className="text-xs">Utenti totali</span>
                </div>
                <p className="text-2xl font-medium" data-testid="text-platform-users">{stats.total}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="border rounded-lg p-4 space-y-3">
                <h3 className="text-sm font-medium flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  Ultime attività
                </h3>
                <div className="space-y-2.5 text-sm">
                  {platformStats.lastActiveUser && (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-muted-foreground">Ultimo accesso: </span>
                        <span className="font-medium">{platformStats.lastActiveUser.firstName} {platformStats.lastActiveUser.lastName}</span>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(platformStats.lastActiveUser.updatedAt)}</span>
                    </div>
                  )}
                  {platformStats.lastRegisteredUser && (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-muted-foreground">Ultimo registrato: </span>
                        <span className="font-medium">{platformStats.lastRegisteredUser.firstName} {platformStats.lastRegisteredUser.lastName}</span>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(platformStats.lastRegisteredUser.createdAt)}</span>
                    </div>
                  )}
                  {platformStats.lastDocument && (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-muted-foreground">Ultimo documento: </span>
                        <span className="font-medium">{platformStats.lastDocument.title}</span>
                        <span className="text-muted-foreground text-xs ml-1">di {platformStats.lastDocument.user.firstName} {platformStats.lastDocument.user.lastName}</span>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(platformStats.lastDocument.createdAt)}</span>
                    </div>
                  )}
                  {platformStats.lastFolder && (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-muted-foreground">Ultima cartella: </span>
                        <span className="font-medium">{platformStats.lastFolder.name}</span>
                        <span className="text-muted-foreground text-xs ml-1">di {platformStats.lastFolder.user.firstName} {platformStats.lastFolder.user.lastName}</span>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(platformStats.lastFolder.createdAt)}</span>
                    </div>
                  )}
                  {platformStats.lastFundingRoom && (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-muted-foreground">Ultimo Funding Room: </span>
                        <span className="font-medium">{platformStats.lastFundingRoom.name}</span>
                        <span className="text-muted-foreground text-xs ml-1">di {platformStats.lastFundingRoom.user.firstName} {platformStats.lastFundingRoom.user.lastName}</span>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(platformStats.lastFundingRoom.createdAt)}</span>
                    </div>
                  )}
                  {platformStats.lastMaRoom && (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-muted-foreground">Ultimo M&A Room: </span>
                        <span className="font-medium">{platformStats.lastMaRoom.name}</span>
                        <span className="text-muted-foreground text-xs ml-1">di {platformStats.lastMaRoom.user.firstName} {platformStats.lastMaRoom.user.lastName}</span>
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(platformStats.lastMaRoom.createdAt)}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="border rounded-lg p-4 space-y-3">
                <h3 className="text-sm font-medium flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-muted-foreground" />
                  Top utenti per upload
                </h3>
                {platformStats.topUploaders.length > 0 ? (
                  <div className="space-y-2">
                    {platformStats.topUploaders.map((uploader, i) => (
                      <div key={i} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground w-4">{i + 1}.</span>
                          <span className="font-medium">{uploader.firstName} {uploader.lastName}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {uploader.documentsCount} doc · {formatBytes(uploader.totalSize)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Nessun upload</p>
                )}
              </div>
            </div>
          </>
        )}
      </main>

      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Modifica utente</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-sm">Nome</Label>
                <Input
                  value={editForm.firstName}
                  onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                  className="h-9"
                  data-testid="input-edit-first-name"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm">Cognome</Label>
                <Input
                  value={editForm.lastName}
                  onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                  className="h-9"
                  data-testid="input-edit-last-name"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-sm">Email</Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                className="h-9"
                data-testid="input-edit-email"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm">Piano</Label>
              <Select
                value={editForm.subscriptionStatus}
                onValueChange={(value) => setEditForm({ ...editForm, subscriptionStatus: value })}
              >
                <SelectTrigger className="h-9" data-testid="select-subscription-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free (10 MB)</SelectItem>
                  <SelectItem value="trial">Trial (Full Access)</SelectItem>
                  <SelectItem value="premium">Premium (€49/mese)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {editForm.subscriptionStatus === "trial" && (
              <div className="space-y-2">
                <Label className="text-sm">Durata Trial (giorni)</Label>
                <Input
                  type="number"
                  min={1}
                  max={365}
                  value={editForm.trialDays}
                  onChange={(e) => setEditForm({ ...editForm, trialDays: parseInt(e.target.value) || 60 })}
                  className="h-9"
                  data-testid="input-trial-days"
                />
              </div>
            )}

            {(editForm.subscriptionStatus === "premium" || editForm.subscriptionStatus === "project_room" || editForm.subscriptionStatus === "trial") && (
              <div className="space-y-2">
                <Label className="text-sm">Storage</Label>
                <Select
                  value={editForm.storageTier}
                  onValueChange={(value) => setEditForm({ ...editForm, storageTier: value })}
                >
                  <SelectTrigger className="h-9" data-testid="select-storage-tier">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default (100 MB)</SelectItem>
                    <SelectItem value="plus">Plus (250 MB — €99/mese)</SelectItem>
                    <SelectItem value="business">Business (1 GB — €199/mese)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-sm">Ruolo</Label>
              <Select
                value={editForm.isAdmin}
                onValueChange={(value) => setEditForm({ ...editForm, isAdmin: value })}
              >
                <SelectTrigger className="h-9" data-testid="select-is-admin">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="false">Utente</SelectItem>
                  <SelectItem value="true">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingUser(null)}
                className="flex-1"
              >
                Annulla
              </Button>
              <Button
                size="sm"
                onClick={handleSave}
                disabled={updateUserMutation.isPending}
                className="flex-1"
                data-testid="button-save-user"
              >
                {updateUserMutation.isPending ? "Salvataggio..." : "Salva"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Conferma eliminazione</DialogTitle>
            <DialogDescription>
              Sei sicuro di voler eliminare <strong>{userToDelete?.firstName} {userToDelete?.lastName}</strong> ({userToDelete?.email})? Tutti i documenti e dati dell'utente verranno eliminati permanentemente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setUserToDelete(null)}
              data-testid="button-cancel-delete"
            >
              Annulla
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={confirmDelete}
              disabled={deleteUserMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteUserMutation.isPending ? "Eliminazione..." : "Elimina"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!statsUser} onOpenChange={(open) => !open && setStatsUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              Statistiche — {statsUser?.firstName} {statsUser?.lastName}
            </DialogTitle>
            <DialogDescription>{statsUser?.email}</DialogDescription>
          </DialogHeader>

          {loadingStats ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : userStats ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="text-xs">Ultimo accesso</span>
                  </div>
                  <p className="text-sm font-medium" data-testid="text-last-login">{formatDate(userStats.lastLogin)}</p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="text-xs">Registrato il</span>
                  </div>
                  <p className="text-sm font-medium" data-testid="text-created-at">{formatDate(userStats.createdAt)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <FileText className="w-3.5 h-3.5" />
                    <span className="text-xs">Documenti</span>
                  </div>
                  <p className="text-sm font-medium" data-testid="text-docs-count">{userStats.documentsCount}</p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <HardDrive className="w-3.5 h-3.5" />
                    <span className="text-xs">Spazio usato</span>
                  </div>
                  <p className="text-sm font-medium" data-testid="text-total-size">{formatBytes(userStats.totalFileSize)}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span className="text-xs">Cartelle</span>
                  </div>
                  <p className="text-sm font-medium" data-testid="text-folders-count">{userStats.foldersCount}</p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Briefcase className="w-3.5 h-3.5" />
                    <span className="text-xs">Funding</span>
                  </div>
                  <p className="text-sm font-medium" data-testid="text-funding-count">{userStats.fundingRoomsCount}</p>
                </div>
                <div className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Handshake className="w-3.5 h-3.5" />
                    <span className="text-xs">M&A</span>
                  </div>
                  <p className="text-sm font-medium" data-testid="text-ma-count">{userStats.maRoomsCount}</p>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
