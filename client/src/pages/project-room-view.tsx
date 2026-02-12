import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useRoute, Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileText,
  Lock,
  ExternalLink,
  TrendingUp,
  Users,
  Target,
  DollarSign,
  ArrowLeft,
  FolderOpen,
  Briefcase,
  BarChart3,
  HandCoins,
  File,
  FileSpreadsheet,
  FileImage,
  Presentation,
} from "lucide-react";

function formatEur(cents: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileIcon(mimeType: string) {
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel")) return FileSpreadsheet;
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) return Presentation;
  if (mimeType.includes("image")) return FileImage;
  if (mimeType.includes("pdf")) return FileText;
  return File;
}

function getStatusBadge(status: string) {
  switch (status) {
    case "active":
      return <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" data-testid="badge-status">{status}</Badge>;
    case "closed":
      return <Badge variant="secondary" className="bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20" data-testid="badge-status">{status}</Badge>;
    case "funded":
      return <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20" data-testid="badge-status">{status}</Badge>;
    default:
      return <Badge variant="secondary" data-testid="badge-status">{status}</Badge>;
  }
}

function getCommitmentStatusBadge(status: string) {
  switch (status) {
    case "confirmed":
      return <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">{status}</Badge>;
    case "soft_committed":
      return <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20">soft committed</Badge>;
    case "interested":
      return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">{status}</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

function safeJsonParse<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

interface PublicProjectRoom {
  id: string;
  name: string;
  oneLiner: string | null;
  description: string | null;
  teamMembers: string | null;
  kpis: string | null;
  targetRaise: number | null;
  instrument: string | null;
  valuationType: string | null;
  valuation: number | null;
  capDiscount: string | null;
  minTicket: number | null;
  maxTicket: number | null;
  useOfFunds: string | null;
  shareId: string;
  showCommitments: boolean;
  commitmentVisibility: string;
  status: string;
  ownerName: string;
  folder: { id: string; name: string; requiresNda: boolean; requiresSignature: boolean; shareId: string } | null;
  documents: { id: string; title: string; originalFilename: string; shareId?: string; requiresNda: boolean; requiresSignature: boolean; fileSize: number; mimeType: string; gated?: boolean }[];
  commitments: { id: string; investorName: string; amount?: number; status: string; createdAt: string }[];
  totalCommitted?: number;
  totalCommitments?: number;
}

export default function ProjectRoomViewPage() {
  usePageMeta("Project Room | FoolShare", "View project room details and investment opportunity.");
  const [match, params] = useRoute("/p/:shareId");
  const shareId = params?.shareId;
  const { toast } = useToast();
  const [commitDialogOpen, setCommitDialogOpen] = useState(false);
  const [investorName, setInvestorName] = useState("");
  const [investorEmail, setInvestorEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [displayPreference, setDisplayPreference] = useState("anonymous");

  const { data: room, isLoading, error } = useQuery<PublicProjectRoom>({
    queryKey: ["/api/project-rooms/share", shareId],
    queryFn: async () => {
      const res = await fetch(`/api/project-rooms/share/${shareId}`);
      if (!res.ok) throw new Error("Project room not found");
      return res.json();
    },
    enabled: !!shareId,
  });

  const commitMutation = useMutation({
    mutationFn: async () => {
      const amountCents = Math.round(parseFloat(amount) * 100);
      await apiRequest("POST", `/api/project-rooms/${shareId}/commit`, {
        investorName,
        investorEmail,
        amount: amountCents,
        note: note || undefined,
        displayPreference,
      });
    },
    onSuccess: () => {
      toast({ title: "Commitment submitted", description: "Thank you for your interest!" });
      setCommitDialogOpen(false);
      setInvestorName("");
      setInvestorEmail("");
      setAmount("");
      setNote("");
      setDisplayPreference("anonymous");
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms/share", shareId] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to submit commitment", variant: "destructive" });
    },
  });

  const handleSubmitCommitment = () => {
    if (!investorName.trim() || !investorEmail.trim() || !amount.trim()) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(investorEmail)) {
      toast({ title: "Invalid email", description: "Please enter a valid email address.", variant: "destructive" });
      return;
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast({ title: "Invalid amount", description: "Please enter a valid amount.", variant: "destructive" });
      return;
    }
    commitMutation.mutate();
  };

  if (!match) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-6 py-12">
          <Skeleton className="h-10 w-64 mb-3" />
          <Skeleton className="h-5 w-96 mb-2" />
          <Skeleton className="h-6 w-20 mb-8" />
          <Skeleton className="h-64 w-full mb-6" />
          <Skeleton className="h-48 w-full mb-6" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center px-4">
          <div className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto mb-4">
            <Briefcase className="w-5 h-5 text-muted-foreground" />
          </div>
          <h1 className="text-lg font-medium mb-2" data-testid="text-not-found-title">Project Room not found</h1>
          <p className="text-sm text-muted-foreground mb-6" data-testid="text-not-found-description">
            The project room may have been removed or the link is invalid.
          </p>
          <Link href="/">
            <Button size="sm" data-testid="button-back-home">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const teamMembers = safeJsonParse<{ name: string; role: string; linkedIn?: string }[]>(room.teamMembers, []);
  const kpis = safeJsonParse<{ label: string; value: string }[]>(room.kpis, []);
  const useOfFunds = safeJsonParse<{ category: string; percentage: number; description?: string }[]>(room.useOfFunds, []);
  const capDiscount = safeJsonParse<{ cap?: number; discount?: number }>(room.capDiscount, {});

  const totalCommitted = room.totalCommitted ?? 0;
  const targetRaise = room.targetRaise ?? 0;
  const progressPct = targetRaise > 0 ? Math.min(100, Math.round((totalCommitted / targetRaise) * 100)) : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <header className="mb-10" data-testid="section-header">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
            <div className="space-y-1">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight" data-testid="text-project-name">
                {room.name}
              </h1>
              {room.oneLiner && (
                <p className="text-lg text-muted-foreground" data-testid="text-one-liner">
                  {room.oneLiner}
                </p>
              )}
            </div>
            {getStatusBadge(room.status)}
          </div>
          <p className="text-sm text-muted-foreground" data-testid="text-owner-name">
            <Briefcase className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />
            {room.ownerName}
          </p>
        </header>

        <div className="space-y-6">
          {(room.description || teamMembers.length > 0 || kpis.length > 0) && (
            <Card data-testid="section-overview">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="w-5 h-5" />
                  Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {room.description && (
                  <div data-testid="text-description" className="prose prose-sm dark:prose-invert max-w-none">
                    {room.description.split("\n").map((p, i) => (
                      <p key={i} className="text-sm text-muted-foreground leading-relaxed">
                        {p}
                      </p>
                    ))}
                  </div>
                )}

                {teamMembers.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        Team
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {teamMembers.map((member, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-3 rounded-md border p-3"
                            data-testid={`card-team-member-${i}`}
                          >
                            <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center shrink-0">
                              <span className="text-xs font-medium">
                                {member.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium truncate">{member.name}</p>
                              <p className="text-xs text-muted-foreground truncate">{member.role}</p>
                            </div>
                            {member.linkedIn && (
                              <a
                                href={member.linkedIn}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 text-muted-foreground"
                                data-testid={`link-linkedin-${i}`}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {kpis.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4" />
                        Key Metrics
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                        {kpis.map((kpi, i) => (
                          <div
                            key={i}
                            className="rounded-md border p-3 text-center"
                            data-testid={`card-kpi-${i}`}
                          >
                            <p className="text-lg font-semibold" data-testid={`text-kpi-value-${i}`}>{kpi.value}</p>
                            <p className="text-xs text-muted-foreground" data-testid={`text-kpi-label-${i}`}>{kpi.label}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {(room.targetRaise || room.instrument || room.valuation) && (
            <Card data-testid="section-funding">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="w-5 h-5" />
                  Funding
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {targetRaise > 0 && (
                  <div data-testid="funding-progress">
                    <div className="flex items-end justify-between gap-2 mb-2 flex-wrap">
                      <p className="text-sm text-muted-foreground" data-testid="text-committed-of-target">
                        <span className="text-foreground font-semibold">{formatEur(totalCommitted)}</span>
                        {" "}committed of{" "}
                        <span className="font-medium">{formatEur(targetRaise)}</span>
                        {" "}target
                      </p>
                      <span className="text-sm font-semibold" data-testid="text-progress-pct">{progressPct}%</span>
                    </div>
                    <Progress value={progressPct} className="h-2" data-testid="progress-funding" />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {room.instrument && (
                    <div className="rounded-md border p-3" data-testid="card-instrument">
                      <p className="text-xs text-muted-foreground mb-1">Instrument</p>
                      <p className="text-sm font-semibold">{room.instrument}</p>
                    </div>
                  )}
                  {room.valuation && (
                    <div className="rounded-md border p-3" data-testid="card-valuation">
                      <p className="text-xs text-muted-foreground mb-1">
                        {room.valuationType === "post-money" ? "Post-Money Valuation" : "Pre-Money Valuation"}
                      </p>
                      <p className="text-sm font-semibold">{formatEur(room.valuation)}</p>
                    </div>
                  )}
                  {(room.minTicket || room.maxTicket) && (
                    <div className="rounded-md border p-3" data-testid="card-ticket-range">
                      <p className="text-xs text-muted-foreground mb-1">Ticket Range</p>
                      <p className="text-sm font-semibold">
                        {room.minTicket ? formatEur(room.minTicket) : "N/A"}
                        {" - "}
                        {room.maxTicket ? formatEur(room.maxTicket) : "N/A"}
                      </p>
                    </div>
                  )}
                  {capDiscount.cap && (
                    <div className="rounded-md border p-3" data-testid="card-cap">
                      <p className="text-xs text-muted-foreground mb-1">Valuation Cap</p>
                      <p className="text-sm font-semibold">{formatEur(capDiscount.cap)}</p>
                    </div>
                  )}
                  {capDiscount.discount && (
                    <div className="rounded-md border p-3" data-testid="card-discount">
                      <p className="text-xs text-muted-foreground mb-1">Discount</p>
                      <p className="text-sm font-semibold">{capDiscount.discount}%</p>
                    </div>
                  )}
                </div>

                {useOfFunds.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                        <Target className="w-4 h-4" />
                        Use of Funds
                      </h3>
                      <div className="space-y-3">
                        {useOfFunds.map((item, i) => (
                          <div key={i} data-testid={`use-of-funds-${i}`}>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-sm font-medium">{item.category}</span>
                              <span className="text-sm text-muted-foreground font-medium">{item.percentage}%</span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-2">
                              <div
                                className="bg-foreground/70 h-2 rounded-full transition-all"
                                style={{ width: `${Math.min(100, item.percentage)}%` }}
                              />
                            </div>
                            {item.description && (
                              <p className="text-xs text-muted-foreground mt-1">{item.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}

          <Card data-testid="section-documents">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FolderOpen className="w-5 h-5" />
                Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              {room.documents.length > 0 ? (
                <div className="space-y-2">
                  {room.folder?.requiresNda && (
                    <div className="flex items-center gap-2 mb-3 text-sm text-muted-foreground">
                      <Lock className="w-4 h-4" />
                      <span>NDA Required</span>
                      <Badge variant="secondary" className="text-xs">NDA</Badge>
                    </div>
                  )}
                  {room.documents.map((doc) => {
                    const IconComponent = getFileIcon(doc.mimeType);
                    const isGated = doc.gated || !doc.shareId;
                    const docHref = isGated && room.folder?.shareId
                      ? `/d/${room.folder.shareId}`
                      : doc.shareId ? `/d/${doc.shareId}` : "#";
                    return (
                      <Link
                        key={doc.id}
                        href={docHref}
                        data-testid={`link-document-${doc.id}`}
                      >
                        <div className="flex items-center gap-3 rounded-md border p-3 hover-elevate cursor-pointer">
                          <div className="w-9 h-9 rounded-md bg-muted flex items-center justify-center shrink-0">
                            <IconComponent className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate" data-testid={`text-doc-title-${doc.id}`}>{doc.title}</p>
                            <p className="text-xs text-muted-foreground">{formatFileSize(doc.fileSize)}</p>
                          </div>
                          {isGated && (
                            <Badge variant="secondary" className="text-xs shrink-0">
                              <Lock className="w-3 h-3 mr-1" />
                              NDA
                            </Badge>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8" data-testid="text-no-documents">
                  <FolderOpen className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No documents available yet.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {room.showCommitments && (
            <Card data-testid="section-commitments">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <HandCoins className="w-5 h-5" />
                  Commitments
                  {room.totalCommitments != null && room.totalCommitments > 0 && (
                    <Badge variant="secondary" className="text-xs ml-1">{room.totalCommitments}</Badge>
                  )}
                </CardTitle>
                {room.status === "active" && (
                  <Dialog open={commitDialogOpen} onOpenChange={setCommitDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" data-testid="button-interested">
                        <DollarSign className="w-4 h-4 mr-1" />
                        I'm Interested
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Express Interest</DialogTitle>
                        <DialogDescription>
                          Submit your commitment interest for {room.name}.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="investorName">Full Name *</Label>
                          <Input
                            id="investorName"
                            value={investorName}
                            onChange={(e) => setInvestorName(e.target.value)}
                            placeholder="Your full name"
                            data-testid="input-investor-name"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="investorEmail">Email *</Label>
                          <Input
                            id="investorEmail"
                            type="email"
                            value={investorEmail}
                            onChange={(e) => setInvestorEmail(e.target.value)}
                            placeholder="you@example.com"
                            data-testid="input-investor-email"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="amount">Amount (EUR) *</Label>
                          <Input
                            id="amount"
                            type="number"
                            min="1"
                            step="1"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="e.g. 25000"
                            data-testid="input-amount"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="note">Note (optional)</Label>
                          <Textarea
                            id="note"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Any additional information..."
                            className="resize-none"
                            data-testid="input-note"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="displayPref">Display Preference</Label>
                          <Select value={displayPreference} onValueChange={setDisplayPreference}>
                            <SelectTrigger data-testid="select-display-preference">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="full_name">Show my full name</SelectItem>
                              <SelectItem value="anonymous">Show as anonymous</SelectItem>
                              <SelectItem value="founder_only">Visible to founder only</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => setCommitDialogOpen(false)}
                          data-testid="button-cancel-commit"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleSubmitCommitment}
                          disabled={commitMutation.isPending}
                          data-testid="button-submit-commit"
                        >
                          {commitMutation.isPending ? "Submitting..." : "Submit Interest"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </CardHeader>
              <CardContent>
                {room.commitments.length > 0 ? (
                  <div className="space-y-2">
                    {room.commitments.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-3 rounded-md border p-3 flex-wrap"
                        data-testid={`card-commitment-${c.id}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                            <DollarSign className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate" data-testid={`text-investor-name-${c.id}`}>{c.investorName}</p>
                            {c.amount != null && (
                              <p className="text-xs text-muted-foreground" data-testid={`text-commitment-amount-${c.id}`}>
                                {formatEur(c.amount)}
                              </p>
                            )}
                          </div>
                        </div>
                        {getCommitmentStatusBadge(c.status)}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-commitments">
                    No commitments yet. Be the first to express interest!
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="mt-10 text-center">
          <Link href="/">
            <Button variant="ghost" size="sm" data-testid="link-back-home">
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back to FoolShare
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
