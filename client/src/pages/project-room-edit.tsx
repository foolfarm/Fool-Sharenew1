import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useLocation, useParams } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Save,
  FileText,
  Users,
  DollarSign,
  FolderOpen,
  Settings,
  Link as LinkIcon,
  BarChart3,
  Eye,
  EyeOff,
  Lock,
  Globe,
  UserCheck,
  Mail,
  Copy,
  X,
  Briefcase,
  Youtube,
  Handshake,
  Check,
  MoreHorizontal,
  UserPlus,
  Phone,
  Pencil,
  Ban,
  ImagePlus,
  GripVertical,
} from "lucide-react";
import { Link } from "wouter";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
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
import type { ProjectRoom, Folder as FolderType, Document } from "@shared/schema";
import { FolderAnalyticsModal } from "@/components/FolderAnalyticsModal";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { format, parseISO } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type TeamMember = { name: string; role: string; linkedIn: string; experience: string; email: string; photoUrl: string };
type KPI = { label: string; value: string };
type UseOfFundsItem = { category: string; percentage: string; description: string };
type CapDiscount = { cap: string; discount: string };

function centsToEur(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "";
  const raw = (cents / 100).toString();
  return formatEurInput(raw);
}

function eurToCents(eur: string): number | null {
  if (!eur || eur.trim() === "") return null;
  const cleaned = eur.replace(/\./g, "").replace(",", ".");
  const val = parseFloat(cleaned);
  if (isNaN(val)) return null;
  return Math.round(val * 100);
}

function formatEurInput(value: string): string {
  const cleaned = value.replace(/[^\d,]/g, "");
  const parts = cleaned.split(",");
  const intPart = parts[0] || "";
  const digits = intPart.replace(/^0+(?=\d)/, "");
  const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (parts.length > 1) {
    return formatted + "," + parts[1].slice(0, 2);
  }
  return formatted;
}

function handleEurChange(setter: (v: string) => void) {
  return (e: React.ChangeEvent<HTMLInputElement>) => {
    setter(formatEurInput(e.target.value));
  };
}

function parseJsonField<T>(json: string | null | undefined, fallback: T): T {
  if (!json) return fallback;
  try {
    return JSON.parse(json);
  } catch {
    return fallback;
  }
}

type Broker = {
  id: string;
  projectRoomId: string;
  email: string;
  name: string | null;
  referralCode: string;
  commissionPercent: number;
  createdAt: string;
};

