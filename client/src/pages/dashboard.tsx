import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UploadModal } from "@/components/UploadModal";
import { ShareDropdown } from "@/components/ShareDropdown";
import { EditDocumentModal, type UpdateDocumentData } from "@/components/EditDocumentModal";
import { AnalyticsModal } from "@/components/AnalyticsModal";
import {
  FileText,
  Plus,
  Search,
  LogOut,
  Settings,
  FolderOpen,
  ExternalLink,
  Share2,
  BarChart2,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import type { Document } from "@shared/schema";
import { useLocation, Link } from "wouter";
import { format } from "date-fns";

function formatDate(date: Date | string | null): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "MMM d, yyyy");
}

export default function DashboardPage() {
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editState, setEditState] = useState<{ open: boolean; document: Document | null }>({
    open: false,
    document: null,
  });
  const [analyticsState, setAnalyticsState] = useState<{ open: boolean; documentId: string | null; title: string }>({
    open: false,
    documentId: null,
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

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateDocumentData }) => {
      const updateData = {
        originalFilename: data.originalFilename + ".pdf",
        visibility: data.visibility,
        accessPassword: data.accessPassword,
        allowedEmails: data.allowedEmails,
        requiresNda: data.requiresNda,
        ndaText: data.ndaText,
        allowDownload: data.allowDownload,
        allowPrint: data.allowPrint,
        allowIndexing: data.allowIndexing,
        allowCopying: data.allowCopying,
        allowEmbedding: data.allowEmbedding,
      };
      await apiRequest("PATCH", `/api/documents/${id}`, updateData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      setEditState({ open: false, document: null });
      toast({ title: "Document updated" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update document", variant: "destructive" });
    },
  });

  const handleDelete = (id: string) => {
    if (confirm("Eliminare questo documento?")) {
      deleteMutation.mutate(id);
    }
  };

  const handleEdit = (doc: Document) => {
    setEditState({ open: true, document: doc });
  };

  const handleView = (shareId: string) => {
    window.open(`/d/${shareId}`, "_blank");
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked && filteredDocuments) {
      setSelectedIds(new Set(filteredDocuments.map((doc) => doc.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    const newSet = new Set(selectedIds);
    if (checked) {
      newSet.add(id);
    } else {
      newSet.delete(id);
    }
    setSelectedIds(newSet);
  };

  const filteredDocuments = documents?.filter((doc) =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.originalFilename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const userInitials = user
    ? `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"
    : "U";

  const allSelected = filteredDocuments && filteredDocuments.length > 0 && selectedIds.size === filteredDocuments.length;
  const someSelected = selectedIds.size > 0 && !allSelected;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <FileText className="w-5 h-5" />
              <span className="font-medium hidden sm:inline">FoolShare</span>
            </Link>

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
                onClick={() => navigate("/settings")}
                data-testid="button-settings"
              >
                <Settings className="w-4 h-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => logoutMutation.mutate()}
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-medium">Documenti</h1>
          <Button size="sm" onClick={() => setUploadOpen(true)} data-testid="button-upload">
            <Plus className="w-4 h-4 mr-1" />
            Carica
          </Button>
        </div>

        {isLoading ? (
          <div className="border rounded-lg">
            <div className="p-4 space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </div>
        ) : filteredDocuments && filteredDocuments.length > 0 ? (
          <>
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={handleSelectAll}
                        data-testid="checkbox-select-all"
                        {...(someSelected ? { "data-state": "indeterminate" } : {})}
                      />
                    </TableHead>
                    <TableHead>Documento</TableHead>
                    <TableHead className="w-24">Stato</TableHead>
                    <TableHead className="w-32">Caricato</TableHead>
                    <TableHead className="w-20 text-center">Visite</TableHead>
                    <TableHead className="w-24 text-center">Download</TableHead>
                    <TableHead className="w-40 text-right">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocuments.map((doc) => (
                    <TableRow key={doc.id} data-testid={`row-document-${doc.id}`}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(doc.id)}
                          onCheckedChange={(checked) => handleSelectOne(doc.id, !!checked)}
                          data-testid={`checkbox-document-${doc.id}`}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded border flex items-center justify-center flex-shrink-0">
                            <FileText className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate" data-testid={`text-document-title-${doc.id}`}>
                              {doc.title}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {doc.originalFilename}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {doc.visibility === "public" ? (
                          <Badge variant="secondary" className="bg-teal-500/15 text-teal-600 dark:text-teal-400 hover:bg-teal-500/20">
                            Public
                          </Badge>
                        ) : doc.visibility === "private" ? (
                          <Badge variant="secondary" className="bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20">
                            Private
                          </Badge>
                        ) : doc.visibility === "limited" ? (
                          <Badge variant="secondary" className="bg-blue-500/15 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20">
                            Limited
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-muted text-muted-foreground">
                            Unknown
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(doc.createdAt)}
                      </TableCell>
                      <TableCell className="text-center text-sm text-muted-foreground">
                        {doc.viewCount}
                      </TableCell>
                      <TableCell className="text-center text-sm text-muted-foreground">
                        {doc.downloadCount}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleView(doc.shareId)}
                            title="Apri"
                            data-testid={`button-open-${doc.id}`}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <ShareDropdown shareId={doc.shareId} documentTitle={doc.title}>
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Condividi"
                              data-testid={`button-share-${doc.id}`}
                            >
                              <Share2 className="h-4 w-4" />
                            </Button>
                          </ShareDropdown>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Analytics"
                            onClick={() => setAnalyticsState({ open: true, documentId: doc.id, title: doc.title })}
                            data-testid={`button-analytics-${doc.id}`}
                          >
                            <BarChart2 className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEdit(doc)}
                            title="Modifica"
                            data-testid={`button-edit-${doc.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDelete(doc.id)}
                            title="Elimina"
                            className="text-destructive hover:text-destructive"
                            data-testid={`button-delete-${doc.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                {filteredDocuments.length} documento{filteredDocuments.length !== 1 ? "i" : ""}
              </p>
              <div className="flex items-center gap-1">
                <Button size="icon" variant="ghost" disabled title="Prima pagina" data-testid="button-pagination-first">
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" disabled title="Precedente" data-testid="button-pagination-prev">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="px-3 text-sm text-muted-foreground">Pagina 1 di 1</span>
                <Button size="icon" variant="ghost" disabled title="Successiva" data-testid="button-pagination-next">
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" disabled title="Ultima pagina" data-testid="button-pagination-last">
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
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

      <EditDocumentModal
        open={editState.open}
        onOpenChange={(open) => setEditState((s) => ({ ...s, open }))}
        document={editState.document}
        onSave={(data) => {
          if (editState.document) {
            updateMutation.mutate({ id: editState.document.id, data });
          }
        }}
        onDelete={() => {
          if (editState.document) {
            handleDelete(editState.document.id);
            setEditState({ open: false, document: null });
          }
        }}
        isPending={updateMutation.isPending}
      />

      <AnalyticsModal
        open={analyticsState.open}
        onOpenChange={(open) => setAnalyticsState((s) => ({ ...s, open }))}
        documentId={analyticsState.documentId}
        documentTitle={analyticsState.title}
      />
    </div>
  );
}
