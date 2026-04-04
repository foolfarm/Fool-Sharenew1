import { useState, useCallback, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UploadModal, ReplaceFileModal } from "@/components/UploadModal";
import { ShareDropdown } from "@/components/ShareDropdown";
import { EditDocumentModal, type UpdateDocumentData } from "@/components/EditDocumentModal";
import { AnalyticsModal } from "@/components/AnalyticsModal";
import { FolderAnalyticsModal } from "@/components/FolderAnalyticsModal";
import { ProjectRoomAnalyticsModal } from "@/components/ProjectRoomAnalyticsModal";
import { CreateFolderModal } from "@/components/CreateFolderModal";
import { EditFolderModal } from "@/components/EditFolderModal";
import { SubmissionsModal } from "@/components/SubmissionsModal";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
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
  BarChart3,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Folder,
  ArrowLeft,
  FolderPlus,
  Shield,
  Star,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  GripVertical,
  FormInput,
  ClipboardList,
  Briefcase,
  Target,
  TrendingUp,
  Clock,
  Crown,
  Eye,
  Bookmark,
  Lock,
  ShieldCheck,
  RefreshCw,
  LayoutGrid,
  List,
  Users,
  Loader2,
  Handshake,
  Vote,
  FolderInput,
  Upload,
  Download,
  Store,
  ChevronDown,
  Zap,
  HelpCircle,
} from "lucide-react";
import type { Document, Folder as FolderType, Tag, ProjectRoom } from "@shared/schema";
import { useLocation, Link } from "wouter";
import { format } from "date-fns";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function formatDate(date: Date | string | null): string {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  return format(d, "MMM d, yyyy");
}