function BrokersSection({ roomId, shareId }: { roomId: string; shareId: string }) {
  const { toast } = useToast();
  const [newBrokerName, setNewBrokerName] = useState("");
  const [newBrokerEmail, setNewBrokerEmail] = useState("");
  const [newBrokerCommission, setNewBrokerCommission] = useState(0);
  const [editingBrokerId, setEditingBrokerId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editCommission, setEditCommission] = useState(0);

  const { data: brokers, isLoading } = useQuery<Broker[]>({
    queryKey: ["/api/project-rooms", roomId, "brokers"],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/${roomId}/brokers`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!roomId,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/project-rooms/${roomId}/brokers`, {
        name: newBrokerName,
        email: newBrokerEmail,
        commissionPercent: newBrokerCommission,
        projectRoomId: roomId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "brokers"] });
      setNewBrokerName("");
      setNewBrokerEmail("");
      setNewBrokerCommission(0);
      toast({ title: "Procacciatore aggiunto" });
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (brokerId: string) => {
      await apiRequest("DELETE", `/api/project-rooms/${roomId}/brokers/${brokerId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "brokers"] });
      toast({ title: "Procacciatore rimosso" });
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (brokerId: string) => {
      await apiRequest("PATCH", `/api/project-rooms/${roomId}/brokers/${brokerId}`, {
        name: editName,
        email: editEmail,
        commissionPercent: editCommission,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "brokers"] });
      setEditingBrokerId(null);
      toast({ title: "Procacciatore aggiornato" });
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const startEditing = (broker: Broker) => {
    setEditingBrokerId(broker.id);
    setEditName(broker.name || "");
    setEditEmail(broker.email);
    setEditCommission(broker.commissionPercent);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Procacciatori / Broker</CardTitle>
        <CardDescription>Gestisci intermediari e procacciatori per tracciare i referral degli investitori.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-end gap-2 flex-wrap">
          <div className="space-y-1 flex-1 min-w-[120px]">
            <Label>Nome</Label>
            <Input
              value={newBrokerName}
              onChange={(e) => setNewBrokerName(e.target.value)}
              placeholder="Nome"
              data-testid="input-broker-name"
            />
          </div>
          <div className="space-y-1 flex-1 min-w-[120px]">
            <Label>Email</Label>
            <Input
              value={newBrokerEmail}
              onChange={(e) => setNewBrokerEmail(e.target.value)}
              placeholder="Email"
              data-testid="input-broker-email"
            />
          </div>
          <div className="space-y-1 w-[120px]">
            <Label>Commissione %</Label>
            <Input
              type="number"
              min={0}
              max={100}
              value={newBrokerCommission}
              onChange={(e) => setNewBrokerCommission(Number(e.target.value))}
              data-testid="input-broker-commission"
            />
          </div>
          <Button
            size="icon"
            onClick={() => addMutation.mutate()}
            disabled={!newBrokerName.trim() || !newBrokerEmail.trim() || addMutation.isPending}
            data-testid="button-add-broker"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        )}

        {brokers && brokers.length > 0 && (
          <div className="space-y-2">
            {brokers.map((broker) => (
              <div
                key={broker.id}
                className="flex items-center gap-2 rounded-md border p-3 flex-wrap"
                data-testid={`broker-row-${broker.id}`}
              >
                {editingBrokerId === broker.id ? (
                  <>
                    <Input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 min-w-[100px]"
                      data-testid="input-edit-broker-name"
                    />
                    <Input
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      className="flex-1 min-w-[100px]"
                      data-testid="input-edit-broker-email"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={editCommission}
                      onChange={(e) => setEditCommission(Number(e.target.value))}
                      className="w-[80px]"
                      data-testid="input-edit-broker-commission"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => updateMutation.mutate(broker.id)}
                      disabled={updateMutation.isPending}
                      data-testid="button-save-broker"
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setEditingBrokerId(null)}
                      data-testid="button-cancel-edit-broker"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="text-sm font-medium" data-testid={`text-broker-name-${broker.id}`}>
                      {broker.name || "—"}
                    </span>
                    <span className="text-sm text-muted-foreground" data-testid={`text-broker-email-${broker.id}`}>
                      {broker.email}
                    </span>
                    <Badge variant="secondary" className="text-xs">
                      {broker.commissionPercent}%
                    </Badge>
                    <div className="flex-1" />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        const link = `${window.location.origin}/p/${shareId}?ref=${broker.referralCode}`;
                        navigator.clipboard.writeText(link);
                        toast({ title: "Link copiato!" });
                      }}
                      data-testid={`button-copy-broker-link-${broker.id}`}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => startEditing(broker)}
                      data-testid={`button-edit-broker-${broker.id}`}
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteMutation.mutate(broker.id)}
                      disabled={deleteMutation.isPending}
                      data-testid={`button-delete-broker-${broker.id}`}
                    >
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {brokers && brokers.length === 0 && !isLoading && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Nessun procacciatore aggiunto.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

type AnalyticsCommitment = {
  id: string;
  projectRoomId: string;
  investorName: string;
  investorEmail: string;
  amount: number;
  status: string;
  displayPreference: string;
  note: string | null;
  ipAddress: string | null;
  brokerId: string | null;
  brokerCode: string | null;
  cancellationToken: string | null;
  cancellationReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string | null;
};

type AnalyticsResponse = {
  totalCommitments: number;
  totalAmount: number;
  commitmentsByStatus: { status: string; count: number; amount: number }[];
  commitments: AnalyticsCommitment[];
};

const statusColors: Record<string, string> = {
  interested: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  soft_committed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  confirmed: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  cancelled: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
};

const statusLabels: Record<string, string> = {
  interested: "interested",
  soft_committed: "soft_committed",
  confirmed: "confirmed",
  cancelled: "cancellato",
};

function formatAmount(cents: number, cur: string): string {
  return (cents / 100).toLocaleString("it-IT", { minimumFractionDigits: 0 }) + ` ${cur}`;
}

function CommitmentsOverview({ roomId, currency }: { roomId: string; currency: string }) {
  const { toast } = useToast();

  const { data: analytics, isLoading } = useQuery<AnalyticsResponse>({
    queryKey: ["/api/project-rooms", roomId, "analytics"],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/${roomId}/analytics`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load analytics");
      return res.json();
    },
    enabled: !!roomId,
  });

  const { data: brokers } = useQuery<Broker[]>({
    queryKey: ["/api/project-rooms", roomId, "brokers"],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/${roomId}/brokers`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!roomId,
  });

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingCommitment, setEditingCommitment] = useState<{ id: string; investorName: string; investorEmail: string; amount: number; displayPreference: string } | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDisplayPref, setEditDisplayPref] = useState("full_name");

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addAmount, setAddAmount] = useState("");
  const [addDisplayPref, setAddDisplayPref] = useState("full_name");
  const [addStatus, setAddStatus] = useState("interested");
  const [addNote, setAddNote] = useState("");

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancellingCommitmentId, setCancellingCommitmentId] = useState<string | null>(null);
  const [cancellationReason, setCancellationReason] = useState("");

  const updateStatusMutation = useMutation({
    mutationFn: async ({ commitmentId, status }: { commitmentId: string; status: string }) => {
      await apiRequest("PATCH", `/api/project-rooms/${roomId}/commitments/${commitmentId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "analytics"] });
      toast({ title: "Stato aggiornato" });
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const editMutation = useMutation({
    mutationFn: async ({ commitmentId, data }: { commitmentId: string; data: { investorName: string; investorEmail: string; amount: number; displayPreference: string } }) => {
      await apiRequest("PATCH", `/api/project-rooms/${roomId}/commitments/${commitmentId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "analytics"] });
      toast({ title: "Commitment aggiornato" });
      setEditDialogOpen(false);
      setEditingCommitment(null);
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async ({ commitmentId, cancellationReason }: { commitmentId: string; cancellationReason: string }) => {
      await apiRequest("PATCH", `/api/project-rooms/${roomId}/commitments/${commitmentId}`, { status: "cancelled", cancellationReason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "analytics"] });
      toast({ title: "Commitment cancellato" });
      setCancelDialogOpen(false);
      setCancellingCommitmentId(null);
      setCancellationReason("");
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const addMutation = useMutation({
    mutationFn: async (data: { investorName: string; investorEmail: string; amount: number; displayPreference: string; status: string; note: string }) => {
      await apiRequest("POST", `/api/project-rooms/${roomId}/commitments`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "analytics"] });
      toast({ title: "Commitment aggiunto" });
      setAddDialogOpen(false);
      setAddName(""); setAddEmail(""); setAddAmount(""); setAddDisplayPref("full_name"); setAddStatus("interested"); setAddNote("");
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const openEditDialog = (c: AnalyticsCommitment) => {
    setEditingCommitment({ id: c.id, investorName: c.investorName, investorEmail: c.investorEmail, amount: c.amount, displayPreference: c.displayPreference });
    setEditName(c.investorName);
    setEditEmail(c.investorEmail);
    setEditAmount(formatEurInput((c.amount / 100).toString()));
    setEditDisplayPref(c.displayPreference || "full_name");
    setEditDialogOpen(true);
  };

  const handleEditSubmit = () => {
    if (!editingCommitment) return;
    const cents = eurToCents(editAmount);
    if (!editName.trim() || !editEmail.trim() || !cents || cents <= 0) {
      toast({ title: "Errore", description: "Compila tutti i campi correttamente.", variant: "destructive" });
      return;
    }
    editMutation.mutate({
      commitmentId: editingCommitment.id,
      data: { investorName: editName.trim(), investorEmail: editEmail.trim(), amount: cents, displayPreference: editDisplayPref },
    });
  };

  const handleAddSubmit = () => {
    const cents = eurToCents(addAmount);
    if (!addName.trim() || !addEmail.trim() || !cents || cents <= 0) {
      toast({ title: "Errore", description: "Compila tutti i campi correttamente.", variant: "destructive" });
      return;
    }
    addMutation.mutate({
      investorName: addName.trim(),
      investorEmail: addEmail.trim(),
      amount: cents,
      displayPreference: addDisplayPref,
      status: addStatus,
      note: addNote.trim(),
    });
  };

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingCommitmentId, setDeletingCommitmentId] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: async (commitmentId: string) => {
      await apiRequest("DELETE", `/api/project-rooms/${roomId}/commitments/${commitmentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "analytics"] });
      toast({ title: "Commitment eliminato" });
      setDeleteDialogOpen(false);
      setDeletingCommitmentId(null);
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const openDeleteDialog = (commitmentId: string) => {
    setDeletingCommitmentId(commitmentId);
    setDeleteDialogOpen(true);
  };

  const openCancelDialog = (commitmentId: string) => {
    setCancellingCommitmentId(commitmentId);
    setCancellationReason("");
    setCancelDialogOpen(true);
  };

  const handleCancelSubmit = () => {
    if (!cancellingCommitmentId || !cancellationReason.trim()) {
      toast({ title: "Errore", description: "La motivazione è obbligatoria.", variant: "destructive" });
      return;
    }
    cancelMutation.mutate({ commitmentId: cancellingCommitmentId, cancellationReason: cancellationReason.trim() });
  };

  const brokersMap = new Map<string, Broker>();
  if (brokers) {
    brokers.forEach((b) => brokersMap.set(b.id, b));
  }

  const sortedCommitments = analytics?.commitments
    ? [...analytics.commitments].sort((a, b) => {
        const aCancelled = a.status === "cancelled" ? 1 : 0;
        const bCancelled = b.status === "cancelled" ? 1 : 0;
        if (aCancelled !== bCancelled) return aCancelled - bCancelled;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
    : [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle data-testid="text-commitments-title">Commitment Ricevuti</CardTitle>
          <CardDescription data-testid="text-commitments-total">
            Totale: {analytics ? formatAmount(analytics.totalAmount, currency) : "—"} ({analytics?.totalCommitments ?? 0} commitment)
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={() => setAddDialogOpen(true)} data-testid="button-add-commitment">
          <Plus className="h-4 w-4 mr-1" />
          Aggiungi
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {analytics && analytics.commitmentsByStatus.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap" data-testid="commitments-summary-bar">
            {analytics.commitmentsByStatus.map((s) => (
              <Badge
                key={s.status}
                variant="outline"
                className={statusColors[s.status] || ""}
                data-testid={`badge-status-summary-${s.status}`}
              >
                {s.status}: {s.count} ({formatAmount(s.amount, currency)})
              </Badge>
            ))}
          </div>
        )}

        {isLoading && (
          <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-commitments-loading">
            Caricamento...
          </p>
        )}

        {!isLoading && sortedCommitments.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-commitments-empty">
            Nessun commitment ricevuto.
          </p>
        )}

        {sortedCommitments.length > 0 && (
          <div className="space-y-3">
            {sortedCommitments.map((c) => {
              const broker = c.brokerId ? brokersMap.get(c.brokerId) : null;
              const commission = broker ? (broker.commissionPercent * c.amount / 100 / 100) : 0;
              const isCancelled = c.status === "cancelled";

              return (
                <div
                  key={c.id}
                  className={`border rounded-lg p-3 ${isCancelled ? "opacity-60" : ""}`}
                  data-testid={`commitment-row-${c.id}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`font-medium text-sm ${isCancelled ? "line-through" : ""}`} data-testid={`text-commitment-name-${c.id}`}>
                          {c.investorName}
                        </span>
                        <Badge
                          variant="outline"
                          className={`text-xs ${statusColors[c.status] || ""}`}
                          data-testid={`badge-commitment-status-${c.id}`}
                        >
                          {statusLabels[c.status] || c.status}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className={isCancelled ? "line-through" : ""} data-testid={`text-commitment-email-${c.id}`}>
                          {c.investorEmail}
                        </span>
                        <span className="font-medium text-foreground" data-testid={`text-commitment-amount-${c.id}`}>
                          {formatAmount(c.amount, currency)}
                        </span>
                        <span data-testid={`text-commitment-date-${c.id}`}>
                          {new Date(c.createdAt).toLocaleDateString("it-IT")}
                        </span>
                        <span className="italic" data-testid={`text-commitment-visibility-${c.id}`}>
                          {c.displayPreference === "anonymous" ? "anonimo" : c.displayPreference === "founder_only" ? "solo fondatore" : "visibile"}
                        </span>
                        {broker && (
                          <>
                            <span data-testid={`text-commitment-broker-${c.id}`}>Broker: {broker.name}</span>
                            <span data-testid={`text-commitment-commission-${c.id}`}>Comm: {formatAmount(Math.round(commission * 100), currency)}</span>
                          </>
                        )}
                      </div>
                      {isCancelled && c.cancellationReason && (
                        <p className="text-xs text-muted-foreground mt-1" data-testid={`text-cancellation-reason-${c.id}`}>
                          Motivo: {c.cancellationReason}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {!isCancelled ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditDialog(c)}
                            data-testid={`button-edit-commitment-${c.id}`}
                            title="Modifica"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button size="sm" variant="outline" data-testid={`button-status-change-${c.id}`} title="Cambia stato">
                                <MoreHorizontal className="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => updateStatusMutation.mutate({ commitmentId: c.id, status: "interested" })} data-testid={`button-status-interested-${c.id}`}>
                                Interested
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => updateStatusMutation.mutate({ commitmentId: c.id, status: "soft_committed" })} data-testid={`button-status-soft-committed-${c.id}`}>
                                Soft Committed
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => updateStatusMutation.mutate({ commitmentId: c.id, status: "confirmed" })} data-testid={`button-status-confirmed-${c.id}`}>
                                Confirmed
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-amber-600 hover:text-amber-700 border-amber-300"
                            onClick={() => openCancelDialog(c.id)}
                            data-testid={`button-cancel-commitment-${c.id}`}
                            title="Cancella con motivazione"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive hover:text-destructive border-destructive/30"
                            onClick={() => openDeleteDialog(c.id)}
                            data-testid={`button-delete-commitment-${c.id}`}
                            title="Elimina definitivamente"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:text-destructive border-destructive/30"
                          onClick={() => openDeleteDialog(c.id)}
                          data-testid={`button-delete-commitment-cancelled-${c.id}`}
                          title="Elimina definitivamente"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {sortedCommitments.some((c) => c.note) && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-medium text-muted-foreground">Note:</p>
            {sortedCommitments.filter((c) => c.note).map((c) => (
              <div key={c.id} className="text-xs text-muted-foreground" data-testid={`text-commitment-note-${c.id}`}>
                <span className="font-medium">{c.investorName}:</span> {c.note}
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={editDialogOpen} onOpenChange={(open) => { if (!open) { setEditDialogOpen(false); setEditingCommitment(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-edit-dialog-title">Modifica Commitment</DialogTitle>
            <DialogDescription>Modifica i dati del commitment selezionato.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nome Investitore</Label>
              <Input id="edit-name" value={editName} onChange={(e) => setEditName(e.target.value)} data-testid="input-edit-name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-email">Email</Label>
              <Input id="edit-email" type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} data-testid="input-edit-email" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-amount">Importo ({currency})</Label>
              <Input id="edit-amount" type="text" inputMode="decimal" value={editAmount} onChange={handleEurChange(setEditAmount)} data-testid="input-edit-amount" />
            </div>
            <div className="space-y-2">
              <Label>Visibilità</Label>
              <Select value={editDisplayPref} onValueChange={setEditDisplayPref}>
                <SelectTrigger data-testid="select-edit-display-pref">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_name">Nome visibile</SelectItem>
                  <SelectItem value="anonymous">Anonimo</SelectItem>
                  <SelectItem value="founder_only">Solo fondatore</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditDialogOpen(false); setEditingCommitment(null); }} data-testid="button-edit-cancel">Annulla</Button>
            <Button onClick={handleEditSubmit} disabled={editMutation.isPending} data-testid="button-edit-save">
              {editMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addDialogOpen} onOpenChange={(open) => { if (!open) { setAddDialogOpen(false); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-add-dialog-title">Aggiungi Commitment Manuale</DialogTitle>
            <DialogDescription>Inserisci manualmente un nuovo commitment per questo progetto.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="add-name">Nome Investitore *</Label>
                <Input id="add-name" value={addName} onChange={(e) => setAddName(e.target.value)} placeholder="Nome e cognome" data-testid="input-add-name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="add-email">Email *</Label>
                <Input id="add-email" type="email" value={addEmail} onChange={(e) => setAddEmail(e.target.value)} placeholder="email@esempio.com" data-testid="input-add-email" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="add-amount">Importo ({currency}) *</Label>
                <Input id="add-amount" type="text" inputMode="decimal" value={addAmount} onChange={handleEurChange(setAddAmount)} placeholder="es. 10.000" data-testid="input-add-amount" />
              </div>
              <div className="space-y-2">
                <Label>Stato</Label>
                <Select value={addStatus} onValueChange={setAddStatus}>
                  <SelectTrigger data-testid="select-add-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="interested">Interested</SelectItem>
                    <SelectItem value="soft_committed">Soft Committed</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Visibilità</Label>
              <Select value={addDisplayPref} onValueChange={setAddDisplayPref}>
                <SelectTrigger data-testid="select-add-display-pref">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_name">Nome visibile</SelectItem>
                  <SelectItem value="anonymous">Anonimo</SelectItem>
                  <SelectItem value="founder_only">Solo fondatore</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="add-note">Note (opzionale)</Label>
              <Textarea id="add-note" value={addNote} onChange={(e) => setAddNote(e.target.value)} placeholder="Note aggiuntive..." rows={2} data-testid="input-add-note" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)} data-testid="button-add-cancel">Annulla</Button>
            <Button onClick={handleAddSubmit} disabled={addMutation.isPending} data-testid="button-add-save">
              {addMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Aggiungi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={cancelDialogOpen} onOpenChange={(open) => { if (!open) { setCancelDialogOpen(false); setCancellingCommitmentId(null); setCancellationReason(""); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle data-testid="text-cancel-dialog-title">Cancella Commitment</AlertDialogTitle>
            <AlertDialogDescription>Inserisci la motivazione della cancellazione. Questo campo è obbligatorio.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <Textarea
              placeholder="Motivazione della cancellazione..."
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
              data-testid="input-cancellation-reason"
            />
          </div>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => { setCancelDialogOpen(false); setCancellingCommitmentId(null); setCancellationReason(""); }} data-testid="button-cancel-dialog-cancel">Annulla</Button>
            <Button
              onClick={handleCancelSubmit}
              disabled={!cancellationReason.trim() || cancelMutation.isPending}
              data-testid="button-cancel-dialog-confirm"
              variant="destructive"
            >
              {cancelMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Conferma Cancellazione
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={(open) => { if (!open) { setDeleteDialogOpen(false); setDeletingCommitmentId(null); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle data-testid="text-delete-dialog-title">Elimina Commitment</AlertDialogTitle>
            <AlertDialogDescription>Sei sicuro di voler eliminare definitivamente questo commitment? Questa azione è irreversibile.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-delete-dialog-cancel">Annulla</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { if (deletingCommitmentId) deleteMutation.mutate(deletingCommitmentId); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              data-testid="button-delete-dialog-confirm"
            >
              {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Elimina definitivamente
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function MaOffersOverview({ roomId, currency }: { roomId: string; currency: string }) {
  const { toast } = useToast();

  const { data: offers, isLoading } = useQuery<any[]>({
    queryKey: ["/api/project-rooms", roomId, "ma-offers"],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/${roomId}/ma-offers`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load offers");
      return res.json();
    },
    enabled: !!roomId,
  });

  const { data: brokers } = useQuery<Broker[]>({
    queryKey: ["/api/project-rooms", roomId, "brokers"],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/${roomId}/brokers`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!roomId,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ offerId, status }: { offerId: string; status: string }) => {
      await apiRequest("PATCH", `/api/project-rooms/${roomId}/ma-offers/${offerId}`, { status });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "ma-offers"] });
      toast({ title: variables.status === "accepted" ? "Proposta accettata" : "Proposta rifiutata" });
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const brokersMap = new Map<any, any>();
  if (brokers) brokers.forEach(b => brokersMap.set(b.id, b));

  const sortedOffers = offers ? [...offers].sort((a, b) => {
    const statusOrder: Record<string, number> = { pending: 0, accepted: 1, rejected: 2 };
    if (statusOrder[a.status] !== statusOrder[b.status]) return statusOrder[a.status] - statusOrder[b.status];
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  }) : [];

  const offerStatusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    accepted: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };

  const offerStatusLabels: Record<string, string> = {
    pending: "In Attesa",
    accepted: "Accettata",
    rejected: "Rifiutata",
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle data-testid="text-offers-title">Proposte di Acquisto</CardTitle>
        <CardDescription data-testid="text-offers-count">
          {offers ? `${offers.length} proposte ricevute` : "Caricamento..."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && (
          <p className="text-sm text-muted-foreground text-center py-4">Caricamento...</p>
        )}

        {!isLoading && sortedOffers.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-offers-empty">
            Nessuna proposta ricevuta.
          </p>
        )}

        {sortedOffers.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-3">Acquirente</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Offerta</th>
                  <th className="py-2 pr-3">Stato</th>
                  <th className="py-2 pr-3">Procacciatore</th>
                  <th className="py-2 pr-3">Commissione</th>
                  <th className="py-2 pr-3">Data</th>
                  <th className="py-2 pr-3">Azioni</th>
                </tr>
              </thead>
              <tbody>
                {sortedOffers.map((offer: any) => {
                  const broker = offer.brokerId ? brokersMap.get(offer.brokerId) : null;
                  const commission = broker ? (broker.commissionPercent * offer.amount / 100 / 100) : 0;
                  
                  return (
                    <tr key={offer.id} className={`border-b ${offer.status === "rejected" ? "opacity-60" : ""}`} data-testid={`offer-row-${offer.id}`}>
                      <td className="py-2 pr-3" data-testid={`text-offer-name-${offer.id}`}>{offer.buyerName}</td>
                      <td className="py-2 pr-3" data-testid={`text-offer-email-${offer.id}`}>{offer.buyerEmail}</td>
                      <td className="py-2 pr-3 font-medium" data-testid={`text-offer-amount-${offer.id}`}>
                        {formatAmount(offer.amount, currency)}
                      </td>
                      <td className="py-2 pr-3">
                        <Badge variant="outline" className={offerStatusColors[offer.status] || ""} data-testid={`badge-offer-status-${offer.id}`}>
                          {offerStatusLabels[offer.status] || offer.status}
                        </Badge>
                      </td>
                      <td className="py-2 pr-3">{broker?.name || "—"}</td>
                      <td className="py-2 pr-3">{broker ? formatAmount(Math.round(commission * 100), currency) : "—"}</td>
                      <td className="py-2 pr-3">{new Date(offer.createdAt).toLocaleDateString("it-IT")}</td>
                      <td className="py-2 pr-3">
                        {offer.status === "pending" ? (
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                if (window.confirm(`Accettare la proposta di ${offer.buyerName} per ${formatAmount(offer.amount, currency)}? Verrà inviata un'email di conferma all'acquirente.`)) {
                                  updateStatusMutation.mutate({ offerId: offer.id, status: "accepted" });
                                }
                              }}
                              disabled={updateStatusMutation.isPending}
                              data-testid={`button-accept-offer-${offer.id}`}
                            >
                              <Check className="h-3 w-3 mr-1" />
                              Accetta
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatusMutation.mutate({ offerId: offer.id, status: "rejected" })}
                              disabled={updateStatusMutation.isPending}
                              data-testid={`button-reject-offer-${offer.id}`}
                            >
                              <X className="h-3 w-3 mr-1" />
                              Rifiuta
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {offerStatusLabels[offer.status]}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {sortedOffers.some((o: any) => o.note) && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-medium text-muted-foreground">Note:</p>
            {sortedOffers.filter((o: any) => o.note).map((o: any) => (
              <div key={o.id} className="text-xs text-muted-foreground" data-testid={`text-offer-note-${o.id}`}>
                <span className="font-medium">{o.buyerName}:</span> {o.note}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

type Collaborator = {
  id: string;
  userId: string;
  role: string;
  createdAt: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
};

function CollaboratorsSection({ roomId }: { roomId: string }) {
  const { toast } = useToast();
  const [newCollaboratorEmail, setNewCollaboratorEmail] = useState("");

  const { data: collaborators, isLoading } = useQuery<Collaborator[]>({
    queryKey: ["/api/project-rooms", roomId, "collaborators"],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/${roomId}/collaborators`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!roomId,
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/project-rooms/${roomId}/collaborators`, {
        email: newCollaboratorEmail,
      });
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "collaborators"] });
      setNewCollaboratorEmail("");
      toast({ title: "Collaboratore aggiunto" });
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (collaboratorId: string) => {
      await apiRequest("DELETE", `/api/project-rooms/${roomId}/collaborators/${collaboratorId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", roomId, "collaborators"] });
      toast({ title: "Collaboratore rimosso" });
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle data-testid="text-collaborators-title">Collaboratori</CardTitle>
        <CardDescription>Aggiungi collaboratori che potranno visualizzare il progetto e le analytics. Solo visualizzazione, nessuna modifica.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-end gap-2 flex-wrap">
          <div className="space-y-1 flex-1 min-w-[200px]">
            <Label>Email</Label>
            <Input
              type="email"
              value={newCollaboratorEmail}
              onChange={(e) => setNewCollaboratorEmail(e.target.value)}
              placeholder="Email del collaboratore"
              onKeyDown={(e) => {
                if (e.key === "Enter" && newCollaboratorEmail.trim()) {
                  e.preventDefault();
                  addMutation.mutate();
                }
              }}
              data-testid="input-collaborator-email"
            />
          </div>
          <Button
            onClick={() => addMutation.mutate()}
            disabled={!newCollaboratorEmail.trim() || addMutation.isPending}
            data-testid="button-add-collaborator"
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Aggiungi
          </Button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        )}

        {collaborators && collaborators.length > 0 && (
          <div className="space-y-2">
            {collaborators.map((collab) => (
              <div
                key={collab.id}
                className="flex items-center gap-2 rounded-md border p-3 flex-wrap"
                data-testid={`collaborator-row-${collab.id}`}
              >
                <span className="text-sm font-medium" data-testid={`text-collaborator-name-${collab.id}`}>
                  {[collab.firstName, collab.lastName].filter(Boolean).join(" ") || "—"}
                </span>
                <span className="text-sm text-muted-foreground" data-testid={`text-collaborator-email-${collab.id}`}>
                  {collab.email}
                </span>
                <Badge variant="secondary" className="text-xs" data-testid={`badge-collaborator-role-${collab.id}`}>
                  Viewer
                </Badge>
                <div className="flex-1" />
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => removeMutation.mutate(collab.id)}
                  disabled={removeMutation.isPending}
                  data-testid={`button-remove-collaborator-${collab.id}`}
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {collaborators && collaborators.length === 0 && !isLoading && (
          <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-collaborators">
            Nessun collaboratore aggiunto.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function ProjectRoomEditPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const params = useParams<{ id?: string }>();
  const id = params?.id;
  const isEditing = !!id;
  const searchParams = new URLSearchParams(window.location.search);
  const typeFromUrl = searchParams.get("type");

  const [activeTab, setActiveTab] = useState("overview");

  const [name, setName] = useState("");
  const [oneLiner, setOneLiner] = useState("");
  const [description, setDescription] = useState("");
  const [fundingObjective, setFundingObjective] = useState("");
  const [fundingObjectiveTitle, setFundingObjectiveTitle] = useState("");
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [kpis, setKpis] = useState<KPI[]>([]);

  const [targetRaise, setTargetRaise] = useState("");
  const [instrument, setInstrument] = useState("");
  const [valuationType, setValuationType] = useState("");
  const [valuation, setValuation] = useState("");
  const [capDiscount, setCapDiscount] = useState<CapDiscount>({ cap: "", discount: "" });
  const [minTicket, setMinTicket] = useState("");
  const [maxTicket, setMaxTicket] = useState("");
  const [useOfFunds, setUseOfFunds] = useState<UseOfFundsItem[]>([]);
  const [commitmentDeadline, setCommitmentDeadline] = useState("");

  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [businessModel, setBusinessModel] = useState("");
  const [market, setMarket] = useState("");
  const [traction, setTraction] = useState("");
  const [stage, setStage] = useState("");
  const [sector, setSector] = useState("");
  const [website, setWebsite] = useState("");
  const [registrationDate, setRegistrationDate] = useState("");
  const [primaryContacts, setPrimaryContacts] = useState<{ firstName: string; lastName: string; email: string; phone: string }[]>([]);
  const [currency, setCurrency] = useState("EUR");

  const [folderId, setFolderId] = useState<string | null>(null);
  const [folderAnalyticsOpen, setFolderAnalyticsOpen] = useState(false);

  const [visibility, setVisibility] = useState("standard");
  const [accessPassword, setAccessPassword] = useState("");
  const [allowedEmails, setAllowedEmails] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState("");
  const [showCommitments, setShowCommitments] = useState(true);
  const [allowDisplayPreference, setAllowDisplayPreference] = useState(true);
  const [allowCommitmentSelfManage, setAllowCommitmentSelfManage] = useState(true);
  const [customSlug, setCustomSlug] = useState("");
  const [notificationEmail, setNotificationEmail] = useState("");
  const [colorTheme, setColorTheme] = useState("default");
  const [commitmentVisibility, setCommitmentVisibility] = useState("amount_only");
  const [status, setStatus] = useState("draft");
  const [projectType, setProjectType] = useState(typeFromUrl === "ma" ? "ma" : "funding");
  const [pitchDeckId, setPitchDeckId] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [videoLinks, setVideoLinks] = useState<{url: string; title: string}[]>([]);
  const [newVideoUrl, setNewVideoUrl] = useState("");
  const [newVideoTitle, setNewVideoTitle] = useState("");
  const [galleryImages, setGalleryImages] = useState<{url: string; caption: string}[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [requiresNda, setRequiresNda] = useState(false);
  const [requiresSignature, setRequiresSignature] = useState(false);
  const [ndaText, setNdaText] = useState("");
  const [askingPrice, setAskingPrice] = useState("");
  const [saleType, setSaleType] = useState("");
  const [monthlyRevenue, setMonthlyRevenue] = useState("");
  const [monthlyProfit, setMonthlyProfit] = useState("");
  const [revenueMultiple, setRevenueMultiple] = useState("");
  const [employeeCount, setEmployeeCount] = useState("");
  const [foundedYear, setFoundedYear] = useState("");
  const [reasonForSale, setReasonForSale] = useState("");
  const [assets, setAssets] = useState("");
  const [equityPercentage, setEquityPercentage] = useState("");
  const [anonymousDescription, setAnonymousDescription] = useState("");
  const [acceptsOffers, setAcceptsOffers] = useState(false);

  const { data: room, isLoading: roomLoading } = useQuery<ProjectRoom & { isCollaborator?: boolean }>({
    queryKey: ["/api/project-rooms", id],
    enabled: isEditing,
  });

  const isCollaborator = room?.isCollaborator === true;

  const { data: folders, isLoading: foldersLoading } = useQuery<FolderType[]>({
    queryKey: ["/api/folders"],
  });

  const { data: dbTeamMembersData } = useQuery<any[]>({
    queryKey: ["/api/project-rooms", id, "team-members"],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/${id}/team-members`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: isEditing && !!id,
  });

  const { data: userDocuments } = useQuery<any[]>({
    queryKey: ["/api/documents"],
  });

  const { data: folderDocuments } = useQuery<(Document & { tags?: unknown[] })[]>({
    queryKey: ["/api/documents"],
    enabled: !!folderId,
  });

  const { data: visitAnalytics, isLoading: visitAnalyticsLoading } = useQuery<{
    totalViews: number;
    uniqueViews: number;
    dailyViews: { date: string; views: number }[];
    countries: { country: string; views: number }[];
    accessTypes: { type: string; count: number }[];
    ndaAcceptances: { id: string; name: string; email: string; phone: string; createdAt: string }[];
  }>({
    queryKey: ["/api/project-rooms", id, "visit-analytics"],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/${id}/visit-analytics`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load visit analytics");
      return res.json();
    },
    enabled: activeTab === "analytics" && !!id,
  });

  const linkedDocuments = folderDocuments?.filter((d) => d.folderId === folderId) || [];

  useEffect(() => {
    if (room && isEditing) {
      setName(room.name || "");
      setOneLiner(room.oneLiner || "");
      setDescription(room.description || "");
      setFundingObjective(room.fundingObjective || "");
      setFundingObjectiveTitle(room.fundingObjectiveTitle || "");
      setTeamMembers(parseJsonField<TeamMember[]>(room.teamMembers, []));
      setKpis(parseJsonField<KPI[]>(room.kpis, []));
      setTargetRaise(centsToEur(room.targetRaise));
      setInstrument(room.instrument || "");
      setValuationType(room.valuationType || "");
      setValuation(centsToEur(room.valuation));
      const parsedCap = parseJsonField<CapDiscount>(room.capDiscount, { cap: "", discount: "" });
      setCapDiscount({ cap: parsedCap.cap ? formatEurInput(parsedCap.cap) : "", discount: parsedCap.discount });
      setMinTicket(centsToEur(room.minTicket));
      setMaxTicket(centsToEur(room.maxTicket));
      setUseOfFunds(parseJsonField<UseOfFundsItem[]>(room.useOfFunds, []));
      setFolderId(room.folderId || null);
      setVisibility(room.visibility || "standard");
      setAccessPassword("");
      if (room.allowedEmails) setAllowedEmails(room.allowedEmails);
      setShowCommitments(room.showCommitments ?? true);
      setAllowDisplayPreference(room.allowDisplayPreference ?? true);
      setAllowCommitmentSelfManage(room.allowCommitmentSelfManage ?? true);
      setCustomSlug(room.customSlug || "");
      setNotificationEmail(room.notificationEmail || "");
      setColorTheme(room.colorTheme || "default");
      setCommitmentVisibility(room.commitmentVisibility || "amount_only");
      setStatus(room.status || "draft");
      setProblem(room.problem || "");
      setSolution(room.solution || "");
      setBusinessModel(room.businessModel || "");
      setMarket(room.market || "");
      setTraction(room.traction || "");
      setStage(room.stage || "");
      setSector(room.sector || "");
      setWebsite(room.website || "");
      if (room.registrationDate) {
        try {
          const d = new Date(room.registrationDate);
          if (!isNaN(d.getTime())) {
            setRegistrationDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
          } else {
            setRegistrationDate(room.registrationDate);
          }
        } catch {
          setRegistrationDate(room.registrationDate);
        }
      } else {
        setRegistrationDate("");
      }
      try {
        const parsed = room.primaryContacts ? JSON.parse(room.primaryContacts) : [];
        setPrimaryContacts(Array.isArray(parsed) ? parsed : []);
      } catch {
        setPrimaryContacts([]);
      }
      setCurrency(room.currency || "EUR");
      setProjectType(room.projectType || "funding");
      setPitchDeckId(room.pitchDeckId || "");
      setYoutubeUrl(room.youtubeUrl || "");
      try {
        const parsedVideoLinks = room.videoLinks ? JSON.parse(room.videoLinks) : [];
        setVideoLinks(Array.isArray(parsedVideoLinks) ? parsedVideoLinks : []);
      } catch {
        setVideoLinks([]);
      }
      try {
        const parsedGallery = room.galleryImages ? JSON.parse(room.galleryImages) : [];
        setGalleryImages(Array.isArray(parsedGallery) ? parsedGallery : []);
      } catch {
        setGalleryImages([]);
      }
      setRequiresNda(room.requiresNda ?? false);
      setRequiresSignature(room.requiresSignature ?? false);
      setNdaText(room.ndaText || "");
      setAskingPrice(centsToEur(room.askingPrice));
      setSaleType(room.saleType || "");
      setMonthlyRevenue(centsToEur(room.monthlyRevenue));
      setMonthlyProfit(centsToEur(room.monthlyProfit));
      setRevenueMultiple(room.revenueMultiple || "");
      setEmployeeCount(room.employeeCount || "");
      setFoundedYear(room.foundedYear || "");
      setReasonForSale(room.reasonForSale || "");
      setAssets(room.assets || "");
      setEquityPercentage(room.equityPercentage || "");
      setAnonymousDescription(room.anonymousDescription || "");
      setAcceptsOffers(room.acceptsOffers ?? false);
      if (room.commitmentDeadline) {
        const d = new Date(room.commitmentDeadline);
        const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
        setCommitmentDeadline(local.toISOString().slice(0, 16));
      } else {
        setCommitmentDeadline("");
      }
    }
  }, [room, isEditing]);

  useEffect(() => {
    if (dbTeamMembersData && dbTeamMembersData.length > 0) {
      setTeamMembers(dbTeamMembersData.map((m: any) => ({
        name: m.name || "",
        role: m.role || "",
        linkedIn: m.linkedIn || "",
        experience: m.experience || "",
        email: m.email || "",
        photoUrl: m.photoUrl || "",
      })));
    }
  }, [dbTeamMembersData]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        userId: user?.id,
        name,
        oneLiner: oneLiner || null,
        description: description || null,
        fundingObjective: fundingObjective || null,
        fundingObjectiveTitle: fundingObjectiveTitle || null,
        teamMembers: teamMembers.length > 0 ? JSON.stringify(teamMembers) : null,
        kpis: kpis.length > 0 ? JSON.stringify(kpis) : null,
        targetRaise: eurToCents(targetRaise),
        instrument: instrument || null,
        valuationType: valuationType || null,
        valuation: eurToCents(valuation),
        capDiscount: (capDiscount.cap || capDiscount.discount) ? JSON.stringify({ cap: capDiscount.cap.replace(/\./g, ""), discount: capDiscount.discount }) : null,
        minTicket: eurToCents(minTicket),
        maxTicket: eurToCents(maxTicket),
        useOfFunds: useOfFunds.length > 0 ? JSON.stringify(useOfFunds) : null,
        folderId: folderId || null,
        visibility,
        ...(visibility === "private" && accessPassword ? { accessPassword } : visibility !== "private" ? { accessPassword: null } : {}),
        allowedEmails: visibility === "limited" ? allowedEmails : null,
        showCommitments,
        commitmentVisibility,
        allowDisplayPreference,
        allowCommitmentSelfManage,
        colorTheme,
        customSlug: customSlug.trim() || null,
        requiresNda,
        requiresSignature: false,
        ndaText: ndaText || null,
        status,
        problem: problem || null,
        solution: solution || null,
        businessModel: businessModel || null,
        market: market || null,
        traction: traction || null,
        stage: stage || null,
        sector: sector || null,
        website: website || null,
        registrationDate: registrationDate || null,
        primaryContacts: primaryContacts.length > 0 ? JSON.stringify(primaryContacts) : null,
        currency,
        projectType,
        pitchDeckId: pitchDeckId || null,
        commitmentDeadline: commitmentDeadline ? new Date(commitmentDeadline).toISOString() : null,
        youtubeUrl: youtubeUrl || null,
        videoLinks: videoLinks.length > 0 ? JSON.stringify(videoLinks) : null,
        galleryImages: galleryImages.length > 0 ? JSON.stringify(galleryImages) : null,
        askingPrice: eurToCents(askingPrice),
        saleType: saleType || null,
        monthlyRevenue: eurToCents(monthlyRevenue),
        monthlyProfit: eurToCents(monthlyProfit),
        revenueMultiple: revenueMultiple || null,
        employeeCount: employeeCount || null,
        foundedYear: foundedYear || null,
        reasonForSale: reasonForSale || null,
        assets: assets || null,
        equityPercentage: equityPercentage || null,
        anonymousDescription: anonymousDescription || null,
        acceptsOffers,
        notificationEmail: notificationEmail.trim() || null,
      };

      let roomId = id;
      if (isEditing) {
        await apiRequest("PATCH", `/api/project-rooms/${id}`, payload);
      } else {
        const res = await apiRequest("POST", "/api/project-rooms", payload);
        const newRoom = await res.json();
        roomId = newRoom.id;
      }

      if (roomId) {
        await apiRequest("PUT", `/api/project-rooms/${roomId}/team-members`, {
          members: teamMembers.filter(m => m.name.trim()),
        });
      }

      return roomId;
    },
    onSuccess: (roomId) => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms"] });
      if (isEditing) {
        queryClient.invalidateQueries({ queryKey: ["/api/project-rooms", id] });
        toast({ title: "Project Room aggiornata", description: "Le modifiche sono state salvate." });
      } else {
        toast({ title: "Project Room creata", description: "La tua Project Room è pronta." });
        if (roomId) navigate(`/project-rooms/${roomId}/edit`);
        else navigate("/dashboard");
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Could not save the project room.",
        variant: "destructive",
      });
    },
  });

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const deleteRoomMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/project-rooms/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms"] });
      toast({ title: "Project Room eliminata", description: "La Project Room è stata eliminata definitivamente." });
      navigate("/dashboard");
    },
    onError: (error: Error) => {
      toast({
        title: "Errore",
        description: error.message || "Impossibile eliminare la Project Room.",
        variant: "destructive",
      });
    },
  });

  if (authLoading || (isEditing && roomLoading)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Please log in to access this page.</p>
      </div>
    );
  }

  const addTeamMember = () => setTeamMembers([...teamMembers, { name: "", role: "", linkedIn: "", experience: "", email: "", photoUrl: "" }]);
  const removeTeamMember = (index: number) => setTeamMembers(teamMembers.filter((_, i) => i !== index));
  const updateTeamMember = (index: number, field: keyof TeamMember, value: string) => {
    const updated = [...teamMembers];
    updated[index] = { ...updated[index], [field]: value };
    setTeamMembers(updated);
  };

  const addKpi = () => setKpis([...kpis, { label: "", value: "" }]);
  const removeKpi = (index: number) => setKpis(kpis.filter((_, i) => i !== index));
  const updateKpi = (index: number, field: keyof KPI, value: string) => {
    const updated = [...kpis];
    updated[index] = { ...updated[index], [field]: value };
    setKpis(updated);
  };

  const addUseOfFunds = () => setUseOfFunds([...useOfFunds, { category: "", percentage: "", description: "" }]);
  const removeUseOfFunds = (index: number) => setUseOfFunds(useOfFunds.filter((_, i) => i !== index));
  const updateUseOfFunds = (index: number, field: keyof UseOfFundsItem, value: string) => {
    const updated = [...useOfFunds];
    updated[index] = { ...updated[index], [field]: value };
    setUseOfFunds(updated);
  };

  const linkedFolder = folderId ? folders?.find((f) => f.id === folderId) : null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/50">
        <div className="container mx-auto px-3 sm:px-6 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <Link href="/dashboard" className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors shrink-0">
                <ArrowLeft className="h-4 w-4" />
                <span className="text-sm hidden sm:inline">Back to Dashboard</span>
              </Link>
              <Separator orientation="vertical" className="h-4 hidden sm:block" />
              <h1 className="text-base sm:text-lg font-semibold truncate">
                {isEditing 
                  ? (projectType === "ma" ? "Edit M&A Room" : "Edit Project Room")
                  : (projectType === "ma" ? "Create an M&A Room" : "Create Project Room")
                }
              </h1>
            </div>
            <div className="flex items-center gap-2">
              {isEditing && room?.shareId && (
                <Button
                  variant="outline"
                  onClick={() => window.open(`/p/${room.customSlug || room.shareId}`, "_blank")}
                  data-testid="button-preview-landing"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
              )}
              {!isCollaborator && (
              <Button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending || !name.trim()}
                data-testid="button-save-project-room"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {isEditing ? "Save Changes" : (projectType === "ma" ? "Create M&A Room" : "Create Project Room")}
              </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {isEditing && room?.shareId && (
        <div className="border-b bg-muted/30">
          <div className="container mx-auto px-3 sm:px-6 py-3 max-w-3xl">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden sm:flex items-center gap-2 text-sm font-medium text-muted-foreground shrink-0">
                <LinkIcon className="h-4 w-4" />
                <span>Link:</span>
              </div>
              <LinkIcon className="h-4 w-4 text-muted-foreground sm:hidden shrink-0" />
              <div className="flex-1 flex items-center gap-2 min-w-0">
                <Input
                  readOnly
                  value={`${window.location.origin}/p/${room.customSlug || room.shareId}`}
                  className="font-mono text-xs sm:text-sm h-8"
                  data-testid="input-share-link-top"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/p/${room.customSlug || room.shareId}`);
                    toast({ title: "Link copiato!" });
                  }}
                  data-testid="button-copy-share-link-top"
                >
                  <Copy className="h-4 w-4 mr-1" />
                  Copia
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="container mx-auto px-3 sm:px-6 py-6 sm:py-8 max-w-3xl">
        {isCollaborator && (
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3 text-sm text-blue-700 dark:text-blue-300 flex items-center gap-2 mb-4" data-testid="banner-collaborator-readonly">
            <Eye className="h-4 w-4" /> Stai visualizzando questo progetto come collaboratore. Solo visualizzazione.
          </div>
        )}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full overflow-x-auto scrollbar-hide flex md:grid md:grid-cols-none" style={{ gridTemplateColumns: `repeat(${isCollaborator ? ((projectType === "funding" || projectType === "ma") ? (isEditing ? 4 : 3) : (isEditing ? 3 : 2)) : ((projectType === "funding" || projectType === "ma") ? (isEditing ? 6 : 5) : (isEditing ? 4 : 3))}, minmax(0, 1fr))` }} data-testid="tabs-project-room">
            <TabsTrigger value="overview" className="flex-shrink-0 px-3 text-xs md:text-sm" data-testid="tab-overview">
              <FileText className="h-4 w-4 mr-1 md:mr-2" />
              <span className="hidden sm:inline">Overview</span>
              <span className="sm:hidden">Info</span>
            </TabsTrigger>
            {projectType === "funding" && (
              <TabsTrigger value="funding" className="flex-shrink-0 px-3 text-xs md:text-sm" data-testid="tab-funding">
                <DollarSign className="h-4 w-4 mr-1 md:mr-2" />
                Funding
              </TabsTrigger>
            )}
            {projectType === "ma" && (
              <TabsTrigger value="ma_details" className="flex-shrink-0 px-3 text-xs md:text-sm" data-testid="tab-ma-details">
                <Handshake className="h-4 w-4 mr-1 md:mr-2" />
                Vendita
              </TabsTrigger>
            )}
            <TabsTrigger value="documents" className="flex-shrink-0 px-3 text-xs md:text-sm" data-testid="tab-documents">
              <FolderOpen className="h-4 w-4 mr-1 md:mr-2" />
              <span className="hidden sm:inline">Documents</span>
              <span className="sm:hidden">Docs</span>
            </TabsTrigger>
            {isEditing && (
              <TabsTrigger value="analytics" className="flex-shrink-0 px-3 text-xs md:text-sm" data-testid="tab-analytics">
                <BarChart3 className="h-4 w-4 mr-1 md:mr-2" />
                Analytics
              </TabsTrigger>
            )}
            {(projectType === "funding" || projectType === "ma") && !isCollaborator && (
              <TabsTrigger value="brokers" className="flex-shrink-0 px-3 text-xs md:text-sm" data-testid="tab-brokers">
                <Handshake className="h-4 w-4 mr-1 md:mr-2" />
                <span className="hidden sm:inline">Procacciatori</span>
                <span className="sm:hidden">Broker</span>
              </TabsTrigger>
            )}
            {!isCollaborator && (
              <TabsTrigger value="settings" className="flex-shrink-0 px-3 text-xs md:text-sm" data-testid="tab-settings">
                <Settings className="h-4 w-4 mr-1 md:mr-2" />
                Settings
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="overview" className="mt-6">
            <div className={`space-y-6 ${isCollaborator ? "pointer-events-none opacity-60" : ""}`}>
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>Set up the core details of your project room.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Project Name *</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Acme Corp Series A"
                      data-testid="input-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="projectType">Tipo di Progetto</Label>
                    <Select value={projectType} onValueChange={setProjectType}>
                      <SelectTrigger data-testid="select-project-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="funding">
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4" />
                            Funding - Raccolta fondi e investimenti
                          </div>
                        </SelectItem>
                        <SelectItem value="standard">
                          <div className="flex items-center gap-2">
                            <Briefcase className="h-4 w-4" />
                            Standard - Presentazione aziendale e vendite
                          </div>
                        </SelectItem>
                        <SelectItem value="ma">
                          <div className="flex items-center gap-2">
                            <Handshake className="h-4 w-4" />
                            M&A - Vendi la tua startup o azienda
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      {projectType === "funding" 
                        ? "Include sezione funding, impegni degli investitori e tracciamento della raccolta."
                        : projectType === "ma"
                        ? "Per vendere la tua startup: prezzo di vendita, revenue, profitti e asset inclusi."
                        : "Per presentazioni aziendali, vendite e condivisione documenti senza sezione investimenti."}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="oneLiner">One-Liner</Label>
                    <Input
                      id="oneLiner"
                      value={oneLiner}
                      onChange={(e) => setOneLiner(e.target.value)}
                      placeholder="A short tagline for your project"
                      data-testid="input-one-liner"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Obiettivo</CardTitle>
                  <CardDescription>Descrivi le motivazioni e le ragioni della richiesta di finanziamento.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fundingObjectiveTitle">Titolo dell'obiettivo</Label>
                    <Input
                      id="fundingObjectiveTitle"
                      value={fundingObjectiveTitle}
                      onChange={(e) => setFundingObjectiveTitle(e.target.value)}
                      placeholder="es. Perché investire in questo progetto"
                      data-testid="input-funding-objective-title"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fundingObjective">Motivazioni del finanziamento</Label>
                    <Textarea
                      id="fundingObjective"
                      value={fundingObjective}
                      onChange={(e) => setFundingObjective(e.target.value)}
                      placeholder="Spiega perché stai cercando finanziamenti, come verranno utilizzati e cosa motiva questa richiesta..."
                      rows={5}
                      data-testid="input-funding-objective"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Project Description</CardTitle>
                  <CardDescription>Describe what your project does and why it matters.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe your project, vision, and what makes it unique..."
                      rows={4}
                      data-testid="input-description"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="problem">Problem</Label>
                      <Textarea
                        id="problem"
                        value={problem}
                        onChange={(e) => setProblem(e.target.value)}
                        placeholder="What problem are you solving?"
                        rows={3}
                        data-testid="input-problem"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="solution">Solution</Label>
                      <Textarea
                        id="solution"
                        value={solution}
                        onChange={(e) => setSolution(e.target.value)}
                        placeholder="How does your product solve this problem?"
                        rows={3}
                        data-testid="input-solution"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="businessModel">Business Model</Label>
                      <Textarea
                        id="businessModel"
                        value={businessModel}
                        onChange={(e) => setBusinessModel(e.target.value)}
                        placeholder="How do you make money?"
                        rows={3}
                        data-testid="input-business-model"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="market">Market</Label>
                      <Textarea
                        id="market"
                        value={market}
                        onChange={(e) => setMarket(e.target.value)}
                        placeholder="Describe your target market and size"
                        rows={3}
                        data-testid="input-market"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="traction">Traction</Label>
                    <Textarea
                      id="traction"
                      value={traction}
                      onChange={(e) => setTraction(e.target.value)}
                      placeholder="Key milestones, users, revenue, partnerships..."
                      rows={3}
                      data-testid="input-traction"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Fact Sheet</CardTitle>
                  <CardDescription>Key facts about your company.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="stage">Stage</Label>
                      <Select value={stage} onValueChange={setStage}>
                        <SelectTrigger data-testid="select-stage">
                          <SelectValue placeholder="Select stage" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Pre-Seed">Pre-Seed</SelectItem>
                          <SelectItem value="Seed">Seed</SelectItem>
                          <SelectItem value="Series A">Series A</SelectItem>
                          <SelectItem value="Series B">Series B</SelectItem>
                          <SelectItem value="Growth">Growth</SelectItem>
                          <SelectItem value="Late Stage">Late Stage</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sector">Sector</Label>
                      <Select value={sector} onValueChange={setSector}>
                        <SelectTrigger data-testid="select-sector">
                          <SelectValue placeholder="Select sector" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Software">Software</SelectItem>
                          <SelectItem value="FinTech">FinTech</SelectItem>
                          <SelectItem value="HealthTech">HealthTech</SelectItem>
                          <SelectItem value="EdTech">EdTech</SelectItem>
                          <SelectItem value="CleanTech">CleanTech</SelectItem>
                          <SelectItem value="BioTech">BioTech</SelectItem>
                          <SelectItem value="E-commerce">E-commerce</SelectItem>
                          <SelectItem value="SaaS">SaaS</SelectItem>
                          <SelectItem value="Marketplace">Marketplace</SelectItem>
                          <SelectItem value="DeepTech">DeepTech</SelectItem>
                          <SelectItem value="PropTech">PropTech</SelectItem>
                          <SelectItem value="FoodTech">FoodTech</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="website">Website</Label>
                      <Input
                        id="website"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                        placeholder="https://example.com"
                        data-testid="input-website"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="registrationDate">Registration Date</Label>
                      <Input
                        id="registrationDate"
                        type="date"
                        value={registrationDate}
                        onChange={(e) => setRegistrationDate(e.target.value)}
                        data-testid="input-registration-date"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="currency">Currency</Label>
                    <Select value={currency} onValueChange={setCurrency}>
                      <SelectTrigger data-testid="select-currency" className="w-full sm:w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EUR">EUR</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="GBP">GBP</SelectItem>
                        <SelectItem value="CHF">CHF</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <CardTitle>Primary Contact</CardTitle>
                      <CardDescription>Add up to 3 contact references for inquiries.</CardDescription>
                    </div>
                    {primaryContacts.length < 3 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPrimaryContacts([...primaryContacts, { firstName: "", lastName: "", email: "", phone: "" }])}
                        data-testid="button-add-contact"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Add Contact
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {primaryContacts.length === 0 && (
                    <p className="text-sm text-muted-foreground">No contacts added yet. Click "Add Contact" to add a reference.</p>
                  )}
                  {primaryContacts.map((contact, idx) => (
                    <div key={idx} className="rounded-md border p-4 space-y-3" data-testid={`card-edit-contact-${idx}`}>
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Contact {idx + 1}</p>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => setPrimaryContacts(primaryContacts.filter((_, i) => i !== idx))}
                          data-testid={`button-remove-contact-${idx}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label>First Name</Label>
                          <Input
                            value={contact.firstName}
                            onChange={(e) => {
                              const updated = [...primaryContacts];
                              updated[idx] = { ...updated[idx], firstName: e.target.value };
                              setPrimaryContacts(updated);
                            }}
                            placeholder="First name"
                            data-testid={`input-contact-firstname-${idx}`}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Last Name</Label>
                          <Input
                            value={contact.lastName}
                            onChange={(e) => {
                              const updated = [...primaryContacts];
                              updated[idx] = { ...updated[idx], lastName: e.target.value };
                              setPrimaryContacts(updated);
                            }}
                            placeholder="Last name"
                            data-testid={`input-contact-lastname-${idx}`}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label>Email</Label>
                          <div className="relative">
                            <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="email"
                              className="pl-8"
                              value={contact.email}
                              onChange={(e) => {
                                const updated = [...primaryContacts];
                                updated[idx] = { ...updated[idx], email: e.target.value };
                                setPrimaryContacts(updated);
                              }}
                              placeholder="email@example.com"
                              data-testid={`input-contact-email-${idx}`}
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label>Phone</Label>
                          <div className="relative">
                            <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                              type="tel"
                              className="pl-8"
                              value={contact.phone}
                              onChange={(e) => {
                                const updated = [...primaryContacts];
                                updated[idx] = { ...updated[idx], phone: e.target.value };
                                setPrimaryContacts(updated);
                              }}
                              placeholder="+39 123 456 7890"
                              data-testid={`input-contact-phone-${idx}`}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <CardTitle>Team Members</CardTitle>
                      <CardDescription>Add your team members and their roles.</CardDescription>
                    </div>
                    <Button size="sm" variant="outline" onClick={addTeamMember} data-testid="button-add-team-member">
                      <Plus className="h-4 w-4 mr-1" />
                      Add Member
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {teamMembers.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No team members added yet.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {teamMembers.map((member, index) => (
                        <div key={index} className="border rounded-md p-4 space-y-3" data-testid={`team-member-block-${index}`}>
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-sm font-medium text-muted-foreground">Member {index + 1}</span>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => removeTeamMember(index)}
                              data-testid={`button-remove-team-${index}`}
                            >
                              <Trash2 className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">Name *</Label>
                              <Input
                                value={member.name}
                                onChange={(e) => updateTeamMember(index, "name", e.target.value)}
                                placeholder="Full name"
                                data-testid={`input-team-name-${index}`}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Role *</Label>
                              <Input
                                value={member.role}
                                onChange={(e) => updateTeamMember(index, "role", e.target.value)}
                                placeholder="e.g. CEO, CTO"
                                data-testid={`input-team-role-${index}`}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Email</Label>
                              <Input
                                value={member.email}
                                onChange={(e) => updateTeamMember(index, "email", e.target.value)}
                                placeholder="email@example.com"
                                data-testid={`input-team-email-${index}`}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">LinkedIn URL</Label>
                              <Input
                                value={member.linkedIn}
                                onChange={(e) => updateTeamMember(index, "linkedIn", e.target.value)}
                                placeholder="https://linkedin.com/in/..."
                                data-testid={`input-team-linkedin-${index}`}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Photo URL</Label>
                              <Input
                                value={member.photoUrl}
                                onChange={(e) => updateTeamMember(index, "photoUrl", e.target.value)}
                                placeholder="https://..."
                                data-testid={`input-team-photo-${index}`}
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Experience</Label>
                            <Textarea
                              value={member.experience}
                              onChange={(e) => updateTeamMember(index, "experience", e.target.value)}
                              placeholder="Short bio or relevant experience..."
                              rows={2}
                              data-testid={`input-team-experience-${index}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <CardTitle>Key Performance Indicators</CardTitle>
                      <CardDescription>Highlight your most important metrics.</CardDescription>
                    </div>
                    <Button size="sm" variant="outline" onClick={addKpi} data-testid="button-add-kpi">
                      <Plus className="h-4 w-4 mr-1" />
                      Add KPI
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {kpis.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No KPIs added yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {kpis.map((kpi, index) => (
                        <div key={index} className="flex items-center gap-3">
                          <div className="flex-1 grid grid-cols-2 gap-3">
                            <Input
                              value={kpi.label}
                              onChange={(e) => updateKpi(index, "label", e.target.value)}
                              placeholder="Label (e.g. MRR)"
                              data-testid={`input-kpi-label-${index}`}
                            />
                            <Input
                              value={kpi.value}
                              onChange={(e) => updateKpi(index, "value", e.target.value)}
                              placeholder="Value (e.g. 50k EUR)"
                              data-testid={`input-kpi-value-${index}`}
                            />
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => removeKpi(index)}
                            data-testid={`button-remove-kpi-${index}`}
                          >
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Media e Presentazione</CardTitle>
                  <CardDescription>Seleziona il pitch deck e aggiungi un video di presentazione.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="pitchDeckId">Pitch Deck</Label>
                    <Select value={pitchDeckId || "none"} onValueChange={(val) => setPitchDeckId(val === "none" ? "" : val)}>
                      <SelectTrigger data-testid="select-pitch-deck">
                        <SelectValue placeholder="Seleziona un documento" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Nessun deck</SelectItem>
                        {userDocuments?.map((doc: any) => (
                          <SelectItem key={doc.id} value={doc.id}>
                            {doc.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Il documento selezionato verrà mostrato come pitch deck principale nella Project Room.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="youtubeUrl" className="flex items-center gap-2">
                      <Youtube className="h-4 w-4" />
                      Video YouTube
                    </Label>
                    <Input
                      id="youtubeUrl"
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      data-testid="input-youtube-url"
                    />
                    <p className="text-xs text-muted-foreground">
                      Inserisci l'URL di un video YouTube per mostrarlo nella Project Room.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {projectType === "funding" && (
            <TabsContent value="funding" className="mt-6">
            <div className={`space-y-6 ${isCollaborator ? "pointer-events-none opacity-60" : ""}`}>
              <Card>
                <CardHeader>
                  <CardTitle>Raise Details</CardTitle>
                  <CardDescription>Define the terms of your fundraise.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="targetRaise">Target Raise (EUR)</Label>
                      <Input
                        id="targetRaise"
                        type="text"
                        inputMode="decimal"
                        value={targetRaise}
                        onChange={handleEurChange(setTargetRaise)}
                        placeholder="es. 500.000"
                        data-testid="input-target-raise"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="instrument">Instrument</Label>
                      <Select value={instrument} onValueChange={setInstrument}>
                        <SelectTrigger data-testid="select-instrument">
                          <SelectValue placeholder="Select instrument" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="SAFE">SAFE</SelectItem>
                          <SelectItem value="AUCAP">AUCAP</SelectItem>
                          <SelectItem value="Equity">Equity</SelectItem>
                          <SelectItem value="Convertible Note">Convertible Note</SelectItem>
                          <SelectItem value="Finanziamento Soci">Finanziamento Soci</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="valuationType">Valuation Type</Label>
                      <Select value={valuationType} onValueChange={setValuationType}>
                        <SelectTrigger data-testid="select-valuation-type">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pre-money">Pre-Money</SelectItem>
                          <SelectItem value="post-money">Post-Money</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="valuation">Valuation (EUR)</Label>
                      <Input
                        id="valuation"
                        type="text"
                        inputMode="decimal"
                        value={valuation}
                        onChange={handleEurChange(setValuation)}
                        placeholder="es. 5.000.000"
                        data-testid="input-valuation"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cap">Valuation Cap (EUR)</Label>
                      <Input
                        id="cap"
                        type="text"
                        inputMode="decimal"
                        value={capDiscount.cap}
                        onChange={(e) => setCapDiscount({ ...capDiscount, cap: formatEurInput(e.target.value) })}
                        placeholder="es. 8.000.000"
                        data-testid="input-cap"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="discount">Discount (%)</Label>
                      <Input
                        id="discount"
                        type="number"
                        value={capDiscount.discount}
                        onChange={(e) => setCapDiscount({ ...capDiscount, discount: e.target.value })}
                        placeholder="e.g. 20"
                        data-testid="input-discount"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="minTicket">Min Ticket (EUR)</Label>
                      <Input
                        id="minTicket"
                        type="text"
                        inputMode="decimal"
                        value={minTicket}
                        onChange={handleEurChange(setMinTicket)}
                        placeholder="es. 10.000"
                        data-testid="input-min-ticket"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="maxTicket">Max Ticket (EUR)</Label>
                      <Input
                        id="maxTicket"
                        type="text"
                        inputMode="decimal"
                        value={maxTicket}
                        onChange={handleEurChange(setMaxTicket)}
                        placeholder="es. 100.000"
                        data-testid="input-max-ticket"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <Label htmlFor="commitmentDeadline">Commitment Deadline</Label>
                    <p className="text-sm text-muted-foreground">Set a deadline for investors to submit soft commitments.</p>
                    <Input
                      id="commitmentDeadline"
                      type="datetime-local"
                      value={commitmentDeadline}
                      onChange={(e) => setCommitmentDeadline(e.target.value)}
                      data-testid="input-commitment-deadline"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <CardTitle>Use of Funds</CardTitle>
                      <CardDescription>How will you allocate the raised capital?</CardDescription>
                    </div>
                    <Button size="sm" variant="outline" onClick={addUseOfFunds} data-testid="button-add-use-of-funds">
                      <Plus className="h-4 w-4 mr-1" />
                      Add Category
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {useOfFunds.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No fund allocation defined yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {useOfFunds.map((item, index) => (
                        <div key={index} className="flex items-start gap-3">
                          <div className="flex-1 grid grid-cols-3 gap-3">
                            <Input
                              value={item.category}
                              onChange={(e) => updateUseOfFunds(index, "category", e.target.value)}
                              placeholder="Category"
                              data-testid={`input-fund-category-${index}`}
                            />
                            <Input
                              type="number"
                              value={item.percentage}
                              onChange={(e) => updateUseOfFunds(index, "percentage", e.target.value)}
                              placeholder="% (e.g. 40)"
                              data-testid={`input-fund-percentage-${index}`}
                            />
                            <Input
                              value={item.description}
                              onChange={(e) => updateUseOfFunds(index, "description", e.target.value)}
                              placeholder="Description"
                              data-testid={`input-fund-description-${index}`}
                            />
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => removeUseOfFunds(index)}
                            data-testid={`button-remove-fund-${index}`}
                          >
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>
                      ))}
                      {useOfFunds.length > 0 && (
                        <div className="flex justify-end">
                          <Badge variant="secondary">
                            Total: {useOfFunds.reduce((sum, item) => sum + (parseFloat(item.percentage) || 0), 0)}%
                          </Badge>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              <CommitmentsOverview roomId={id || ""} currency={currency} />
            </div>
          </TabsContent>
          )}

          <TabsContent value="ma_details" className="mt-6">
            <div className={`space-y-6 ${isCollaborator ? "pointer-events-none opacity-60" : ""}`}>
              <Card>
                <CardHeader>
                  <CardTitle>Dettagli Vendita</CardTitle>
                  <CardDescription>Configura i dettagli della vendita della tua startup o azienda.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="askingPrice">Prezzo Richiesto (EUR)</Label>
                      <Input
                        id="askingPrice"
                        type="text"
                        inputMode="decimal"
                        value={askingPrice}
                        onChange={handleEurChange(setAskingPrice)}
                        placeholder="es. 500.000"
                        data-testid="input-asking-price"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="saleType">Tipo di Vendita</Label>
                      <Select value={saleType} onValueChange={setSaleType}>
                        <SelectTrigger data-testid="select-sale-type">
                          <SelectValue placeholder="Seleziona tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="equity_sale">Vendita Equity (100% quote)</SelectItem>
                          <SelectItem value="asset_sale">Vendita Asset</SelectItem>
                          <SelectItem value="technology_license">Licenza Tecnologia</SelectItem>
                          <SelectItem value="acquihire">Acqui-hire (Team + Tech)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="equityPercentage">Quota in Vendita (%)</Label>
                      <Input
                        id="equityPercentage"
                        value={equityPercentage}
                        onChange={(e) => setEquityPercentage(e.target.value)}
                        placeholder="es. 100% o 70%"
                        data-testid="input-equity-percentage"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="monthlyRevenue">Revenue Mensile (EUR)</Label>
                      <Input
                        id="monthlyRevenue"
                        type="text"
                        inputMode="decimal"
                        value={monthlyRevenue}
                        onChange={handleEurChange(setMonthlyRevenue)}
                        placeholder="es. 50.000"
                        data-testid="input-monthly-revenue"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="monthlyProfit">Profitto Mensile (EUR)</Label>
                      <Input
                        id="monthlyProfit"
                        type="text"
                        inputMode="decimal"
                        value={monthlyProfit}
                        onChange={handleEurChange(setMonthlyProfit)}
                        placeholder="es. 15.000"
                        data-testid="input-monthly-profit"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="revenueMultiple">Multiplo Revenue</Label>
                      <Input
                        id="revenueMultiple"
                        value={revenueMultiple}
                        onChange={(e) => setRevenueMultiple(e.target.value)}
                        placeholder="es. 5.2x"
                        data-testid="input-revenue-multiple"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="employeeCount">Dipendenti</Label>
                      <Input
                        id="employeeCount"
                        value={employeeCount}
                        onChange={(e) => setEmployeeCount(e.target.value)}
                        placeholder="es. 25"
                        data-testid="input-employee-count"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="foundedYear">Anno Fondazione</Label>
                      <Input
                        id="foundedYear"
                        value={foundedYear}
                        onChange={(e) => setFoundedYear(e.target.value)}
                        placeholder="es. 2020"
                        data-testid="input-founded-year"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="anonymousDescription">Descrizione Anonima per il Marketplace</Label>
                    <Textarea
                      id="anonymousDescription"
                      value={anonymousDescription}
                      onChange={(e) => setAnonymousDescription(e.target.value)}
                      placeholder="Descrivi l'opportunità in modo anonimo, senza rivelare il nome dell'azienda. Es: 'Startup in ambito Fintech con 2 brevetti per sviluppo di autenticazione vocale, 50.000 utenti attivi e team di 15 persone.'"
                      rows={4}
                      data-testid="input-anonymous-description"
                    />
                    <p className="text-xs text-muted-foreground">
                      Questa descrizione sarà visibile nella pagina pubblica Opportunità M&A. Non includere il nome dell'azienda.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reasonForSale">Motivo della Vendita</Label>
                    <Textarea
                      id="reasonForSale"
                      value={reasonForSale}
                      onChange={(e) => setReasonForSale(e.target.value)}
                      placeholder="Perche stai vendendo? (es. i fondatori si dedicano ad altro, opportunita strategica, ecc.)"
                      rows={3}
                      data-testid="input-reason-for-sale"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="assets">Asset Inclusi nella Vendita</Label>
                    <Textarea
                      id="assets"
                      value={assets}
                      onChange={(e) => setAssets(e.target.value)}
                      placeholder="Descrivi gli asset inclusi: codice sorgente, brevetti, contratti clienti, database, hardware, ecc."
                      rows={3}
                      data-testid="input-assets"
                    />
                  </div>
                  <Separator className="my-4" />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="accepts-offers">Accetta Proposte</Label>
                      <p className="text-xs text-muted-foreground">
                        Permetti ai visitatori di inviare proposte di acquisto dalla pagina pubblica del progetto.
                      </p>
                    </div>
                    <Switch
                      id="accepts-offers"
                      checked={acceptsOffers}
                      onCheckedChange={setAcceptsOffers}
                      data-testid="switch-accepts-offers"
                    />
                  </div>
                </CardContent>
              </Card>

              {isEditing && id && projectType === "ma" && (
                <MaOffersOverview roomId={id} currency={currency} />
              )}
            </div>
          </TabsContent>

          <TabsContent value="documents" className="mt-6">
            <div className={isCollaborator ? "pointer-events-none opacity-60" : ""}><Card>
              <CardHeader>
                <CardTitle>Linked Document Folder</CardTitle>
                <CardDescription>
                  Link a folder to your project room. The folder's NDA and signature settings will control document access for investors.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Select Folder</Label>
                  {foldersLoading ? (
                    <div className="flex items-center gap-2 text-muted-foreground text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading folders...
                    </div>
                  ) : (
                    <Select
                      value={folderId || "none"}
                      onValueChange={(v) => setFolderId(v === "none" ? null : v)}
                    >
                      <SelectTrigger data-testid="select-folder">
                        <SelectValue placeholder="No folder linked" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No folder linked</SelectItem>
                        {folders?.map((folder) => (
                          <SelectItem key={folder.id} value={folder.id}>
                            {folder.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {linkedFolder && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <FolderOpen className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium text-sm">{linkedFolder.name}</span>
                        <Badge variant="secondary" className="text-xs">
                          {linkedFolder.visibility}
                        </Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs ml-auto"
                          onClick={() => setFolderAnalyticsOpen(true)}
                          data-testid="button-folder-analytics"
                        >
                          <BarChart3 className="w-3 h-3 mr-1" />
                          Analytics
                        </Button>
                      </div>

                      <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                        {linkedFolder.requiresNda && (
                          <span className="flex items-center gap-1">
                            <FileText className="h-3 w-3" />
                            NDA Required
                          </span>
                        )}
                        {linkedFolder.requiresSignature && (
                          <span className="flex items-center gap-1">
                            <UserCheck className="h-3 w-3" />
                            Signature Required
                          </span>
                        )}
                        {!linkedFolder.requiresNda && !linkedFolder.requiresSignature && (
                          <span>No access restrictions on this folder.</span>
                        )}
                      </div>

                      {linkedDocuments.length > 0 ? (
                        <div className="space-y-2">
                          <Label className="text-sm text-muted-foreground">Documents in this folder:</Label>
                          <div className="space-y-1">
                            {linkedDocuments.map((doc) => (
                              <div
                                key={doc.id}
                                className="flex items-center gap-2 p-2 rounded-md bg-muted/50 text-sm"
                                data-testid={`document-item-${doc.id}`}
                              >
                                <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                <span className="truncate flex-1">{doc.title || doc.originalFilename}</span>
                                <Badge variant="outline" className="text-xs flex-shrink-0">
                                  {doc.visibility}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No documents in this folder yet. Upload documents from the Dashboard.
                        </p>
                      )}
                    </div>
                  </>
                )}

                {!linkedFolder && !foldersLoading && (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground mb-3">
                      You can create a new folder from the Dashboard to organize your project documents.
                    </p>
                    <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")} data-testid="button-go-to-dashboard">
                      <FolderOpen className="h-4 w-4 mr-1" />
                      Go to Dashboard
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Youtube className="h-5 w-5 text-red-600" />
                  Video YouTube
                </CardTitle>
                <CardDescription>
                  Aggiungi link a video YouTube da mostrare nella sezione Documenti (pitch video, demo, ecc.)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">URL YouTube *</Label>
                    <Input
                      value={newVideoUrl}
                      onChange={(e) => setNewVideoUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      data-testid="input-new-video-url"
                    />
                  </div>
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">Titolo (opzionale)</Label>
                    <Input
                      value={newVideoTitle}
                      onChange={(e) => setNewVideoTitle(e.target.value)}
                      placeholder="es. Pitch Video, Demo Prodotto"
                      data-testid="input-new-video-title"
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const url = newVideoUrl.trim();
                        if (!url) return;
                        if (!url.includes("youtube.com") && !url.includes("youtu.be")) {
                          toast({ title: "URL non valido", description: "Inserisci un link YouTube valido", variant: "destructive" });
                          return;
                        }
                        setVideoLinks([...videoLinks, { url, title: newVideoTitle.trim() }]);
                        setNewVideoUrl("");
                        setNewVideoTitle("");
                      }}
                      data-testid="button-add-video-link"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Aggiungi
                    </Button>
                  </div>
                </div>

                {videoLinks.length > 0 && (
                  <div className="space-y-2">
                    {videoLinks.map((link, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 rounded-md border bg-muted/30"
                        data-testid={`video-link-item-${index}`}
                      >
                        <Youtube className="h-5 w-5 text-red-600 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate" data-testid={`text-video-title-${index}`}>
                            {link.title || "Video senza titolo"}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">{link.url}</p>
                        </div>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                          onClick={() => setVideoLinks(videoLinks.filter((_, i) => i !== index))}
                          data-testid={`button-remove-video-${index}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {videoLinks.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-2">
                    Nessun video aggiunto. Usa il form sopra per aggiungere link YouTube.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImagePlus className="h-5 w-5 text-blue-600" />
                  Immagini Gallery
                </CardTitle>
                <CardDescription>
                  Carica fino a 4 immagini da mostrare nella sezione Documenti (screenshot, foto prodotto, ecc.)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {galleryImages.length < 4 && (
                  <div>
                    <Label
                      htmlFor="gallery-upload"
                      className="flex items-center justify-center gap-2 border-2 border-dashed rounded-lg p-6 cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
                    >
                      {uploadingImage ? (
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                      ) : (
                        <ImagePlus className="h-5 w-5 text-muted-foreground" />
                      )}
                      <span className="text-sm text-muted-foreground">
                        {uploadingImage ? "Caricamento..." : `Carica immagine (${galleryImages.length}/4)`}
                      </span>
                    </Label>
                    <input
                      id="gallery-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      disabled={uploadingImage || galleryImages.length >= 4}
                      data-testid="input-gallery-upload"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          toast({ title: "Immagine troppo grande", description: "Massimo 5MB per immagine", variant: "destructive" });
                          e.target.value = "";
                          return;
                        }
                        setUploadingImage(true);
                        try {
                          const res = await apiRequest("POST", "/api/uploads/request-url", {
                            name: file.name,
                            size: file.size,
                            contentType: file.type,
                          });
                          const { uploadURL, objectPath } = await res.json();
                          await fetch(uploadURL, {
                            method: "PUT",
                            body: file,
                            headers: { "Content-Type": file.type },
                          });
                          setGalleryImages(prev => [...prev, { url: objectPath, caption: "" }]);
                          toast({ title: "Immagine caricata" });
                        } catch (err) {
                          toast({ title: "Errore nel caricamento", variant: "destructive" });
                        } finally {
                          setUploadingImage(false);
                          e.target.value = "";
                        }
                      }}
                    />
                  </div>
                )}

                {galleryImages.length > 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    {galleryImages.map((img, index) => (
                      <div key={index} className="relative group rounded-lg border overflow-hidden" data-testid={`gallery-image-${index}`}>
                        <img
                          src={img.url}
                          alt={img.caption || `Immagine ${index + 1}`}
                          className="w-full h-32 object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <Button
                            type="button"
                            size="icon"
                            variant="secondary"
                            className="h-8 w-8"
                            disabled={index === 0}
                            onClick={() => {
                              const newImages = [...galleryImages];
                              [newImages[index - 1], newImages[index]] = [newImages[index], newImages[index - 1]];
                              setGalleryImages(newImages);
                            }}
                            data-testid={`button-move-image-up-${index}`}
                          >
                            <ArrowLeft className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="destructive"
                            className="h-8 w-8"
                            onClick={() => setGalleryImages(galleryImages.filter((_, i) => i !== index))}
                            data-testid={`button-remove-image-${index}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="secondary"
                            className="h-8 w-8"
                            disabled={index === galleryImages.length - 1}
                            onClick={() => {
                              const newImages = [...galleryImages];
                              [newImages[index], newImages[index + 1]] = [newImages[index + 1], newImages[index]];
                              setGalleryImages(newImages);
                            }}
                            data-testid={`button-move-image-down-${index}`}
                          >
                            <ArrowLeft className="h-4 w-4 rotate-180" />
                          </Button>
                        </div>
                        <Input
                          className="rounded-none border-0 border-t text-xs h-8"
                          placeholder="Didascalia (opzionale)"
                          value={img.caption}
                          onChange={(e) => {
                            const newImages = [...galleryImages];
                            newImages[index] = { ...newImages[index], caption: e.target.value };
                            setGalleryImages(newImages);
                          }}
                          data-testid={`input-image-caption-${index}`}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {galleryImages.length === 0 && !uploadingImage && (
                  <p className="text-sm text-muted-foreground text-center py-2">
                    Nessuna immagine caricata. Usa il pulsante sopra per aggiungerne.
                  </p>
                )}
              </CardContent>
            </Card></div>
          </TabsContent>

          <TabsContent value="analytics" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Analytics Visite</CardTitle>
                <CardDescription>Statistiche di accesso alla tua project room.</CardDescription>
              </CardHeader>
              <CardContent>
                {visitAnalyticsLoading ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      {[1, 2].map((i) => (
                        <div key={i} className="h-24 bg-muted/30 rounded-lg animate-pulse" />
                      ))}
                    </div>
                    <div className="h-48 bg-muted/30 rounded-lg animate-pulse" />
                  </div>
                ) : visitAnalytics ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col items-center justify-center p-4 border rounded-lg bg-background">
                        <Eye className="w-5 h-5 text-teal-500 mb-2" />
                        <span className="text-2xl font-bold" data-testid="text-visit-views">{visitAnalytics.totalViews.toLocaleString()}</span>
                        <span className="text-xs text-muted-foreground uppercase tracking-wide">Views</span>
                      </div>
                      <div className="flex flex-col items-center justify-center p-4 border rounded-lg bg-background">
                        <Users className="w-5 h-5 text-teal-500 mb-2" />
                        <span className="text-2xl font-bold" data-testid="text-visit-unique">{visitAnalytics.uniqueViews.toLocaleString()}</span>
                        <span className="text-xs text-muted-foreground uppercase tracking-wide">Unique Users</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-medium mb-3">Daily</h3>
                      {visitAnalytics.dailyViews.length > 0 ? (
                        <div className="h-48 w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={visitAnalytics.dailyViews} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                              <defs>
                                <linearGradient id="colorProjectViews" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3} />
                                  <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                              <XAxis dataKey="date" tickFormatter={(d) => { try { return format(parseISO(d), "MMM d"); } catch { return d; } }} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} className="text-muted-foreground" />
                              <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} className="text-muted-foreground" allowDecimals={false} />
                              <Tooltip contentStyle={{ backgroundColor: "hsl(var(--background))", border: "1px solid hsl(var(--border))", borderRadius: "6px" }} labelFormatter={(d) => { try { return format(parseISO(d), "MMM d"); } catch { return d; } }} />
                              <Area type="monotone" dataKey="views" stroke="#14b8a6" strokeWidth={2} fill="url(#colorProjectViews)" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      ) : (
                        <div className="h-48 flex items-center justify-center border rounded-lg bg-muted/20">
                          <p className="text-sm text-muted-foreground">Nessun dato disponibile</p>
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-medium mb-3">Geography</h3>
                      {visitAnalytics.countries.length > 0 ? (
                        <div className="border rounded-lg overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Country</TableHead>
                                <TableHead className="text-right">Unique Users</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {visitAnalytics.countries.map((item) => (
                                <TableRow key={item.country} data-testid={`row-project-country-${item.country}`}>
                                  <TableCell>{item.country}</TableCell>
                                  <TableCell className="text-right">{item.views}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      ) : (
                        <div className="h-24 flex items-center justify-center border rounded-lg bg-muted/20">
                          <p className="text-sm text-muted-foreground">Nessun dato geografico disponibile</p>
                        </div>
                      )}
                    </div>

                    {visitAnalytics.ndaAcceptances && visitAnalytics.ndaAcceptances.length > 0 && (
                      <div>
                        <h3 className="text-sm font-medium mb-3">Accettazioni NDA</h3>
                        <div className="border rounded-lg overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Data</TableHead>
                                <TableHead>Nome</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Cellulare</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {visitAnalytics.ndaAcceptances.map((item) => (
                                <TableRow key={item.id} data-testid={`row-project-nda-${item.id}`}>
                                  <TableCell className="text-xs">
                                    {item.createdAt ? format(parseISO(item.createdAt), "dd/MM/yyyy HH:mm") : "-"}
                                  </TableCell>
                                  <TableCell>{item.name}</TableCell>
                                  <TableCell>{item.email}</TableCell>
                                  <TableCell>{item.phone}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center">
                    <p className="text-sm text-muted-foreground">Impossibile caricare le analytics</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {(projectType === "funding" || projectType === "ma") && !isCollaborator && (
            <TabsContent value="brokers" className="mt-6">
              <BrokersSection roomId={id || ""} shareId={room?.customSlug || room?.shareId || ""} />
            </TabsContent>
          )}

          {!isCollaborator && (
          <TabsContent value="settings" className="mt-6">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Indirizzo Personalizzato</CardTitle>
                  <CardDescription>Scegli un nome breve per il link del tuo progetto, così sarà più facile da condividere.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="customSlug">Slug personalizzato</Label>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground whitespace-nowrap">{window.location.origin}/p/</span>
                      <Input
                        id="customSlug"
                        value={customSlug}
                        onChange={(e) => setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                        placeholder="nome-progetto"
                        className="font-mono text-sm"
                        data-testid="input-custom-slug"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Minimo 3 caratteri. Usa solo lettere minuscole, numeri e trattini. {customSlug && customSlug.length >= 3 && (
                        <span className="text-green-600 dark:text-green-400 font-medium">
                          Il tuo link sarà: {window.location.origin}/p/{customSlug.replace(/-+/g, "-").replace(/^-|-$/g, "")}
                        </span>
                      )}
                    </p>
                  </div>
                </CardContent>
              </Card>
              {(projectType === "funding" || projectType === "ma") && (
                <Card>
                  <CardHeader>
                    <CardTitle>Notifiche Commitment</CardTitle>
                    <CardDescription>Imposta l'indirizzo email a cui ricevere le notifiche quando un investitore effettua un commitment.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="notificationEmail">Email notifiche</Label>
                      <div className="relative">
                        <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="notificationEmail"
                          type="email"
                          value={notificationEmail}
                          onChange={(e) => setNotificationEmail(e.target.value)}
                          placeholder={user?.email || "email@esempio.com"}
                          className="pl-9"
                          data-testid="input-notification-email"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Se lasciato vuoto, le notifiche verranno inviate all'email del tuo account ({user?.email}).
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardHeader>
                  <CardTitle>Visibility & Access</CardTitle>
                  <CardDescription>Control who can view your project room.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Visibility</Label>
                    <Select value={visibility} onValueChange={setVisibility}>
                      <SelectTrigger data-testid="select-visibility">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="standard">
                          <div className="flex items-center gap-2">
                            <UserCheck className="h-4 w-4" />
                            Standard - Richiede registrazione (Sicurezza Base)
                          </div>
                        </SelectItem>
                        <SelectItem value="public">
                          <div className="flex items-center gap-2">
                            <Globe className="h-4 w-4" />
                            Public - Chiunque con il link (Meno Sicuro)
                          </div>
                        </SelectItem>
                        <SelectItem value="private">
                          <div className="flex items-center gap-2">
                            <Lock className="h-4 w-4" />
                            Private - Protetto da password (Sicurezza Media)
                          </div>
                        </SelectItem>
                        <SelectItem value="limited">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4" />
                            Limited - Solo email autorizzate (Massima Sicurezza)
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {visibility === "private" && (
                    <div className="space-y-2">
                      <Label htmlFor="accessPassword">Access Password</Label>
                      <Input
                        id="accessPassword"
                        type="password"
                        value={accessPassword}
                        onChange={(e) => setAccessPassword(e.target.value)}
                        placeholder="Enter a password for access"
                        data-testid="input-access-password"
                      />
                    </div>
                  )}

                  {visibility === "limited" && (
                    <div className="space-y-4">
                      <Label>Email Autorizzate</Label>
                      {allowedEmails.length > 0 && (
                        <div className="space-y-2">
                          {allowedEmails.map((email, index) => (
                            <div key={index} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                              <span className="text-sm" data-testid={`text-allowed-email-${index}`}>{email}</span>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setAllowedEmails(allowedEmails.filter((_, i) => i !== index))}
                                data-testid={`button-remove-email-${index}`}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Input
                          type="email"
                          value={newEmail}
                          onChange={(e) => setNewEmail(e.target.value)}
                          placeholder="email@example.com"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && newEmail.trim()) {
                              e.preventDefault();
                              if (!allowedEmails.includes(newEmail.trim().toLowerCase())) {
                                setAllowedEmails([...allowedEmails, newEmail.trim().toLowerCase()]);
                              }
                              setNewEmail("");
                            }
                          }}
                          data-testid="input-new-email"
                        />
                        <Button
                          variant="outline"
                          onClick={() => {
                            if (newEmail.trim() && !allowedEmails.includes(newEmail.trim().toLowerCase())) {
                              setAllowedEmails([...allowedEmails, newEmail.trim().toLowerCase()]);
                              setNewEmail("");
                            }
                          }}
                          data-testid="button-add-email"
                        >
                          Aggiungi
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>NDA & Sicurezza</CardTitle>
                  <CardDescription>Richiedi accettazione NDA o firma elettronica ai visitatori.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <Label className="text-base font-medium">Richiedi accettazione NDA</Label>
                      <p className="text-sm text-muted-foreground">Il visitatore compila un form con nome, email e cellulare e accetta i termini</p>
                    </div>
                    <Switch
                      checked={requiresNda}
                      onCheckedChange={(v) => {
                        setRequiresNda(v);
                        if (!v) setRequiresSignature(false);
                      }}
                      data-testid="switch-requires-nda"
                    />
                  </div>

                  {requiresNda && (
                    <div className="flex items-center justify-between rounded-lg border p-4 opacity-60">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Label className="text-base font-medium">Richiedi firma elettronica</Label>
                          <span className="text-[10px] font-semibold uppercase tracking-wider bg-muted text-muted-foreground px-2 py-0.5 rounded-full">Coming soon</span>
                        </div>
                        <p className="text-sm text-muted-foreground">Il visitatore deve firmare elettronicamente l'NDA</p>
                      </div>
                      <Switch
                        checked={false}
                        disabled
                        data-testid="switch-requires-signature"
                      />
                    </div>
                  )}

                  {requiresNda && (
                    <div className="space-y-2">
                      <Label>Testo NDA (opzionale)</Label>
                      <Textarea
                        value={ndaText}
                        onChange={(e) => setNdaText(e.target.value)}
                        placeholder="Inserisci il testo personalizzato dell'NDA..."
                        rows={4}
                        data-testid="textarea-nda-text"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Tema Colore</CardTitle>
                  <CardDescription>Scegli il tema cromatico della pagina pubblica del progetto.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-5 gap-3">
                    {[
                      { id: "default", label: "Default", bg: "bg-white dark:bg-zinc-900", accent: "bg-zinc-900 dark:bg-white", border: "border-zinc-300 dark:border-zinc-600" },
                      { id: "midnight", label: "Midnight", bg: "bg-zinc-950", accent: "bg-white", border: "border-zinc-700" },
                      { id: "ocean", label: "Oceano", bg: "bg-blue-50", accent: "bg-blue-600", border: "border-blue-200" },
                      { id: "forest", label: "Foresta", bg: "bg-emerald-50", accent: "bg-emerald-600", border: "border-emerald-200" },
                      { id: "sunset", label: "Tramonto", bg: "bg-orange-50", accent: "bg-orange-500", border: "border-orange-200" },
                      { id: "lavender", label: "Lavanda", bg: "bg-purple-50", accent: "bg-purple-600", border: "border-purple-200" },
                      { id: "rose", label: "Rosa", bg: "bg-rose-50", accent: "bg-rose-500", border: "border-rose-200" },
                      { id: "slate", label: "Ardesia", bg: "bg-slate-100", accent: "bg-slate-700", border: "border-slate-300" },
                      { id: "gold", label: "Oro", bg: "bg-amber-50", accent: "bg-amber-600", border: "border-amber-200" },
                      { id: "teal", label: "Petrolio", bg: "bg-teal-50", accent: "bg-teal-600", border: "border-teal-200" },
                    ].map((theme) => (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setColorTheme(theme.id)}
                        className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border-2 transition-all ${
                          colorTheme === theme.id
                            ? "border-primary ring-2 ring-primary/20"
                            : "border-transparent hover:border-muted-foreground/20"
                        }`}
                        data-testid={`button-theme-${theme.id}`}
                      >
                        <div className={`w-full aspect-[4/3] rounded-md ${theme.bg} ${theme.border} border relative overflow-hidden`}>
                          <div className={`absolute bottom-0 left-0 right-0 h-1.5 ${theme.accent}`} />
                          <div className={`absolute top-2 left-2 w-3 h-3 rounded-full ${theme.accent}`} />
                        </div>
                        <span className="text-xs font-medium">{theme.label}</span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {projectType === "funding" && (
                <Card>
                <CardHeader>
                  <CardTitle>Commitments Display</CardTitle>
                  <CardDescription>Configure how investor commitments are shown.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Show Commitments</Label>
                      <p className="text-sm text-muted-foreground">Display commitment progress to visitors</p>
                    </div>
                    <Switch
                      checked={showCommitments}
                      onCheckedChange={setShowCommitments}
                      data-testid="switch-show-commitments"
                    />
                  </div>

                  {showCommitments && (
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Consenti preferenza di visibilità</Label>
                        <p className="text-sm text-muted-foreground">Gli investitori possono scegliere se apparire con nome, anonimi o solo per il fondatore</p>
                      </div>
                      <Switch
                        checked={allowDisplayPreference}
                        onCheckedChange={setAllowDisplayPreference}
                        data-testid="switch-allow-display-preference"
                      />
                    </div>
                  )}

                  {showCommitments && (
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Consenti modifica/cancellazione</Label>
                        <p className="text-sm text-muted-foreground">Gli investitori possono modificare o cancellare il proprio commitment</p>
                      </div>
                      <Switch
                        checked={allowCommitmentSelfManage}
                        onCheckedChange={setAllowCommitmentSelfManage}
                        data-testid="switch-allow-commitment-self-manage"
                      />
                    </div>
                  )}

                  {showCommitments && (
                    <div className="space-y-2">
                      <Label>Commitment Visibility</Label>
                      <Select value={commitmentVisibility} onValueChange={setCommitmentVisibility}>
                        <SelectTrigger data-testid="select-commitment-visibility">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="full">
                            <div className="flex items-center gap-2">
                              <Eye className="h-4 w-4" />
                              Full (names and amounts)
                            </div>
                          </SelectItem>
                          <SelectItem value="amount_only">
                            <div className="flex items-center gap-2">
                              <BarChart3 className="h-4 w-4" />
                              Amount Only (anonymous)
                            </div>
                          </SelectItem>
                          <SelectItem value="hidden">
                            <div className="flex items-center gap-2">
                              <EyeOff className="h-4 w-4" />
                              Hidden (only for founder)
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </CardContent>
              </Card>
              )}

              <Card>
                <CardHeader>
                  <CardTitle>Project Status</CardTitle>
                  <CardDescription>{projectType === "funding" ? "Set the current status of your fundraise." : "Set the current status of your project."}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={status} onValueChange={setStatus}>
                      <SelectTrigger data-testid="select-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                        <SelectItem value="funded">Funded</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              <CollaboratorsSection roomId={id || ""} />

              {isEditing && !isCollaborator && (
              <Card className="border-red-500/30">
                <CardHeader>
                  <CardTitle className="text-red-500 flex items-center gap-2">
                    <Trash2 className="h-4 w-4" />
                    Zona pericolosa
                  </CardTitle>
                  <CardDescription>Attenzione: questa azione è irreversibile.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Eliminando questa {projectType === "ma" ? "M&A Room" : "Project Room"} verranno rimossi tutti i dati associati, inclusi commitment, analytics e collaboratori.
                  </p>
                  <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                    <Button
                      variant="destructive"
                      onClick={() => setDeleteDialogOpen(true)}
                      data-testid="button-delete-room"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Elimina {projectType === "ma" ? "M&A Room" : "Project Room"}
                    </Button>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Sei sicuro di voler eliminare questa {projectType === "ma" ? "M&A Room" : "Project Room"}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Questa azione è irreversibile. Verranno eliminati definitivamente tutti i dati, commitment, analytics e collaboratori associati a <strong>{name}</strong>.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel data-testid="button-delete-cancel">Annulla</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteRoomMutation.mutate()}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          disabled={deleteRoomMutation.isPending}
                          data-testid="button-delete-confirm"
                        >
                          {deleteRoomMutation.isPending ? "Eliminazione..." : "Elimina definitivamente"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </CardContent>
              </Card>
              )}
            </div>
          </TabsContent>
          )}
        </Tabs>

        <div className="mt-8 flex items-center justify-between gap-4 flex-wrap">
          <Button variant="outline" onClick={() => navigate("/dashboard")} data-testid="button-cancel">
            Cancel
          </Button>
          {!isCollaborator && (
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || !name.trim()}
            data-testid="button-save-bottom"
          >
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {isEditing ? "Save Changes" : (projectType === "ma" ? "Create M&A Room" : "Create Project Room")}
          </Button>
          )}
        </div>
      </main>

      <FolderAnalyticsModal
        open={folderAnalyticsOpen}
        onOpenChange={setFolderAnalyticsOpen}
        folderId={folderId}
        folderName={linkedFolder?.name || ""}
      />
    </div>
  );
}
