import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { DocumentCard } from "@/components/DocumentCard";
import { UploadModal } from "@/components/UploadModal";
import { RenameDialog } from "@/components/RenameDialog";
import { FileText, Plus, Search, LogOut, FolderOpen } from "lucide-react";
import type { Document } from "@shared/schema";
import { useLocation } from "wouter";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [renameState, setRenameState] = useState<{ open: boolean; id: string; title: string }>({
    open: false,
    id: "",
    title: "",
  });

  const { data: documents, isLoading } = useQuery<Document[]>({
    queryKey: ["/api/documents"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/documents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      toast({ title: "Documento eliminato" });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile eliminare il documento", variant: "destructive" });
    },
  });

  const renameMutation = useMutation({
    mutationFn: async ({ id, title }: { id: string; title: string }) => {
      await apiRequest("PATCH", `/api/documents/${id}`, { title });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      setRenameState({ open: false, id: "", title: "" });
      toast({ title: "Documento rinominato" });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile rinominare il documento", variant: "destructive" });
    },
  });

  const handleCopyLink = (shareId: string) => {
    const url = `${window.location.origin}/d/${shareId}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Link copiato" });
  };

  const handleDelete = (id: string) => {
    if (confirm("Eliminare questo documento?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleRename = (id: string, currentTitle: string) => {
    setRenameState({ open: true, id, title: currentTitle });
  };

  const handleView = (shareId: string) => {
    navigate(`/d/${shareId}`);
  };

  const filteredDocuments = documents?.filter((doc) =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.originalFilename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const userInitials = user
    ? `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"
    : "U";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              <span className="font-medium hidden sm:inline">FoolShare</span>
            </div>

            <div className="flex-1 max-w-sm">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Cerca..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9"
                  data-testid="input-search"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Avatar className="w-8 h-8">
                <AvatarImage src={user?.profileImageUrl || undefined} />
                <AvatarFallback className="text-xs">{userInitials}</AvatarFallback>
              </Avatar>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => logout()}
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-medium">Documenti</h1>
          <Button size="sm" onClick={() => setUploadOpen(true)} data-testid="button-upload">
            <Plus className="w-4 h-4 mr-1" />
            Carica
          </Button>
        </div>

        {isLoading ? (
          <div className="grid gap-3 md:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
        ) : filteredDocuments && filteredDocuments.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredDocuments.map((doc) => (
              <DocumentCard
                key={doc.id}
                document={doc}
                onCopyLink={handleCopyLink}
                onDelete={handleDelete}
                onRename={handleRename}
                onView={handleView}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto mb-4">
              <FolderOpen className="w-5 h-5 text-muted-foreground" />
            </div>
            <h3 className="font-medium mb-1">
              {searchQuery ? "Nessun risultato" : "Nessun documento"}
            </h3>
            <p className="text-sm text-muted-foreground mb-6">
              {searchQuery
                ? "Prova con altri termini"
                : "Carica il tuo primo documento"}
            </p>
            {!searchQuery && (
              <Button size="sm" onClick={() => setUploadOpen(true)} data-testid="button-upload-empty">
                <Plus className="w-4 h-4 mr-1" />
                Carica
              </Button>
            )}
          </div>
        )}
      </main>

      <UploadModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploadComplete={() => queryClient.invalidateQueries({ queryKey: ["/api/documents"] })}
      />

      <RenameDialog
        open={renameState.open}
        onOpenChange={(open) => setRenameState((s) => ({ ...s, open }))}
        currentTitle={renameState.title}
        onRename={(newTitle) => renameMutation.mutate({ id: renameState.id, title: newTitle })}
        isPending={renameMutation.isPending}
      />
    </div>
  );
}