function VisibilityBadge({ visibility }: { visibility: string | null }) {
  if (visibility === "standard") {
    return (
      <Badge variant="secondary">
        Standard
      </Badge>
    );
  }
  if (visibility === "public") {
    return (
      <Badge variant="secondary" className="bg-teal-500/15 text-teal-600 dark:text-teal-400">
        Public
      </Badge>
    );
  }
  if (visibility === "private") {
    return (
      <Badge variant="secondary" className="bg-amber-500/15 text-amber-600 dark:text-amber-400">
        Private
      </Badge>
    );
  }
  if (visibility === "link_only") {
    return (
      <Badge variant="secondary" className="bg-purple-500/15 text-purple-600 dark:text-purple-400">
        Link Only
      </Badge>
    );
  }
  if (visibility === "limited") {
    return (
      <Badge variant="secondary" className="bg-blue-500/15 text-blue-600 dark:text-blue-400">
        Limited
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="bg-muted text-muted-foreground">
      Unknown
    </Badge>
  );
}

export default function DashboardPage() {
  usePageMeta("Dashboard | FoolShare", "Gestisci e condividi i tuoi documenti in modo sicuro. Carica PDF, crea cartelle e monitora le visualizzazioni.");
  const { user, logoutMutation } = useAuth();
  const isTrialActive = user?.subscriptionStatus === "trial" && user?.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) > new Date();
  const isPro = user?.subscriptionStatus === "premium" || user?.subscriptionStatus === "project_room" || !!isTrialActive;
  const isProjectRoom = user?.subscriptionStatus === "project_room";
  const hasProjectRoom = user?.subscriptionStatus === "project_room" || !!isTrialActive;
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; ids: string[] }>({ open: false, ids: [] });
  const [editState, setEditState] = useState<{ open: boolean; document: Document | null }>({
    open: false,
    document: null,
  });
  const [editFolderState, setEditFolderState] = useState<{ open: boolean; folder: FolderType | null }>({
    open: false,
    folder: null,
  });
  const [analyticsState, setAnalyticsState] = useState<{ open: boolean; documentId: string | null; title: string }>({
    open: false,
    documentId: null,
    title: "",
  });
  const [folderAnalyticsState, setFolderAnalyticsState] = useState<{ open: boolean; folderId: string | null; folderName: string }>({
    open: false,
    folderId: null,
    folderName: "",
  });
  const [roomAnalyticsState, setRoomAnalyticsState] = useState<{ open: boolean; roomId: string | null; roomName: string }>({
    open: false,
    roomId: null,
    roomName: "",
  });
  const [submissionsState, setSubmissionsState] = useState<{ open: boolean; documentId: string | null; title: string }>({
    open: false,
    documentId: null,
    title: "",
  });
  const [sortColumn, setSortColumn] = useState<string>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [folderSortColumn, setFolderSortColumn] = useState<string>("name");
  const [folderSortDirection, setFolderSortDirection] = useState<"asc" | "desc">("asc");
  const [visibilityFilter, setVisibilityFilter] = useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [folderView, setFolderViewState] = useState<"grid" | "list">(() => {
    const saved = localStorage.getItem("foolshare-folder-view");
    return saved === "list" ? "list" : "grid";
  });
  const setFolderView = (view: "grid" | "list") => {
    setFolderViewState(view);
    localStorage.setItem("foolshare-folder-view", view);
  };
  const [draggedDocId, setDraggedDocId] = useState<string | null>(null);
  const [draggedFolderId, setDraggedFolderId] = useState<string | null>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const [dragOverRoot, setDragOverRoot] = useState(false);
  const [fileDropUploading, setFileDropUploading] = useState<{ folderId: string | null; fileName: string; progress: number } | null>(null);
  const [fileDragOverFolderId, setFileDragOverFolderId] = useState<string | null>(null);
  const [fileDragOverRoot, setFileDragOverRoot] = useState(false);
  const [replaceDoc, setReplaceDoc] = useState<{id: string, title: string} | null>(null);
  const [settingsRoom, setSettingsRoom] = useState<ProjectRoom | null>(null);
  const [settingsVisibility, setSettingsVisibility] = useState("standard");
  const [settingsRequiresNda, setSettingsRequiresNda] = useState(false);
  const [settingsRequiresSignature, setSettingsRequiresSignature] = useState(false);
  const [settingsAccessPassword, setSettingsAccessPassword] = useState("");
  const [settingsShowInMarketplace, setSettingsShowInMarketplace] = useState(true);

  const saveRoomSettingsMutation = useMutation({
    mutationFn: async () => {
      if (!settingsRoom) return;
      const res = await apiRequest("PATCH", `/api/project-rooms/${settingsRoom.id}`, {
        visibility: settingsVisibility,
        requiresNda: settingsRequiresNda,
        requiresSignature: settingsRequiresSignature && settingsRequiresNda,
        showInMarketplace: settingsShowInMarketplace,
        ...(settingsVisibility === "private" && settingsAccessPassword ? { accessPassword: settingsAccessPassword } : settingsVisibility !== "private" ? { accessPassword: null } : {}),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms"] });
      setSettingsRoom(null);
      toast({ title: "Salvato", description: "Impostazioni di condivisione aggiornate." });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile salvare le impostazioni.", variant: "destructive" });
    },
  });

  const openRoomSettings = (room: ProjectRoom) => {
    setSettingsVisibility(room.visibility || "standard");
    setSettingsRequiresNda(room.requiresNda ?? false);
    setSettingsRequiresSignature(room.requiresSignature ?? false);
    setSettingsAccessPassword("");
    setSettingsShowInMarketplace(room.showInMarketplace ?? true);
    setSettingsRoom(room);
  };

  type DocumentWithTags = Document & { tags?: Tag[] };
  const { data: documents, isLoading: docsLoading } = useQuery<DocumentWithTags[]>({
    queryKey: ["/api/documents"],
  });

  const { data: folders, isLoading: foldersLoading } = useQuery<FolderType[]>({
    queryKey: ["/api/folders"],
  });

  const { data: projectRooms } = useQuery<ProjectRoom[]>({
    queryKey: ["/api/project-rooms"],
  });

  const { data: collaborativeRooms } = useQuery<any[]>({
    queryKey: ["/api/project-rooms/collaborative"],
  });

  const { data: bookmarkedRooms } = useQuery<any[]>({
    queryKey: ["/api/project-rooms/bookmarks"],
  });

  const { data: votingRooms } = useQuery<any[]>({
    queryKey: ["/api/voting-rooms"],
  });

  const { data: allTags } = useQuery<Tag[]>({
    queryKey: ["/api/tags"],
  });
  
  const { data: storageInfo } = useQuery<{
    usedBytes: number;
    limitBytes: number;
    tier: string;
    tierName: string;
    documentCount: number;
    isPro: boolean;
  }>({
    queryKey: ["/api/user/storage"],
  });
  const [selectedTagIds, setSelectedTagIds] = useState<Set<string>>(new Set());

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/documents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/storage"] });
      toast({ title: "Documento eliminato" });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile eliminare il documento", variant: "destructive" });
    },
  });

  const deleteFolderMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/folders/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/folders"] });
      setCurrentFolderId(null);
      setEditFolderState({ open: false, folder: null });
      toast({ title: "Cartella eliminata" });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile eliminare la cartella", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateDocumentData }) => {
      const accessPassword = data.visibility === "private" && data.accessPassword
        ? data.accessPassword
        : data.visibility !== "private" ? null : undefined;
      await apiRequest("PATCH", `/api/documents/${id}`, {
        originalFilename: data.originalFilename + ".pdf",
        visibility: data.visibility,
        allowedEmails: data.allowedEmails,
        requiresNda: data.requiresNda,
        requiresSignature: data.requiresSignature,
        ndaText: data.ndaText,
        ndaDocumentPath: data.ndaDocumentPath,
        signatureFields: data.signatureFields,
        ndaTemplateFields: data.ndaTemplateFields,
        allowDownload: data.allowDownload,
        allowPrint: data.allowPrint,
        allowIndexing: data.allowIndexing,
        allowCopying: data.allowCopying,
        allowEmbedding: data.allowEmbedding,
        folderId: data.folderId,
        ...(accessPassword !== undefined ? { accessPassword } : {}),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      setEditState({ open: false, document: null });
      toast({ title: "Documento aggiornato" });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile aggiornare il documento", variant: "destructive" });
    },
  });

  const favoriteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("PATCH", `/api/documents/${id}/favorite`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile aggiornare il preferito", variant: "destructive" });
    },
  });

  const folderFavoriteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("PATCH", `/api/folders/${id}/favorite`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/folders"] });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile aggiornare il preferito", variant: "destructive" });
    },
  });

  const moveToFolderMutation = useMutation({
    mutationFn: async ({ docId, folderId }: { docId: string; folderId: string | null }) => {
      await apiRequest("PATCH", `/api/documents/${docId}`, { folderId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      toast({ title: "Documento spostato" });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile spostare il documento", variant: "destructive" });
    },
  });

  const moveFolderMutation = useMutation({
    mutationFn: async ({ folderId, parentFolderId }: { folderId: string; parentFolderId: string | null }) => {
      await apiRequest("PATCH", `/api/folders/${folderId}`, { parentFolderId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/folders"] });
      toast({ title: "Cartella spostata" });
    },
    onError: (error: any) => {
      const msg = error?.message || "Impossibile spostare la cartella";
      toast({ title: "Errore", description: msg, variant: "destructive" });
    },
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ ids, update }: { ids: string[]; update: Partial<UpdateDocumentData> }) => {
      const res = await apiRequest("PATCH", "/api/documents/bulk", { ids, update });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
      setSelectedIds(new Set());
      toast({ title: `${data.updated} documenti aggiornati` });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile aggiornare i documenti", variant: "destructive" });
    },
  });

  const handleDragStart = useCallback((e: React.DragEvent, docId: string) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input, label, [role="checkbox"], a')) {
      e.preventDefault();
      return;
    }
    setDraggedDocId(docId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", docId);
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = "0.5";
    }
  }, []);

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    setDraggedDocId(null);
    setDragOverFolderId(null);
    setDragOverRoot(false);
    if (e.currentTarget instanceof HTMLElement) {
      e.currentTarget.style.opacity = "1";
    }
  }, []);

  const acceptedMimeTypes = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
  ];
  const acceptedExtensions = [".pdf", ".pptx", ".ppt", ".xlsx", ".xls", ".docx", ".doc"];
  const isAcceptedFile = (file: File) => {
    if (acceptedMimeTypes.includes(file.type)) return true;
    const ext = file.name.toLowerCase().match(/\.[^/.]+$/)?.[0];
    return ext ? acceptedExtensions.includes(ext) : false;
  };

  const fileDropUploadRef = useRef<(files: FileList, targetFolderId: string | null) => Promise<void>>();
  fileDropUploadRef.current = async (files: FileList, targetFolderId: string | null) => {
    const validFiles = Array.from(files).filter(isAcceptedFile);
    if (validFiles.length === 0) {
      toast({
        title: "Formato non supportato",
        description: "Formati accettati: PDF, PowerPoint, Excel, Word.",
        variant: "destructive",
      });
      return;
    }

    for (const file of validFiles) {
      const title = file.name.replace(/\.[^/.]+$/, "");
      try {
        setFileDropUploading({ folderId: targetFolderId, fileName: file.name, progress: 10 });

        const urlResponse = await fetch("/api/uploads/request-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
        });
        if (!urlResponse.ok) throw new Error("Impossibile ottenere URL di upload");
        const { uploadURL, objectPath } = await urlResponse.json();

        setFileDropUploading(prev => prev ? { ...prev, progress: 40 } : null);

        const putResponse = await fetch(uploadURL, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": file.type },
        });
        if (!putResponse.ok) throw new Error("Errore durante il caricamento del file");

        setFileDropUploading(prev => prev ? { ...prev, progress: 70 } : null);

        const saveResponse = await fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            title,
            originalFilename: file.name,
            objectPath,
            fileSize: file.size,
            mimeType: file.type,
            folderId: targetFolderId || null,
          }),
        });

        if (!saveResponse.ok) {
          const errData = await saveResponse.json().catch(() => ({}));
          throw new Error(errData.error || "Impossibile salvare il documento");
        }

        setFileDropUploading(prev => prev ? { ...prev, progress: 100 } : null);
        toast({ title: `"${title}" caricato` });
      } catch (error) {
        toast({
          title: "Errore",
          description: error instanceof Error ? error.message : "Errore durante il caricamento",
          variant: "destructive",
        });
      }
    }

    setFileDropUploading(null);
    setFileDragOverFolderId(null);
    setFileDragOverRoot(false);
    queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
  };

  const handleFolderDragOver = useCallback((e: React.DragEvent, folderId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.types.includes("Files")) {
      e.dataTransfer.dropEffect = "copy";
      setFileDragOverFolderId(folderId);
      setFileDragOverRoot(false);
    } else {
      e.dataTransfer.dropEffect = "move";
      setDragOverFolderId(folderId);
    }
  }, []);

  const handleFolderDragLeave = useCallback(() => {
    setDragOverFolderId(null);
    setFileDragOverFolderId(null);
  }, []);

  const getDescendantFolderIds = useCallback((folderId: string): Set<string> => {
    const descendants = new Set<string>();
    const findChildren = (parentId: string) => {
      folders?.forEach(f => {
        if (f.parentFolderId === parentId && !descendants.has(f.id)) {
          descendants.add(f.id);
          findChildren(f.id);
        }
      });
    };
    findChildren(folderId);
    return descendants;
  }, [folders]);

  const handleFolderDragStart = useCallback((e: React.DragEvent, folderId: string) => {
    e.stopPropagation();
    e.dataTransfer.setData("application/folder-id", folderId);
    e.dataTransfer.effectAllowed = "move";
    setDraggedFolderId(folderId);
  }, []);

  const handleFolderDragEnd = useCallback(() => {
    setDraggedFolderId(null);
    setDragOverFolderId(null);
  }, []);

  const handleFolderDrop = useCallback((e: React.DragEvent, folderId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      fileDropUploadRef.current?.(e.dataTransfer.files, folderId);
    } else {
      const droppedFolderId = e.dataTransfer.getData("application/folder-id");
      if (droppedFolderId && droppedFolderId !== folderId) {
        const descendants = getDescendantFolderIds(droppedFolderId);
        if (descendants.has(folderId)) {
          toast({ title: "Errore", description: "Non puoi spostare una cartella dentro una sua sottocartella", variant: "destructive" });
        } else {
          moveFolderMutation.mutate({ folderId: droppedFolderId, parentFolderId: folderId });
        }
      } else {
        const docId = e.dataTransfer.getData("text/plain");
        if (docId) {
          moveToFolderMutation.mutate({ docId, folderId });
        }
      }
    }
    setDragOverFolderId(null);
    setFileDragOverFolderId(null);
    setDraggedDocId(null);
    setDraggedFolderId(null);
  }, [moveToFolderMutation, moveFolderMutation, getDescendantFolderIds, toast]);

  const handleInternalRootDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverRoot(true);
  }, []);

  const handleInternalRootDragLeave = useCallback(() => {
    setDragOverRoot(false);
  }, []);

  const handleInternalRootDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const droppedFolderId = e.dataTransfer.getData("application/folder-id");
    if (droppedFolderId) {
      moveFolderMutation.mutate({ folderId: droppedFolderId, parentFolderId: null });
    } else {
      const docId = e.dataTransfer.getData("text/plain");
      if (docId) {
        moveToFolderMutation.mutate({ docId, folderId: null });
      }
    }
    setDragOverRoot(false);
    setDraggedDocId(null);
    setDraggedFolderId(null);
  }, [moveToFolderMutation, moveFolderMutation]);

  const handleMainDragOver = useCallback((e: React.DragEvent) => {
    if (e.dataTransfer.types.includes("Files")) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      setFileDragOverRoot(true);
    }
  }, []);

  const handleMainDragLeave = useCallback((e: React.DragEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    if (x <= rect.left || x >= rect.right || y <= rect.top || y >= rect.bottom) {
      setFileDragOverRoot(false);
    }
  }, []);

  const handleMainDrop = useCallback((e: React.DragEvent) => {
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      e.preventDefault();
      fileDropUploadRef.current?.(e.dataTransfer.files, currentFolderId);
    }
    setFileDragOverRoot(false);
  }, [currentFolderId]);

  const handleDelete = (id: string) => {
    setDeleteConfirm({ open: true, ids: [id] });
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setDeleteConfirm({ open: true, ids: Array.from(selectedIds) });
  };

  const confirmDelete = async () => {
    const ids = deleteConfirm.ids;
    let successCount = 0;
    let failCount = 0;
    for (const id of ids) {
      try {
        await apiRequest("DELETE", `/api/documents/${id}`);
        successCount++;
      } catch {
        failCount++;
      }
    }
    queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
    queryClient.invalidateQueries({ queryKey: ["/api/user/storage"] });
    setSelectedIds(new Set());
    setDeleteConfirm({ open: false, ids: [] });
    if (failCount > 0 && successCount === 0) {
      toast({ title: "Errore", description: "Impossibile eliminare il documento", variant: "destructive" });
    } else if (failCount > 0) {
      toast({ title: "Attenzione", description: `${successCount} eliminati, ${failCount} non eliminati`, variant: "destructive" });
    } else {
      toast({ title: ids.length === 1 ? "Documento eliminato" : `${ids.length} documenti eliminati` });
    }
  };

  const handleDeleteFolder = (id: string) => {
    if (confirm("Eliminare questa cartella e spostare i documenti fuori?")) {
      deleteFolderMutation.mutate(id);
    }
  };

  const handleEdit = (doc: Document) => {
    setEditState({ open: true, document: doc });
  };

  const handleEditFolder = (folder: FolderType) => {
    setEditFolderState({ open: true, folder });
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

  const isLoading = docsLoading || foldersLoading;
  const currentFolder = currentFolderId ? folders?.find(f => f.id === currentFolderId) : null;

  const filteredDocuments = documents?.filter((doc) => {
    const matchesFolder = currentFolderId ? doc.folderId === currentFolderId : !doc.folderId;
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.originalFilename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.tags || []).some(t => t.name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesTags = selectedTagIds.size === 0 || (doc.tags || []).some(t => selectedTagIds.has(t.id));
    const matchesVisibility = visibilityFilter === "all" || doc.visibility === visibilityFilter;
    const matchesFavorite = !favoritesOnly || doc.isFavorite;
    return matchesFolder && matchesSearch && matchesTags && matchesVisibility && matchesFavorite;
  })?.sort((a, b) => {
    if (a.isFavorite && !b.isFavorite) return -1;
    if (!a.isFavorite && b.isFavorite) return 1;
    let comparison = 0;
    switch (sortColumn) {
      case "title":
        comparison = a.title.localeCompare(b.title);
        break;
      case "visibility":
        comparison = (a.visibility || "").localeCompare(b.visibility || "");
        break;
      case "createdAt":
        comparison = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
        break;
      case "viewCount":
        comparison = (a.viewCount || 0) - (b.viewCount || 0);
        break;
      case "downloadCount":
        comparison = (a.downloadCount || 0) - (b.downloadCount || 0);
        break;
      case "fileSize":
        comparison = (a.fileSize || 0) - (b.fileSize || 0);
        break;
      case "isFavorite":
        comparison = (a.isFavorite ? 1 : 0) - (b.isFavorite ? 1 : 0);
        break;
      default:
        comparison = 0;
    }
    return sortDirection === "asc" ? comparison : -comparison;
  });

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDirection("asc");
    }
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (sortColumn !== column) return <ArrowUpDown className="h-3 w-3 ml-1 opacity-40" />;
    return sortDirection === "asc"
      ? <ArrowUp className="h-3 w-3 ml-1" />
      : <ArrowDown className="h-3 w-3 ml-1" />;
  };

  const handleFolderSort = (column: string) => {
    if (folderSortColumn === column) {
      setFolderSortDirection(prev => prev === "asc" ? "desc" : "asc");
    } else {
      setFolderSortColumn(column);
      setFolderSortDirection("asc");
    }
  };

  const filteredFolders = folders?.filter((f) => {
    const matchesParent = currentFolderId ? f.parentFolderId === currentFolderId : !f.parentFolderId;
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFavorite = !favoritesOnly || f.isFavorite;
    return matchesParent && matchesSearch && matchesFavorite;
  })?.sort((a, b) => {
    if (a.isFavorite && !b.isFavorite) return -1;
    if (!a.isFavorite && b.isFavorite) return 1;
    let comparison = 0;
    switch (folderSortColumn) {
      case "name":
        comparison = a.name.localeCompare(b.name);
        break;
      case "createdAt":
        comparison = new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
        break;
      case "viewCount":
        comparison = (a.viewCount || 0) - (b.viewCount || 0);
        break;
      default:
        comparison = a.name.localeCompare(b.name);
    }
    return folderSortDirection === "asc" ? comparison : -comparison;
  });

  const userInitials = user
    ? `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || user.email?.[0]?.toUpperCase() || "U"
    : "U";

  const allSelected = filteredDocuments && filteredDocuments.length > 0 && selectedIds.size === filteredDocuments.length;
  const someSelected = selectedIds.size > 0 && !allSelected;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <FoolShareLogo size="sm" showTagline={false} linkTo="/" />

            <div className="flex-1 max-w-sm hidden sm:block">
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

            {!isPro && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/pricing")}
                data-testid="button-upgrade"
                className="hidden sm:flex"
              >
                <Crown className="w-3.5 h-3.5 mr-1.5" />
                Passa a Premium
              </Button>
            )}

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/add-ons")}
                data-testid="button-upgrade"
              >
                <Zap className="w-4 h-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Upgrade</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/faq")}
                data-testid="button-faq"
              >
                <HelpCircle className="w-4 h-4 sm:mr-1.5" />
                <span className="hidden sm:inline">FAQ</span>
              </Button>
              <ThemeToggle />
              <Avatar className="w-8 h-8">
                <AvatarImage src={user?.profileImageUrl || undefined} />
                <AvatarFallback className="text-xs">{userInitials}</AvatarFallback>
              </Avatar>
              {user?.isAdmin === "true" && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => navigate("/admin")}
                  data-testid="button-admin"
                >
                  <Shield className="w-4 h-4" />
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate("/utenti")}
                data-testid="button-directory"
              >
                <Users className="w-4 h-4 sm:mr-1.5" />
                <span className="hidden sm:inline">Community</span>
              </Button>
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

      {isTrialActive && user?.subscriptionExpiresAt && (
        <div className="bg-primary/10 border-b">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex items-center gap-3">
            <Clock className="w-4 h-4 text-primary shrink-0" />
            <p className="text-sm" data-testid="text-trial-banner">
              Benvenuto! Hai{" "}
              <span className="font-semibold">
                {Math.max(0, Math.ceil((new Date(user.subscriptionExpiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))} giorni
              </span>
              {" "}di prova gratuita con accesso a tutti i servizi Premium e Project Room.
            </p>
          </div>
        </div>
      )}

      <div className="sm:hidden px-3 py-2 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cerca documenti..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9"
            data-testid="input-search-mobile"
          />
        </div>
      </div>

      <main
        className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 relative"
        onDragOver={handleMainDragOver}
        onDragLeave={handleMainDragLeave}
        onDrop={handleMainDrop}
      >
        {fileDragOverRoot && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 border-2 border-dashed border-primary rounded-lg pointer-events-none">
            <div className="text-center">
              <Upload className="w-12 h-12 mx-auto mb-2 text-primary" />
              <p className="text-lg font-semibold text-primary">Rilascia i file per caricarli</p>
              <p className="text-sm text-muted-foreground">PDF, PowerPoint, Excel, Word</p>
            </div>
          </div>
        )}
        {fileDropUploading && (
          <div className="fixed bottom-6 right-6 z-50 bg-card border rounded-lg shadow-lg p-4 min-w-[280px]" data-testid="file-drop-progress">
            <p className="text-sm font-medium mb-2 truncate">Caricamento: {fileDropUploading.fileName}</p>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${fileDropUploading.progress}%` }}
              />
            </div>
          </div>
        )}
        <div className="flex flex-col gap-3 mb-6">
          <div className="flex items-center gap-2 min-w-0">
            {currentFolder && (
              <>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setCurrentFolderId(currentFolder.parentFolderId || null)}
                  data-testid="button-back-to-parent"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
                {currentFolder.parentFolderId && (
                  <Button
                    size="sm"
                    variant="link"
                    className="text-muted-foreground px-1"
                    onClick={() => setCurrentFolderId(null)}
                    data-testid="button-back-to-root"
                  >
                    Root
                  </Button>
                )}
                <Folder className="w-5 h-5 shrink-0" style={{ color: currentFolder.color || '#6366f1' }} />
                <h1 className="text-lg font-medium truncate">{currentFolder.name}</h1>
                <VisibilityBadge visibility={currentFolder.visibility} />
              </>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mb-1 scrollbar-hide">
            {!currentFolderId && isPro && (
              <>
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => navigate("/project-rooms/new")} data-testid="button-create-project-room">
                  <Briefcase className="w-4 h-4 sm:mr-1" />
                  <span className="hidden sm:inline">Crea Funding Room</span>
                  <span className="sm:hidden">Funding</span>
                </Button>
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => navigate("/project-rooms/new?type=ma")} data-testid="button-create-ma-room">
                  <Handshake className="w-4 h-4 sm:mr-1" />
                  <span className="hidden sm:inline">Crea M&A Room</span>
                  <span className="sm:hidden">M&A</span>
                </Button>
              </>
            )}
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => navigate("/voting-rooms")} data-testid="button-voting-rooms">
              <Vote className="w-4 h-4 sm:mr-1" />
              <span className="hidden sm:inline">Voting Room</span>
              <span className="sm:hidden">Voting</span>
            </Button>
            {isPro && (
              <Button size="sm" variant="outline" className="shrink-0" onClick={() => setCreateFolderOpen(true)} data-testid="button-create-folder">
                <FolderPlus className="w-4 h-4 sm:mr-1" />
                <span className="hidden sm:inline">{currentFolderId ? "Crea Sottocartella" : "Crea Sharing Folder"}</span>
                <span className="sm:hidden">Cartella</span>
              </Button>
            )}
            <Button 
              size="sm"
              className="shrink-0"
              onClick={() => {
                if (!isPro && documents && documents.length >= 1) {
                  toast({ title: "Limite raggiunto", description: "Piano Free: max 1 documento. Passa a Premium per upload illimitati.", variant: "destructive" });
                  return;
                }
                setUploadOpen(true);
              }} 
              data-testid="button-upload">
              <Plus className="w-4 h-4 mr-1" />
              Carica
            </Button>
          </div>
        </div>

        {storageInfo && (
          <div className="mb-4 flex items-center gap-3 p-3 rounded-lg border bg-card" data-testid="storage-indicator">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-muted-foreground">
                  Storage: {formatBytes(storageInfo.usedBytes)} / {storageInfo.tierName}
                </span>
                <Link href={isPro ? "/add-ons" : "/pricing"}>
                  <span className="text-xs text-primary hover:underline cursor-pointer" data-testid="link-addons">
                    {isPro ? "Gestisci" : "Upgrade"}
                  </span>
                </Link>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all ${
                    storageInfo.usedBytes / storageInfo.limitBytes > 0.9 ? "bg-destructive" : 
                    storageInfo.usedBytes / storageInfo.limitBytes > 0.7 ? "bg-yellow-500" : "bg-primary"
                  }`}
                  style={{ width: `${Math.min(100, (storageInfo.usedBytes / storageInfo.limitBytes) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Project Rooms Section (at top of dashboard) */}
        {!currentFolderId && projectRooms && projectRooms.length > 0 && (
          <div className="mb-8 rounded-2xl bg-gradient-to-br from-primary/5 via-primary/[0.02] to-transparent border border-primary/10 p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="bg-primary/10 rounded-lg p-1.5">
                <Briefcase className="w-5 h-5 text-primary" />
              </div>
              <h2 className="text-lg font-semibold tracking-tight">I tuoi Project Rooms</h2>
              <Badge variant="secondary" className="ml-1 text-[10px] h-5 px-1.5 bg-primary/10 text-primary">
                {projectRooms.length}
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {projectRooms.map((room) => (
                <div
                  key={room.id}
                  className="bg-card border border-border/60 rounded-xl p-5 hover:shadow-md hover:border-primary/20 transition-all duration-200 cursor-pointer group"
                  onClick={() => navigate(`/project-rooms/${room.id}/edit`)}
                  data-testid={`project-room-${room.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`rounded-lg p-2.5 ${
                        room.projectType === "ma"
                          ? "bg-purple-500/10"
                          : room.status === "active"
                            ? "bg-teal-500/10"
                            : "bg-primary/10"
                      }`}>
                        <Briefcase className={`w-5 h-5 flex-shrink-0 ${
                          room.projectType === "ma"
                            ? "text-purple-600 dark:text-purple-400"
                            : room.status === "active"
                              ? "text-teal-600 dark:text-teal-400"
                              : "text-primary"
                        }`} />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-semibold truncate block group-hover:text-primary transition-colors">{room.name}</span>
                        {room.projectType === "ma" && (
                          <span className="text-[10px] font-medium text-purple-600 dark:text-purple-400 uppercase tracking-wider">M&A</span>
                        )}
                      </div>
                    </div>
                    <Badge
                      variant="secondary"
                      className={`text-[10px] font-medium shrink-0 ${
                        room.status === "active" ? "bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/20" :
                        room.status === "funded" ? "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20" :
                        room.status === "closed" ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20" :
                        "bg-muted text-muted-foreground border border-border"
                      }`}
                    >
                      {room.projectType === "ma"
                        ? room.status === "draft" ? "Bozza" : room.status === "active" ? "In Vendita" : room.status === "funded" ? "Finanziato" : "Chiuso"
                        : room.status === "draft" ? "Bozza" : room.status === "active" ? "Attivo" : room.status === "funded" ? "Finanziato" : "Chiuso"
                      }
                    </Badge>
                  </div>
                  {room.oneLiner && (
                    <p className="text-xs text-muted-foreground mt-2.5 line-clamp-2 leading-relaxed">{room.oneLiner}</p>
                  )}
                  {room.targetRaise && (
                    <div className="mt-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Target className="w-3.5 h-3.5 text-primary/60" />
                          <span className="text-xs font-medium text-foreground/80">{new Intl.NumberFormat("it-IT", { style: "currency", currency: room.currency || "EUR" }).format(room.targetRaise / 100)}</span>
                        </div>
                        {(room as any).totalCommitments > 0 && (
                          <span className="text-[10px] text-muted-foreground">{(room as any).totalCommitments} investitor{(room as any).totalCommitments === 1 ? "e" : "i"}</span>
                        )}
                      </div>
                      {(room as any).totalCommitted > 0 && (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                              {new Intl.NumberFormat("it-IT", { style: "currency", currency: room.currency || "EUR", notation: "compact", maximumFractionDigits: 1 }).format((room as any).totalCommitted / 100)} raccolti
                            </span>
                            <span className="text-[10px] font-semibold text-teal-600 dark:text-teal-400">
                              {Math.round(((room as any).totalCommitted / room.targetRaise) * 100)}%
                            </span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-1.5">
                            <div
                              className="bg-teal-500 h-1.5 rounded-full transition-all"
                              style={{ width: `${Math.min(100, Math.round(((room as any).totalCommitted / room.targetRaise) * 100))}%` }}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                  {!room.targetRaise && (room as any).totalCommitted > 0 && (
                    <div className="flex items-center gap-1.5 mt-2.5">
                      <TrendingUp className="w-3.5 h-3.5 text-teal-500" />
                      <span className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                        {new Intl.NumberFormat("it-IT", { style: "currency", currency: room.currency || "EUR", notation: "compact", maximumFractionDigits: 1 }).format((room as any).totalCommitted / 100)} raccolti
                      </span>
                      <span className="text-[10px] text-muted-foreground">({(room as any).totalCommitments} investitor{(room as any).totalCommitments === 1 ? "e" : "i"})</span>
                    </div>
                  )}
                  {(room.visibility !== "standard" || room.requiresNda || room.requiresSignature) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                      {room.visibility === "public" && (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Eye className="w-3 h-3" />
                          Pubblico
                        </span>
                      )}
                      {room.visibility === "private" && (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Lock className="w-3 h-3" />
                          Privato
                        </span>
                      )}
                      {room.visibility === "limited" && (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <Lock className="w-3 h-3" />
                          Accesso limitato
                        </span>
                      )}
                      {room.requiresNda && (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          <ShieldCheck className="w-3 h-3" />
                          NDA richiesto
                        </span>
                      )}
                      {room.requiresSignature && (
                        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                          Firma richiesta
                        </span>
                      )}
                    </div>
                  )}
                  {(room as any).recentCommitments?.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-border/30">
                      <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-1.5">Ultimi commitment</p>
                      <div className="space-y-1">
                        {(room as any).recentCommitments.map((c: any, i: number) => (
                          <div key={i} className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-muted-foreground truncate">{c.investorName}</span>
                            <span className="font-medium text-foreground/80 shrink-0">
                              {new Intl.NumberFormat("it-IT", { style: "currency", currency: room.currency || "EUR", notation: "compact", maximumFractionDigits: 1 }).format(c.amount / 100)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-1 mt-3.5 pt-3 border-t border-border/40 flex-wrap">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs hover:bg-primary/10 hover:text-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        openRoomSettings(room);
                      }}
                      data-testid={`button-settings-project-${room.id}`}
                    >
                      <Settings className="w-3 h-3 sm:mr-1" />
                      <span className="hidden sm:inline">Impostazioni</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs hover:bg-primary/10 hover:text-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        const url = `${window.location.origin}/p/${(room as any).customSlug || room.shareId}`;
                        navigator.clipboard.writeText(url);
                        toast({ title: "Link copiato" });
                      }}
                      data-testid={`button-copy-project-link-${room.id}`}
                    >
                      <Share2 className="w-3 h-3 sm:mr-1" />
                      <span className="hidden sm:inline">Copia link</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs hover:bg-primary/10 hover:text-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(`/p/${(room as any).customSlug || room.shareId}`, "_blank");
                      }}
                      data-testid={`button-view-project-${room.id}`}
                    >
                      <ExternalLink className="w-3 h-3 sm:mr-1" />
                      <span className="hidden sm:inline">Anteprima</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs hover:bg-primary/10 hover:text-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRoomAnalyticsState({ open: true, roomId: room.id, roomName: room.name });
                      }}
                      data-testid={`button-analytics-project-${room.id}`}
                    >
                      <BarChart3 className="w-3 h-3 sm:mr-1" />
                      <span className="hidden sm:inline">Analytics</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Voting Rooms Section */}
        {!currentFolderId && votingRooms && votingRooms.length > 0 && (
          <div className="mb-8 rounded-2xl bg-gradient-to-br from-orange-500/5 via-orange-500/[0.02] to-transparent border border-orange-500/10 p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="bg-orange-500/10 rounded-lg p-1.5">
                <Vote className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
              <h2 className="text-lg font-semibold tracking-tight">Le tue Voting Rooms</h2>
              <Badge variant="secondary" className="ml-1 text-[10px] h-5 px-1.5 bg-orange-500/10 text-orange-600 dark:text-orange-400">
                {votingRooms.length}
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {votingRooms.map((vr: any) => (
                <div
                  key={vr.id}
                  className="bg-card border border-border/60 rounded-xl p-5 hover:shadow-md hover:border-orange-500/20 transition-all duration-200 cursor-pointer group"
                  onClick={() => navigate(`/voting-rooms`)}
                  data-testid={`voting-room-${vr.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`rounded-lg p-2.5 ${vr.status === "active" ? "bg-orange-500/10" : "bg-muted"}`}>
                        <Vote className={`w-5 h-5 flex-shrink-0 ${vr.status === "active" ? "text-orange-600 dark:text-orange-400" : "text-muted-foreground"}`} />
                      </div>
                      <div className="min-w-0">
                        <span className="text-sm font-semibold truncate block group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">{vr.title}</span>
                      </div>
                    </div>
                    <Badge
                      variant="secondary"
                      className={`text-[10px] font-medium shrink-0 ${
                        vr.status === "active"
                          ? "bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/20"
                          : "bg-muted text-muted-foreground border border-border"
                      }`}
                    >
                      {vr.status === "active" ? "Attivo" : "Chiuso"}
                    </Badge>
                  </div>
                  {vr.description && (
                    <p className="text-xs text-muted-foreground mt-2.5 line-clamp-2 leading-relaxed">{vr.description}</p>
                  )}
                  <div className="flex items-center gap-1 mt-3.5 pt-3 border-t border-border/40 flex-wrap">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        const url = `${window.location.origin}/v/${vr.shareId}`;
                        navigator.clipboard.writeText(url);
                        toast({ title: "Link copiato" });
                      }}
                      data-testid={`button-copy-voting-link-${vr.id}`}
                    >
                      <Share2 className="w-3 h-3 sm:mr-1" />
                      <span className="hidden sm:inline">Copia link</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(`/v/${vr.shareId}`, "_blank");
                      }}
                      data-testid={`button-view-voting-${vr.id}`}
                    >
                      <ExternalLink className="w-3 h-3 sm:mr-1" />
                      <span className="hidden sm:inline">Anteprima</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Collaborative Project Rooms Section */}
        {!currentFolderId && collaborativeRooms && collaborativeRooms.length > 0 && (
          <div className="mb-8 rounded-2xl bg-gradient-to-br from-violet-500/5 via-violet-500/[0.02] to-transparent border border-violet-500/10 p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="bg-violet-500/10 rounded-lg p-1.5">
                <Users className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              </div>
              <h2 className="text-lg font-semibold tracking-tight">Progetti condivisi con te</h2>
              <Badge variant="secondary" className="ml-1 text-[10px] h-5 px-1.5 bg-violet-500/10 text-violet-600 dark:text-violet-400">
                {collaborativeRooms.length}
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {collaborativeRooms.map((room: any) => (
                <Link
                  key={room.id}
                  href={`/p/${room.customSlug || room.shareId}`}
                  className="bg-card border border-border/60 rounded-xl p-5 hover:shadow-md hover:border-violet-500/20 transition-all duration-200 cursor-pointer group block no-underline text-foreground"
                  data-testid={`collaborative-room-${room.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="bg-violet-500/10 rounded-lg p-2.5">
                        <Users className="w-5 h-5 text-violet-600 dark:text-violet-400 flex-shrink-0" />
                      </div>
                      <span className="text-sm font-semibold truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors" data-testid={`text-collab-room-name-${room.id}`}>{room.name}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      <Badge variant="secondary" className="text-xs bg-purple-500/15 text-purple-600 dark:text-purple-400" data-testid={`badge-collaborator-${room.id}`}>
                        Collaboratore
                      </Badge>
                      <Badge
                        variant="secondary"
                        className={
                          room.status === "active" ? "bg-teal-500/15 text-teal-600 dark:text-teal-400" :
                          room.status === "funded" ? "bg-blue-500/15 text-blue-600 dark:text-blue-400" :
                          room.status === "closed" ? "bg-amber-500/15 text-amber-600 dark:text-amber-400" :
                          "bg-muted text-muted-foreground"
                        }
                        data-testid={`badge-collab-status-${room.id}`}
                      >
                        {room.status === "draft" ? "Bozza" : room.status === "active" ? "Attivo" : room.status === "funded" ? "Finanziato" : "Chiuso"}
                      </Badge>
                    </div>
                  </div>
                  {room.ownerName && (
                    <p className="text-xs text-muted-foreground mt-2" data-testid={`text-collab-owner-${room.id}`}>
                      di {room.ownerName}
                    </p>
                  )}
                  {room.oneLiner && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{room.oneLiner}</p>
                  )}
                  <div className="flex items-center gap-2 mt-3">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/p/${room.customSlug || room.shareId}`);
                      }}
                      data-testid={`button-view-collab-project-${room.id}`}
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      Visualizza
                    </Button>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {!currentFolderId && bookmarkedRooms && bookmarkedRooms.length > 0 && (
          <div className="mb-8 rounded-2xl bg-gradient-to-br from-amber-500/5 via-amber-500/[0.02] to-transparent border border-amber-500/10 p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="bg-amber-500/10 rounded-lg p-1.5">
                <Bookmark className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <h2 className="text-lg font-semibold tracking-tight">Progetti Salvati</h2>
              <Badge variant="secondary" className="ml-1 text-[10px] h-5 px-1.5 bg-amber-500/10 text-amber-600 dark:text-amber-400">
                {bookmarkedRooms.length}
              </Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {bookmarkedRooms.map((room: any) => (
                <Link
                  key={room.id}
                  href={`/p/${room.customSlug || room.shareId}`}
                  className="bg-card border border-border/60 rounded-xl p-5 hover:shadow-md hover:border-amber-500/20 transition-all duration-200 cursor-pointer group block no-underline text-foreground"
                  data-testid={`bookmarked-room-${room.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="bg-amber-500/10 rounded-lg p-2.5">
                        <Bookmark className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                      </div>
                      <span className="text-sm font-semibold truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors" data-testid={`text-bookmark-name-${room.id}`}>{room.name}</span>
                    </div>
                    <Badge
                      variant="secondary"
                      className={`text-[10px] font-medium shrink-0 ${
                        room.status === "active" ? "bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/20" :
                        room.status === "funded" ? "bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20" :
                        room.status === "closed" ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20" :
                        "bg-muted text-muted-foreground border border-border"
                      }`}
                      data-testid={`badge-bookmark-status-${room.id}`}
                    >
                      {room.status === "active" ? "Attivo" : room.status === "funded" ? "Finanziato" : "Chiuso"}
                    </Badge>
                  </div>
                  {room.ownerName && (
                    <p className="text-xs text-muted-foreground mt-2">di {room.ownerName}</p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}

        {!currentFolderId && (
          <div className="flex items-center gap-3 mb-4 mt-2">
            <div className="bg-muted/60 rounded-lg p-1.5">
              <FileText className="w-5 h-5 text-muted-foreground" />
            </div>
            <h2 className="text-lg font-semibold tracking-tight">Documenti</h2>
          </div>
        )}

        {allTags && allTags.length > 0 && (
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-sm text-muted-foreground">Filtra per tag:</span>
            {allTags.map((tag) => (
              <Badge
                key={tag.id}
                variant={selectedTagIds.has(tag.id) ? "default" : "outline"}
                className="cursor-pointer toggle-elevate"
                style={{
                  backgroundColor: selectedTagIds.has(tag.id) ? tag.color : undefined,
                  borderColor: tag.color,
                  color: selectedTagIds.has(tag.id) ? 'white' : tag.color,
                }}
                onClick={() => {
                  const newSet = new Set(selectedTagIds);
                  if (newSet.has(tag.id)) {
                    newSet.delete(tag.id);
                  } else {
                    newSet.add(tag.id);
                  }
                  setSelectedTagIds(newSet);
                }}
                data-testid={`badge-tag-filter-${tag.id}`}
              >
                {tag.name}
              </Badge>
            ))}
            {selectedTagIds.size > 0 && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedTagIds(new Set())}
                className="text-xs"
                data-testid="button-clear-tag-filter"
              >
                Pulisci filtri
              </Button>
            )}
          </div>
        )}

        <div className="flex flex-col gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
              <Select value={visibilityFilter} onValueChange={setVisibilityFilter}>
                <SelectTrigger className="w-[120px] sm:w-[140px] h-8 sm:h-9 text-xs sm:text-sm" data-testid="select-visibility-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tutti</SelectItem>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="public">Public</SelectItem>
                  <SelectItem value="link_only">Link Only</SelectItem>
                  <SelectItem value="private">Private</SelectItem>
                  <SelectItem value="limited">Limited</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-1">
              <Select value={sortColumn} onValueChange={(v) => { setSortColumn(v); setSortDirection("desc"); }}>
                <SelectTrigger className="w-[120px] sm:w-[150px] h-8 sm:h-9 text-xs sm:text-sm" data-testid="select-doc-sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="createdAt">Data caricamento</SelectItem>
                  <SelectItem value="title">Nome</SelectItem>
                  <SelectItem value="viewCount">Visite</SelectItem>
                  <SelectItem value="downloadCount">Download</SelectItem>
                  <SelectItem value="visibility">Stato</SelectItem>
                </SelectContent>
              </Select>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 sm:h-9 sm:w-9"
                onClick={() => setSortDirection(prev => prev === "asc" ? "desc" : "asc")}
                data-testid="button-toggle-doc-sort-dir"
              >
                {sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
              </Button>
            </div>

            {!currentFolderId && (
              <div className="flex items-center gap-1">
                <Select value={folderSortColumn} onValueChange={(v) => { setFolderSortColumn(v); setFolderSortDirection("asc"); }}>
                  <SelectTrigger className="w-[120px] sm:w-[150px] h-8 sm:h-9 text-xs sm:text-sm" data-testid="select-folder-sort">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name">Nome</SelectItem>
                    <SelectItem value="createdAt">Data creazione</SelectItem>
                    <SelectItem value="viewCount">Visite</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 sm:h-9 sm:w-9"
                  onClick={() => setFolderSortDirection(prev => prev === "asc" ? "desc" : "asc")}
                  data-testid="button-toggle-folder-sort-dir"
                >
                  {folderSortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
                </Button>
              </div>
            )}

            <Button
              size="sm"
              variant={favoritesOnly ? "default" : "outline"}
              onClick={() => setFavoritesOnly(prev => !prev)}
              data-testid="button-favorites-only"
            >
              <Star className={`w-3.5 h-3.5 mr-1.5 ${favoritesOnly ? "fill-current" : ""}`} />
              Preferiti
            </Button>

            {(visibilityFilter !== "all" || favoritesOnly) && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => { setVisibilityFilter("all"); setFavoritesOnly(false); }}
                className="text-xs"
                data-testid="button-clear-all-filters"
              >
                Pulisci filtri
              </Button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="border rounded-lg">
            <div className="p-4 space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Folders Section */}
            {filteredFolders && filteredFolders.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="text-base font-semibold text-muted-foreground">Cartelle</h2>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant={folderView === "grid" ? "default" : "ghost"}
                      onClick={() => setFolderView("grid")}
                      data-testid="button-folder-view-grid"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant={folderView === "list" ? "default" : "ghost"}
                      onClick={() => setFolderView("list")}
                      data-testid="button-folder-view-list"
                    >
                      <List className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {folderView === "grid" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {filteredFolders.map((folder) => {
                      const folderDocCount = documents?.filter(doc => doc.folderId === folder.id).length || 0;
                      return (
                      <div
                        key={folder.id}
                        className={`rounded-xl p-5 hover-elevate cursor-pointer group transition-colors ${dragOverFolderId === folder.id ? "ring-2 ring-primary" : ""} ${fileDragOverFolderId === folder.id ? "ring-2 ring-dashed ring-primary bg-primary/5" : ""} ${draggedFolderId === folder.id ? "opacity-50" : ""}`}
                        style={{ backgroundColor: `${folder.color || '#6366f1'}12`, borderLeft: `3px solid ${folder.color || '#6366f1'}` }}
                        onClick={() => setCurrentFolderId(folder.id)}
                        draggable
                        onDragStart={(e) => handleFolderDragStart(e, folder.id)}
                        onDragEnd={handleFolderDragEnd}
                        onDragOver={(e) => handleFolderDragOver(e, folder.id)}
                        onDragLeave={handleFolderDragLeave}
                        onDrop={(e) => handleFolderDrop(e, folder.id)}
                        data-testid={`folder-${folder.id}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="rounded-lg p-2" style={{ backgroundColor: `${folder.color || '#6366f1'}20` }}>
                              <FolderOpen className="w-8 h-8 flex-shrink-0" style={{ color: folder.color || '#6366f1' }} />
                            </div>
                            <span className="text-base font-semibold truncate">{folder.name}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              onClick={(e) => {
                                e.stopPropagation();
                                folderFavoriteMutation.mutate(folder.id);
                              }}
                              data-testid={`button-favorite-folder-${folder.id}`}
                            >
                              <Star className={`w-3.5 h-3.5 ${folder.isFavorite ? "fill-amber-400 text-amber-400" : ""}`} />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                const url = `${window.location.origin}/f/${folder.shareId}`;
                                navigator.clipboard.writeText(url);
                                toast({ title: "Link cartella copiato" });
                              }}
                              data-testid={`button-share-folder-${folder.id}`}
                            >
                              <Share2 className="w-3 h-3" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFolderAnalyticsState({ open: true, folderId: folder.id, folderName: folder.name });
                              }}
                              data-testid={`button-analytics-folder-${folder.id}`}
                            >
                              <BarChart3 className="w-3 h-3" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditFolder(folder);
                              }}
                              data-testid={`button-edit-folder-${folder.id}`}
                            >
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => e.stopPropagation()}
                                  data-testid={`button-folder-move-${folder.id}`}
                                >
                                  <FolderInput className="w-3 h-3" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                {folder.parentFolderId && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() => moveFolderMutation.mutate({ folderId: folder.id, parentFolderId: null })}
                                      data-testid={`move-folder-to-root-${folder.id}`}
                                    >
                                      <FolderOpen className="h-4 w-4 mr-2" />
                                      Root (fuori dalle cartelle)
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                  </>
                                )}
                                {(() => {
                                  const descendants = getDescendantFolderIds(folder.id);
                                  return folders?.filter(f => f.id !== folder.id && f.id !== folder.parentFolderId && !descendants.has(f.id)).map(f => (
                                    <DropdownMenuItem
                                      key={f.id}
                                      onClick={() => moveFolderMutation.mutate({ folderId: folder.id, parentFolderId: f.id })}
                                      data-testid={`move-folder-to-${f.id}-${folder.id}`}
                                    >
                                      <Folder className="h-4 w-4 mr-2" />
                                      {f.name}
                                    </DropdownMenuItem>
                                  ));
                                })()}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                        <div className="mt-2">
                          <VisibilityBadge visibility={folder.visibility} />
                        </div>
                        <span className="text-xs text-muted-foreground">{folderDocCount} {folderDocCount === 1 ? 'documento' : 'documenti'}</span>
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-[40%]">Cartella</TableHead>
                          <TableHead>Stato</TableHead>
                          <TableHead>Documenti</TableHead>
                          <TableHead>Visite</TableHead>
                          <TableHead className="text-right">Azioni</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredFolders.map((folder) => {
                          const folderDocCount = documents?.filter(doc => doc.folderId === folder.id).length || 0;
                          return (
                            <TableRow
                              key={folder.id}
                              className={`cursor-pointer group ${dragOverFolderId === folder.id ? "ring-2 ring-primary" : ""} ${fileDragOverFolderId === folder.id ? "ring-2 ring-dashed ring-primary bg-primary/5" : ""} ${draggedFolderId === folder.id ? "opacity-50" : ""}`}
                              onClick={() => setCurrentFolderId(folder.id)}
                              draggable
                              onDragStart={(e) => handleFolderDragStart(e, folder.id)}
                              onDragEnd={handleFolderDragEnd}
                              onDragOver={(e) => handleFolderDragOver(e, folder.id)}
                              onDragLeave={handleFolderDragLeave}
                              onDrop={(e) => handleFolderDrop(e, folder.id)}
                              data-testid={`folder-${folder.id}`}
                            >
                              <TableCell>
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="rounded-md p-1.5" style={{ backgroundColor: `${folder.color || '#6366f1'}20` }}>
                                    <FolderOpen className="w-5 h-5 flex-shrink-0" style={{ color: folder.color || '#6366f1' }} />
                                  </div>
                                  <span className="font-medium truncate">{folder.name}</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <VisibilityBadge visibility={folder.visibility} />
                              </TableCell>
                              <TableCell>
                                <span className="text-sm text-muted-foreground">{folderDocCount}</span>
                              </TableCell>
                              <TableCell>
                                <span className="text-sm text-muted-foreground">{folder.viewCount || 0}</span>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      folderFavoriteMutation.mutate(folder.id);
                                    }}
                                    data-testid={`button-favorite-folder-${folder.id}`}
                                  >
                                    <Star className={`w-3.5 h-3.5 ${folder.isFavorite ? "fill-amber-400 text-amber-400" : ""}`} />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const url = `${window.location.origin}/f/${folder.shareId}`;
                                      navigator.clipboard.writeText(url);
                                      toast({ title: "Link cartella copiato" });
                                    }}
                                    data-testid={`button-share-folder-list-${folder.id}`}
                                  >
                                    <Share2 className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setFolderAnalyticsState({ open: true, folderId: folder.id, folderName: folder.name });
                                    }}
                                    data-testid={`button-analytics-folder-list-${folder.id}`}
                                  >
                                    <BarChart3 className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEditFolder(folder);
                                    }}
                                    data-testid={`button-edit-folder-list-${folder.id}`}
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </Button>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={(e) => e.stopPropagation()}
                                        data-testid={`button-folder-move-list-${folder.id}`}
                                      >
                                        <FolderInput className="w-3.5 h-3.5" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                                      {folder.parentFolderId && (
                                        <>
                                          <DropdownMenuItem
                                            onClick={() => moveFolderMutation.mutate({ folderId: folder.id, parentFolderId: null })}
                                          >
                                            <FolderOpen className="h-4 w-4 mr-2" />
                                            Root (fuori dalle cartelle)
                                          </DropdownMenuItem>
                                          <DropdownMenuSeparator />
                                        </>
                                      )}
                                      {(() => {
                                        const descendants = getDescendantFolderIds(folder.id);
                                        return folders?.filter(f => f.id !== folder.id && f.id !== folder.parentFolderId && !descendants.has(f.id)).map(f => (
                                          <DropdownMenuItem
                                            key={f.id}
                                            onClick={() => moveFolderMutation.mutate({ folderId: folder.id, parentFolderId: f.id })}
                                          >
                                            <Folder className="h-4 w-4 mr-2" />
                                            {f.name}
                                          </DropdownMenuItem>
                                        ));
                                      })()}
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}

            {/* Current folder info bar */}
            {currentFolder && (
              <div className="flex items-center gap-2 mb-4 p-3 bg-muted/50 rounded-lg flex-wrap">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const url = `${window.location.origin}/f/${currentFolder.shareId}`;
                    navigator.clipboard.writeText(url);
                    toast({ title: "Link cartella copiato" });
                  }}
                  data-testid="button-share-current-folder"
                >
                  <Share2 className="w-4 h-4 sm:mr-1" />
                  <span className="hidden sm:inline">Condividi cartella</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(`/f/${currentFolder.shareId}`, "_blank")}
                  data-testid="button-preview-folder"
                >
                  <ExternalLink className="w-4 h-4 sm:mr-1" />
                  <span className="hidden sm:inline">Anteprima</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleEditFolder(currentFolder)}
                  data-testid="button-edit-current-folder"
                >
                  <Settings className="w-4 h-4 sm:mr-1" />
                  <span className="hidden sm:inline">Impostazioni cartella</span>
                </Button>
                <span className="text-sm text-muted-foreground">
                  I documenti ereditano: {currentFolder.visibility === "standard" ? "Standard" : currentFolder.visibility === "public" ? "Pubblico" : currentFolder.visibility === "private" ? "Privato" : "Limitato"}
                </span>
              </div>
            )}

            {currentFolder && (draggedDocId || draggedFolderId) && (
              <div className="mb-4 flex flex-wrap gap-3">
                <div
                  className={`flex-1 min-w-[140px] p-4 border-2 border-dashed rounded-lg text-center transition-colors ${dragOverRoot ? "border-primary bg-primary/5 text-primary" : "border-muted-foreground/30 text-muted-foreground"}`}
                  onDragOver={handleInternalRootDragOver}
                  onDragLeave={handleInternalRootDragLeave}
                  onDrop={handleInternalRootDrop}
                  data-testid="drop-zone-root"
                >
                  <FolderOpen className="w-5 h-5 mx-auto mb-1" />
                  <p className="text-sm font-medium">Root</p>
                </div>
                {folders?.filter(f => f.id !== currentFolderId).map(f => (
                  <div
                    key={f.id}
                    className={`flex-1 min-w-[140px] p-4 border-2 border-dashed rounded-lg text-center transition-colors ${dragOverFolderId === f.id ? "border-primary bg-primary/5 text-primary" : "border-muted-foreground/30 text-muted-foreground"}`}
                    onDragOver={(e) => handleFolderDragOver(e, f.id)}
                    onDragLeave={handleFolderDragLeave}
                    onDrop={(e) => handleFolderDrop(e, f.id)}
                    data-testid={`drop-zone-folder-${f.id}`}
                  >
                    <Folder className="w-5 h-5 mx-auto mb-1" />
                    <p className="text-sm font-medium truncate">{f.name}</p>
                  </div>
                ))}
              </div>
            )}

            {selectedIds.size > 0 && (
              <div className="flex flex-wrap items-center gap-2 p-3 bg-muted/50 border rounded-lg mb-3">
                <span className="text-sm font-medium mr-1" data-testid="text-selected-count">
                  {selectedIds.size} {selectedIds.size === 1 ? "documento selezionato" : "documenti selezionati"}
                </span>
                {folders && folders.length > 0 && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="outline" data-testid="button-bulk-move">
                        <FolderInput className="h-3.5 w-3.5 mr-1" />
                        Sposta in...
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem
                        onClick={() => bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), update: { folderId: null } })}
                        data-testid="bulk-move-to-root"
                      >
                        <FolderOpen className="h-4 w-4 mr-2" />
                        Root (fuori dalle cartelle)
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {folders.map(f => (
                        <DropdownMenuItem
                          key={f.id}
                          onClick={() => bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), update: { folderId: f.id } })}
                          data-testid={`bulk-move-to-${f.id}`}
                        >
                          <Folder className="h-4 w-4 mr-2" />
                          {f.name}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline" data-testid="button-bulk-visibility">
                      <Eye className="h-3.5 w-3.5 mr-1" />
                      Visibilità
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), update: { visibility: "public" } })} data-testid="bulk-visibility-public">
                      Public
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), update: { visibility: "standard" } })} data-testid="bulk-visibility-standard">
                      Standard
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), update: { visibility: "link_only" } })} data-testid="bulk-visibility-link-only">
                      Link Only
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), update: { visibility: "private" } })} data-testid="bulk-visibility-private">
                      Private
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline" data-testid="button-bulk-nda">
                      <Shield className="h-3.5 w-3.5 mr-1" />
                      NDA
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onClick={() => bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), update: { requiresNda: true } })} data-testid="bulk-nda-enable">
                      Abilita NDA
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), update: { requiresNda: false } })} data-testid="bulk-nda-disable">
                      Disabilita NDA
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleBulkDelete}
                  data-testid="button-bulk-delete"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Elimina
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedIds(new Set())}
                  data-testid="button-deselect-all"
                >
                  Deseleziona
                </Button>
              </div>
            )}

            {/* Documents Table */}
            {filteredDocuments && filteredDocuments.length > 0 ? (
              <>
                {/* Mobile card view */}
                <div className="space-y-3 md:hidden">
                  <div className="flex items-center gap-2 mb-2">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={handleSelectAll}
                      data-testid="checkbox-select-all"
                      {...(someSelected ? { "data-state": "indeterminate" } : {})}
                    />
                    <span className="text-xs text-muted-foreground">Seleziona tutti</span>
                  </div>
                  {filteredDocuments.map((doc) => (
                    <div
                      key={doc.id}
                      className="border rounded-lg p-3 bg-card"
                      data-testid={`card-document-${doc.id}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex flex-col items-center gap-1.5 pt-0.5">
                          <Checkbox
                            checked={selectedIds.has(doc.id)}
                            onCheckedChange={(checked) => handleSelectOne(doc.id, !!checked)}
                            data-testid={`checkbox-document-${doc.id}`}
                          />
                          <button
                            onClick={(e) => { e.stopPropagation(); favoriteMutation.mutate(doc.id); }}
                            className="text-muted-foreground hover:text-yellow-500 transition-colors"
                            data-testid={`button-favorite-${doc.id}`}
                          >
                            <Star className={`h-3.5 w-3.5 ${doc.isFavorite ? "fill-yellow-500 text-yellow-500" : ""}`} />
                          </button>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                            <p className="font-medium text-sm truncate" data-testid={`text-document-title-${doc.id}`}>{doc.title}</p>
                          </div>
                          <p className="text-xs text-muted-foreground truncate mb-1.5">{doc.originalFilename}</p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <VisibilityBadge visibility={doc.visibility} />
                            <span>{formatBytes(doc.fileSize)}</span>
                            <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{doc.viewCount}</span>
                            <span className="flex items-center gap-0.5"><Download className="w-3 h-3" />{doc.downloadCount}</span>
                          </div>
                          {doc.tags && doc.tags.length > 0 && (
                            <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                              {doc.tags.map((tag) => (
                                <span
                                  key={tag.id}
                                  className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium"
                                  style={{ backgroundColor: tag.color + '20', color: tag.color }}
                                  data-testid={`tag-badge-${doc.id}-${tag.id}`}
                                >
                                  {tag.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 mt-2 pt-2 border-t border-border/40 overflow-x-auto">
                        <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => window.open(`/d/${doc.shareId}?ownerPreview=true`, "_blank")} title="Visualizza" data-testid={`button-preview-${doc.id}`}><Eye className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => handleView(doc.shareId)} title="Apri" data-testid={`button-open-${doc.id}`}><ExternalLink className="h-3.5 w-3.5" /></Button>
                        <ShareDropdown shareId={doc.shareId} documentTitle={doc.title}>
                          <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" title="Condividi" data-testid={`button-share-${doc.id}`}><Share2 className="h-3.5 w-3.5" /></Button>
                        </ShareDropdown>
                        {isPro && <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" title="Analytics" onClick={() => setAnalyticsState({ open: true, documentId: doc.id, title: doc.title })} data-testid={`button-analytics-${doc.id}`}><BarChart2 className="h-3.5 w-3.5" /></Button>}
                        <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => handleEdit(doc)} title="Modifica" data-testid={`button-edit-${doc.id}`}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => setReplaceDoc({ id: doc.id, title: doc.title })} title="Aggiorna" data-testid={`button-replace-${doc.id}`}><RefreshCw className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0 text-destructive hover:text-destructive" onClick={() => handleDelete(doc.id)} title="Elimina" data-testid={`button-delete-${doc.id}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
                {/* Desktop table view */}
                <div className="border rounded-lg hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">
                          <Checkbox
                            checked={allSelected}
                            onCheckedChange={handleSelectAll}
                            data-testid="checkbox-select-all-desktop"
                            {...(someSelected ? { "data-state": "indeterminate" } : {})}
                          />
                        </TableHead>
                        <TableHead className="w-10"></TableHead>
                        <TableHead>
                          <button
                            className="flex items-center text-xs font-medium hover:text-foreground transition-colors"
                            onClick={() => handleSort("title")}
                            data-testid="sort-title"
                          >
                            Documento
                            <SortIcon column="title" />
                          </button>
                        </TableHead>
                        <TableHead className="w-24">
                          <button
                            className="flex items-center text-xs font-medium hover:text-foreground transition-colors"
                            onClick={() => handleSort("visibility")}
                            data-testid="sort-visibility"
                          >
                            Stato
                            <SortIcon column="visibility" />
                          </button>
                        </TableHead>
                        <TableHead className="w-32">
                          <button
                            className="flex items-center text-xs font-medium hover:text-foreground transition-colors"
                            onClick={() => handleSort("createdAt")}
                            data-testid="sort-date"
                          >
                            Caricato
                            <SortIcon column="createdAt" />
                          </button>
                        </TableHead>
                        <TableHead className="w-24 text-center">
                          <button
                            className="flex items-center justify-center text-xs font-medium hover:text-foreground transition-colors w-full"
                            onClick={() => handleSort("fileSize")}
                            data-testid="sort-size"
                          >
                            Dimensione
                            <SortIcon column="fileSize" />
                          </button>
                        </TableHead>
                        <TableHead className="w-20 text-center">
                          <button
                            className="flex items-center justify-center text-xs font-medium hover:text-foreground transition-colors w-full"
                            onClick={() => handleSort("viewCount")}
                            data-testid="sort-views"
                          >
                            Visite
                            <SortIcon column="viewCount" />
                          </button>
                        </TableHead>
                        <TableHead className="w-24 text-center">
                          <button
                            className="flex items-center justify-center text-xs font-medium hover:text-foreground transition-colors w-full"
                            onClick={() => handleSort("downloadCount")}
                            data-testid="sort-downloads"
                          >
                            Download
                            <SortIcon column="downloadCount" />
                          </button>
                        </TableHead>
                        <TableHead className="w-40 text-right">Azioni</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredDocuments.map((doc) => (
                        <TableRow
                          key={doc.id}
                          data-testid={`row-document-${doc.id}`}
                          draggable
                          onDragStart={(e) => handleDragStart(e, doc.id)}
                          onDragEnd={handleDragEnd}
                          className={`${draggedDocId === doc.id ? "opacity-50" : ""} cursor-grab active:cursor-grabbing`}
                        >
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <GripVertical className="h-4 w-4 text-muted-foreground/50 flex-shrink-0" />
                              <Checkbox
                                checked={selectedIds.has(doc.id)}
                                onCheckedChange={(checked) => handleSelectOne(doc.id, !!checked)}
                                data-testid={`checkbox-document-${doc.id}`}
                              />
                            </div>
                          </TableCell>
                          <TableCell className="w-10">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                favoriteMutation.mutate(doc.id);
                              }}
                              className="text-muted-foreground hover:text-yellow-500 transition-colors"
                              data-testid={`button-favorite-${doc.id}`}
                            >
                              <Star className={`h-4 w-4 ${doc.isFavorite ? "fill-yellow-500 text-yellow-500" : ""}`} />
                            </button>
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
                                {doc.tags && doc.tags.length > 0 && (
                                  <div className="flex items-center gap-1 mt-1 flex-wrap">
                                    {doc.tags.map((tag) => (
                                      <span
                                        key={tag.id}
                                        className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium"
                                        style={{ backgroundColor: tag.color + '20', color: tag.color }}
                                        data-testid={`tag-badge-${doc.id}-${tag.id}`}
                                      >
                                        {tag.name}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <VisibilityBadge visibility={doc.visibility} />
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(doc.createdAt)}
                          </TableCell>
                          <TableCell className="text-center text-sm text-muted-foreground">
                            {formatBytes(doc.fileSize)}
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
                                onClick={() => window.open(`/d/${doc.shareId}?ownerPreview=true`, "_blank")}
                                title="Visualizza"
                                data-testid={`button-preview-${doc.id}`}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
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
                              {isPro && (
                              <Button
                                size="icon"
                                variant="ghost"
                                title="Analytics"
                                onClick={() => setAnalyticsState({ open: true, documentId: doc.id, title: doc.title })}
                                data-testid={`button-analytics-${doc.id}`}
                              >
                                <BarChart2 className="h-4 w-4" />
                              </Button>
                              )}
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
                                onClick={() => setReplaceDoc({ id: doc.id, title: doc.title })}
                                title="Aggiorna file"
                                data-testid={`button-replace-${doc.id}`}
                              >
                                <RefreshCw className="h-4 w-4" />
                              </Button>
                              {folders && folders.length > 0 && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      title="Sposta in..."
                                      data-testid={`button-move-${doc.id}`}
                                    >
                                      <FolderInput className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    {doc.folderId && (
                                      <>
                                        <DropdownMenuItem
                                          onClick={() => moveToFolderMutation.mutate({ docId: doc.id, folderId: null })}
                                          data-testid={`move-to-root-${doc.id}`}
                                        >
                                          <FolderOpen className="h-4 w-4 mr-2" />
                                          Root (fuori dalle cartelle)
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                      </>
                                    )}
                                    {folders
                                      .filter(f => f.id !== doc.folderId)
                                      .map(f => (
                                        <DropdownMenuItem
                                          key={f.id}
                                          onClick={() => moveToFolderMutation.mutate({ docId: doc.id, folderId: f.id })}
                                          data-testid={`move-to-folder-${f.id}-${doc.id}`}
                                        >
                                          <Folder className="h-4 w-4 mr-2" />
                                          {f.name}
                                        </DropdownMenuItem>
                                      ))
                                    }
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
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
                  {searchQuery ? "Nessun risultato" : currentFolderId ? "Cartella vuota" : "Nessun documento"}
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  {searchQuery
                    ? "Prova con altri termini"
                    : currentFolderId
                    ? "Carica un documento in questa cartella"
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
          </>
        )}
      </main>

      <UploadModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploadComplete={() => queryClient.invalidateQueries({ queryKey: ["/api/documents"] })}
        folderId={currentFolderId}
      />

      <CreateFolderModal
        open={createFolderOpen}
        onOpenChange={setCreateFolderOpen}
        parentFolderId={currentFolderId}
      />

      <EditDocumentModal
        open={editState.open}
        onOpenChange={(open) => setEditState((s) => ({ ...s, open }))}
        document={editState.document}
        folders={folders || []}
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
        isPro={isPro}
      />

      <EditFolderModal
        open={editFolderState.open}
        onOpenChange={(open) => setEditFolderState((s) => ({ ...s, open }))}
        folder={editFolderState.folder}
        onDelete={() => {
          if (editFolderState.folder) {
            handleDeleteFolder(editFolderState.folder.id);
          }
        }}
        isPro={isPro}
      />

      <AnalyticsModal
        open={analyticsState.open}
        onOpenChange={(open) => setAnalyticsState((s) => ({ ...s, open }))}
        documentId={analyticsState.documentId}
        documentTitle={analyticsState.title}
      />

      <FolderAnalyticsModal
        open={folderAnalyticsState.open}
        onOpenChange={(open) => setFolderAnalyticsState((s) => ({ ...s, open }))}
        folderId={folderAnalyticsState.folderId}
        folderName={folderAnalyticsState.folderName}
      />

      <ProjectRoomAnalyticsModal
        open={roomAnalyticsState.open}
        onOpenChange={(open) => setRoomAnalyticsState((s) => ({ ...s, open }))}
        roomId={roomAnalyticsState.roomId}
        roomName={roomAnalyticsState.roomName}
      />

      <SubmissionsModal
        open={submissionsState.open}
        onOpenChange={(open) => setSubmissionsState((s) => ({ ...s, open }))}
        documentId={submissionsState.documentId}
        documentTitle={submissionsState.title}
      />

      <ReplaceFileModal
        open={!!replaceDoc}
        onOpenChange={(open) => { if (!open) setReplaceDoc(null); }}
        documentId={replaceDoc?.id || ""}
        documentTitle={replaceDoc?.title || ""}
        onReplaceComplete={() => {
          setReplaceDoc(null);
          queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
        }}
      />

      <AlertDialog open={deleteConfirm.open} onOpenChange={(open) => { if (!open) setDeleteConfirm({ open: false, ids: [] }); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteConfirm.ids.length === 1 ? "Sei sicuro di eliminare il documento?" : `Sei sicuro di eliminare ${deleteConfirm.ids.length} documenti?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteConfirm.ids.length === 1
                ? "Questa azione è irreversibile. Il documento verrà eliminato definitivamente."
                : `Questa azione è irreversibile. I ${deleteConfirm.ids.length} documenti selezionati verranno eliminati definitivamente.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Elimina
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!settingsRoom} onOpenChange={(open) => { if (!open) setSettingsRoom(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Impostazioni di Condivisione</DialogTitle>
            <DialogDescription>
              Configura visibilita e sicurezza per {settingsRoom?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-3">
              <Label className="text-sm font-semibold">Visibilita</Label>
              <Select value={settingsVisibility} onValueChange={setSettingsVisibility}>
                <SelectTrigger data-testid="select-room-visibility">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="public">Pubblico - Chiunque con il link</SelectItem>
                  <SelectItem value="private">Privato - Protetto da password</SelectItem>
                  <SelectItem value="limited">Accesso limitato - Solo email autorizzate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {settingsVisibility === "private" && (
              <div className="space-y-2">
                <Label>Password di accesso</Label>
                <Input
                  type="password"
                  value={settingsAccessPassword}
                  onChange={(e) => setSettingsAccessPassword(e.target.value)}
                  placeholder="Inserisci password..."
                  data-testid="input-room-access-password"
                />
              </div>
            )}
            <div className="space-y-4 border-t pt-4">
              <Label className="text-sm font-semibold">NDA & Sicurezza</Label>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5 pr-4">
                  <p className="text-sm font-medium">Richiedi accettazione NDA</p>
                  <p className="text-xs text-muted-foreground">Il visitatore compila un form con nome, email e cellulare e accetta i termini</p>
                </div>
                <Switch
                  checked={settingsRequiresNda}
                  onCheckedChange={setSettingsRequiresNda}
                  data-testid="switch-room-requires-nda"
                />
              </div>
              {settingsRequiresNda && (
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5 pr-4">
                    <p className="text-sm font-medium">Richiedi firma elettronica</p>
                    <p className="text-xs text-muted-foreground">Il visitatore deve firmare elettronicamente l'NDA</p>
                  </div>
                  <Switch
                    checked={settingsRequiresSignature}
                    onCheckedChange={setSettingsRequiresSignature}
                    data-testid="switch-room-requires-signature"
                  />
                </div>
              )}
            </div>
            <div className="space-y-4 border-t pt-4">
              <Label className="text-sm font-semibold">Pubblicazione</Label>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5 pr-4">
                  <p className="text-sm font-medium">Mostra in Progetti pubblicati</p>
                  <p className="text-xs text-muted-foreground">Il progetto sarà visibile nella pagina pubblica dei progetti</p>
                </div>
                <Switch
                  checked={settingsShowInMarketplace}
                  onCheckedChange={setSettingsShowInMarketplace}
                  data-testid="switch-room-show-in-marketplace"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettingsRoom(null)} data-testid="button-cancel-room-settings">
              Annulla
            </Button>
            <Button
              onClick={() => saveRoomSettingsMutation.mutate()}
              disabled={saveRoomSettingsMutation.isPending}
              data-testid="button-save-room-settings"
            >
              {saveRoomSettingsMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
