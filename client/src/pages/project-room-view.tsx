import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useRoute, Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).href;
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Globe,
  Calendar,
  Mail,
  Building2,
  Clock,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Phone,
  Share2,
  Copy,
  Check,
  Handshake,
  Youtube,
  Pencil,
  Ban,
  Bookmark,
  BookmarkCheck,
  UserPlus,
  LogIn,
  ImageIcon,
} from "lucide-react";
import { SiLinkedin, SiX, SiWhatsapp } from "react-icons/si";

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

function parseEurToNumber(eur: string): number {
  const cleaned = eur.replace(/\./g, "").replace(",", ".");
  return parseFloat(cleaned) || 0;
}

function formatCurrency(cents: number, currency: string): string {
  const currencyMap: Record<string, string> = { EUR: "de-DE", USD: "en-US", GBP: "en-GB", CHF: "de-CH" };
  return new Intl.NumberFormat(currencyMap[currency] || "de-DE", {
    style: "currency",
    currency: currency || "EUR",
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
    case "cancelled":
      return <Badge variant="secondary" className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20">cancellato</Badge>;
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

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    let videoId = "";
    if (parsed.hostname.includes("youtube.com")) {
      videoId = parsed.searchParams.get("v") || "";
    } else if (parsed.hostname.includes("youtu.be")) {
      videoId = parsed.pathname.slice(1);
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  } catch {
    return null;
  }
}

function getInitials(name: string): string {
  return name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
}

function PitchDeckViewer({ pdfUrl }: { pdfUrl: string }) {
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [rendering, setRendering] = useState(false);
  const pdfDocRef = useRef<any>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    const loadPdf = async () => {
      try {
        const resp = await fetch(pdfUrl);
        if (!resp.ok) throw new Error("Failed to fetch PDF");
        const data = await resp.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(data) }).promise;
        if (!cancelled) {
          pdfDocRef.current = pdf;
          setNumPages(pdf.numPages);
          setCurrentPage(1);
          setLoading(false);
        }
      } catch (e) {
        console.error("PitchDeckViewer PDF load error:", e);
        if (!cancelled) {
          setLoadError(true);
          setLoading(false);
        }
      }
    };
    loadPdf();
    return () => { cancelled = true; };
  }, [pdfUrl]);

  useEffect(() => {
    if (!pdfDocRef.current || !canvasRef.current || !containerRef.current || currentPage < 1 || currentPage > numPages) return;
    let cancelled = false;
    setRendering(true);
    const renderPage = async () => {
      try {
        const page = await pdfDocRef.current.getPage(currentPage);
        const containerWidth = containerRef.current!.clientWidth;
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = containerWidth / baseViewport.width;
        const dpr = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale: scale * dpr });

        const canvas = canvasRef.current!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${containerWidth}px`;
        canvas.style.height = `${(containerWidth * baseViewport.height) / baseViewport.width}px`;

        const ctx = canvas.getContext("2d")!;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport } as any).promise;
        if (!cancelled) setRendering(false);
      } catch (e) {
        console.error("PitchDeckViewer render error:", e);
        if (!cancelled) setRendering(false);
      }
    };
    renderPage();
    return () => { cancelled = true; };
  }, [currentPage, numPages]);

  if (loading) {
    return (
      <div className="w-full" style={{ aspectRatio: "16/9" }}>
        <Skeleton className="w-full h-full rounded-md" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="w-full py-8 text-center text-muted-foreground">
        <Presentation className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Impossibile caricare il pitch deck.</p>
      </div>
    );
  }

  if (numPages === 0) return null;

  return (
    <div className="relative w-full" data-testid="pitch-deck-slide-viewer">
      <div ref={containerRef} className="w-full bg-white dark:bg-neutral-900 rounded-md overflow-hidden">
        <canvas ref={canvasRef} className="w-full block" data-testid={`pitch-slide-${currentPage}`} />
      </div>
      <div className="flex items-center justify-between mt-3 px-1">
        <Button
          size="icon"
          variant="outline"
          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          disabled={currentPage <= 1 || rendering}
          data-testid="pitch-deck-prev"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="text-sm text-muted-foreground font-medium tabular-nums" data-testid="pitch-deck-page-info">
          {currentPage} / {numPages}
        </span>
        <Button
          size="icon"
          variant="outline"
          onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
          disabled={currentPage >= numPages || rendering}
          data-testid="pitch-deck-next"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

const PROJECT_THEMES: Record<string, {
  bg: string;
  heroBg: string;
  heroGradient: string;
  cardBg: string;
  cardBorder: string;
  text: string;
  textMuted: string;
  accent: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
  progressBg: string;
  progressFill: string;
  inputBg: string;
  inputBorder: string;
  borderColor: string;
}> = {
  default: {
    bg: "", heroBg: "", heroGradient: "", cardBg: "", cardBorder: "", text: "", textMuted: "",
    accent: "", accentText: "", badgeBg: "", badgeText: "", progressBg: "", progressFill: "",
    inputBg: "", inputBorder: "", borderColor: "",
  },
  midnight: {
    bg: "bg-zinc-950", heroBg: "bg-zinc-900", heroGradient: "from-blue-500/10 via-zinc-900 to-zinc-950",
    cardBg: "bg-zinc-900", cardBorder: "border-zinc-800", text: "text-zinc-100", textMuted: "text-zinc-400",
    accent: "bg-blue-600 hover:bg-blue-700", accentText: "text-white", badgeBg: "bg-zinc-800", badgeText: "text-zinc-300",
    progressBg: "bg-zinc-800", progressFill: "[&>div]:bg-blue-500", inputBg: "bg-zinc-800", inputBorder: "border-zinc-700",
    borderColor: "border-zinc-800",
  },
  ocean: {
    bg: "bg-blue-50", heroBg: "bg-blue-100/50", heroGradient: "from-blue-200/40 via-blue-50 to-blue-50",
    cardBg: "bg-white", cardBorder: "border-blue-200", text: "text-blue-950", textMuted: "text-blue-600",
    accent: "bg-blue-600 hover:bg-blue-700", accentText: "text-white", badgeBg: "bg-blue-100", badgeText: "text-blue-700",
    progressBg: "bg-blue-100", progressFill: "[&>div]:bg-blue-600", inputBg: "bg-white", inputBorder: "border-blue-200",
    borderColor: "border-blue-200",
  },
  forest: {
    bg: "bg-emerald-50", heroBg: "bg-emerald-100/50", heroGradient: "from-emerald-200/40 via-emerald-50 to-emerald-50",
    cardBg: "bg-white", cardBorder: "border-emerald-200", text: "text-emerald-950", textMuted: "text-emerald-600",
    accent: "bg-emerald-600 hover:bg-emerald-700", accentText: "text-white", badgeBg: "bg-emerald-100", badgeText: "text-emerald-700",
    progressBg: "bg-emerald-100", progressFill: "[&>div]:bg-emerald-600", inputBg: "bg-white", inputBorder: "border-emerald-200",
    borderColor: "border-emerald-200",
  },
  sunset: {
    bg: "bg-orange-50", heroBg: "bg-orange-100/50", heroGradient: "from-orange-200/40 via-orange-50 to-orange-50",
    cardBg: "bg-white", cardBorder: "border-orange-200", text: "text-orange-950", textMuted: "text-orange-600",
    accent: "bg-orange-500 hover:bg-orange-600", accentText: "text-white", badgeBg: "bg-orange-100", badgeText: "text-orange-700",
    progressBg: "bg-orange-100", progressFill: "[&>div]:bg-orange-500", inputBg: "bg-white", inputBorder: "border-orange-200",
    borderColor: "border-orange-200",
  },
  lavender: {
    bg: "bg-purple-50", heroBg: "bg-purple-100/50", heroGradient: "from-purple-200/40 via-purple-50 to-purple-50",
    cardBg: "bg-white", cardBorder: "border-purple-200", text: "text-purple-950", textMuted: "text-purple-600",
    accent: "bg-purple-600 hover:bg-purple-700", accentText: "text-white", badgeBg: "bg-purple-100", badgeText: "text-purple-700",
    progressBg: "bg-purple-100", progressFill: "[&>div]:bg-purple-600", inputBg: "bg-white", inputBorder: "border-purple-200",
    borderColor: "border-purple-200",
  },
  rose: {
    bg: "bg-rose-50", heroBg: "bg-rose-100/50", heroGradient: "from-rose-200/40 via-rose-50 to-rose-50",
    cardBg: "bg-white", cardBorder: "border-rose-200", text: "text-rose-950", textMuted: "text-rose-600",
    accent: "bg-rose-500 hover:bg-rose-600", accentText: "text-white", badgeBg: "bg-rose-100", badgeText: "text-rose-700",
    progressBg: "bg-rose-100", progressFill: "[&>div]:bg-rose-500", inputBg: "bg-white", inputBorder: "border-rose-200",
    borderColor: "border-rose-200",
  },
  slate: {
    bg: "bg-slate-100", heroBg: "bg-slate-200/50", heroGradient: "from-slate-300/40 via-slate-100 to-slate-100",
    cardBg: "bg-white", cardBorder: "border-slate-300", text: "text-slate-900", textMuted: "text-slate-500",
    accent: "bg-slate-700 hover:bg-slate-800", accentText: "text-white", badgeBg: "bg-slate-200", badgeText: "text-slate-700",
    progressBg: "bg-slate-200", progressFill: "[&>div]:bg-slate-700", inputBg: "bg-white", inputBorder: "border-slate-300",
    borderColor: "border-slate-300",
  },
  gold: {
    bg: "bg-amber-50", heroBg: "bg-amber-100/50", heroGradient: "from-amber-200/40 via-amber-50 to-amber-50",
    cardBg: "bg-white", cardBorder: "border-amber-200", text: "text-amber-950", textMuted: "text-amber-600",
    accent: "bg-amber-600 hover:bg-amber-700", accentText: "text-white", badgeBg: "bg-amber-100", badgeText: "text-amber-700",
    progressBg: "bg-amber-100", progressFill: "[&>div]:bg-amber-600", inputBg: "bg-white", inputBorder: "border-amber-200",
    borderColor: "border-amber-200",
  },
  teal: {
    bg: "bg-teal-50", heroBg: "bg-teal-100/50", heroGradient: "from-teal-200/40 via-teal-50 to-teal-50",
    cardBg: "bg-white", cardBorder: "border-teal-200", text: "text-teal-950", textMuted: "text-teal-600",
    accent: "bg-teal-600 hover:bg-teal-700", accentText: "text-white", badgeBg: "bg-teal-100", badgeText: "text-teal-700",
    progressBg: "bg-teal-100", progressFill: "[&>div]:bg-teal-600", inputBg: "bg-white", inputBorder: "border-teal-200",
    borderColor: "border-teal-200",
  },
};

interface PublicProjectRoom {
  id: string;
  name: string;
  oneLiner: string | null;
  description: string | null;
  fundingObjective: string | null;
  fundingObjectiveTitle: string | null;
  problem: string | null;
  solution: string | null;
  businessModel: string | null;
  market: string | null;
  traction: string | null;
  stage: string | null;
  sector: string | null;
  website: string | null;
  registrationDate: string | null;
  primaryContacts: string | null;
  currency: string;
  projectType: string;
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
  allowDisplayPreference: boolean;
  allowCommitmentSelfManage: boolean;
  colorTheme: string;
  status: string;
  ownerName: string;
  ownerEmail: string | null;
  folder: { id: string; name: string; requiresNda: boolean; requiresSignature: boolean; shareId: string } | null;
  documents: { id: string; title: string; originalFilename: string; shareId?: string; requiresNda: boolean; requiresSignature: boolean; fileSize: number; mimeType: string; gated?: boolean }[];
  isOwner: boolean;
  commitments: { id: string; investorName: string; amount?: number; status: string; cancellationReason?: string | null; isOwnCommitment?: boolean; cancellationToken?: string; createdAt: string }[];
  totalCommitted?: number;
  totalCommitments?: number;
  pitchDeckId: string | null;
  youtubeUrl: string | null;
  videoLinks?: string | null;
  commitmentDeadline?: string | null;
  requiresNda?: boolean;
  requiresSignature?: boolean;
  ndaText?: string | null;
  dbTeamMembers: { id: string; name: string; role: string; experience: string | null; email: string | null; photoUrl: string | null; linkedIn: string | null }[];
  askingPrice?: number | null;
  saleType?: string | null;
  monthlyRevenue?: number | null;
  monthlyProfit?: number | null;
  revenueMultiple?: string | null;
  employeeCount?: number | null;
  foundedYear?: number | null;
  reasonForSale?: string | null;
  assets?: string | null;
  equityPercentage?: string | null;
  anonymousDescription?: string | null;
  acceptsOffers?: boolean;
}

export default function ProjectRoomViewPage() {
  const [match, params] = useRoute("/p/:shareId");
  const shareId = params?.shareId;
  const { toast } = useToast();
  const [commitDialogOpen, setCommitDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const tabsSectionRef = useRef<HTMLDivElement>(null);
  const { user: authUser } = useAuth();
  const [amount, setAmount] = useState("");
  const [displayPreference, setDisplayPreference] = useState("full_name");
  const [accessGate, setAccessGate] = useState<"none" | "password" | "email" | "auth" | "nda">("none");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [gateRoomName, setGateRoomName] = useState("");
  const [gatePassword, setGatePassword] = useState("");
  const [gateEmail, setGateEmail] = useState("");
  const [gateLoading, setGateLoading] = useState(false);
  const [gateError, setGateError] = useState("");
  const [ndaName, setNdaName] = useState(() => {
    if (authUser) return `${authUser.firstName || ""} ${authUser.lastName || ""}`.trim();
    return "";
  });
  const [ndaEmail, setNdaEmail] = useState(() => authUser?.email || "");
  const [ndaPhone, setNdaPhone] = useState(() => (authUser as any)?.phone || "");
  const [ndaCheckbox, setNdaCheckbox] = useState(false);
  const [ndaToken, setNdaToken] = useState<string | null>(() => {
    try { return localStorage.getItem(`nda_token_${params?.shareId}`) || null; } catch { return null; }
  });
  const [ndaPassed, setNdaPassed] = useState(() => {
    try { return !!localStorage.getItem(`nda_token_${params?.shareId}`); } catch { return false; }
  });
  const [ndaText, setNdaText] = useState("");
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number; expired: boolean } | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelToken, setCancelToken] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState(false);
  const [modifyDialogOpen, setModifyDialogOpen] = useState(false);
  const [modifyToken, setModifyToken] = useState<string | null>(null);
  const [modifyAmount, setModifyAmount] = useState("");
  const [modifyStatus, setModifyStatus] = useState("");
  const [modifySuccess, setModifySuccess] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [showOfferDialog, setShowOfferDialog] = useState(false);
  const [offerBuyerName, setOfferBuyerName] = useState("");
  const [offerBuyerEmail, setOfferBuyerEmail] = useState("");
  const [offerAmount, setOfferAmount] = useState("");
  const [offerNote, setOfferNote] = useState("");

  useEffect(() => {
    if (authUser) {
      const fullName = `${authUser.firstName || ""} ${authUser.lastName || ""}`.trim();
      if (fullName && !ndaName) setNdaName(fullName);
      if (authUser.email) setNdaEmail(authUser.email);
      if ((authUser as any).phone && !ndaPhone) setNdaPhone((authUser as any).phone);
    }
  }, [authUser]);

  const searchParams = new URLSearchParams(window.location.search);
  const brokerRef = searchParams.get("ref") || "";

  const { data: room, isLoading, error } = useQuery<PublicProjectRoom & { requiresAuth?: boolean; requiresPassword?: boolean; requiresEmail?: boolean }>({
    queryKey: ["/api/project-rooms/share", shareId, accessToken, ndaToken],
    queryFn: async () => {
      let url = `/api/project-rooms/share/${shareId}`;
      const params = new URLSearchParams();
      if (accessToken) params.set("token", accessToken);
      if (ndaToken) params.set("ndaToken", ndaToken);
      const qs = params.toString();
      if (qs) url += `?${qs}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error("Project room not found");
      }
      const data = await res.json();
      if (data.requiresAuth) {
        setAccessGate("auth");
        setGateRoomName(data.name || "Project Room");
      } else if (data.requiresPassword) {
        setAccessGate("password");
        setGateRoomName(data.name || "Project Room");
      } else if (data.requiresEmail) {
        setAccessGate("email");
        setGateRoomName(data.name || "Project Room");
      } else if (data.requiresNdaAcceptance) {
        try { localStorage.removeItem(`nda_token_${shareId}`); } catch {}
        setNdaPassed(false);
        setNdaToken(null);
        setAccessGate("nda");
        setGateRoomName(data.name || "Project Room");
        setNdaText(data.ndaText || "");
      } else {
        setAccessGate("none");
      }
      return data;
    },
    enabled: !!shareId,
    retry: false,
  });

  useEffect(() => {
    const projectName = room?.name;
    if (projectName) {
      document.title = `${projectName} | FoolShare`;
      const appTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (appTitle) appTitle.setAttribute("content", projectName);
      const appName = document.querySelector('meta[name="application-name"]');
      if (appName) appName.setAttribute("content", projectName);
    }

    if (shareId) {
      const manifestLink = document.querySelector('link[rel="manifest"]');
      if (manifestLink) {
        manifestLink.setAttribute("href", `/api/project-rooms/manifest/${shareId}`);
      }
    }

    return () => {
      const manifestLink = document.querySelector('link[rel="manifest"]');
      if (manifestLink) manifestLink.setAttribute("href", "/site.webmanifest");
      const appTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (appTitle) appTitle.setAttribute("content", "FoolShare");
      const appName = document.querySelector('meta[name="application-name"]');
      if (appName) appName.setAttribute("content", "FoolShare");
    };
  }, [room?.name, shareId]);

  useEffect(() => {
    if (authUser && room && !room.isOwner) {
      fetch(`/api/project-rooms/bookmarks/check/${room.id}`)
        .then(r => r.json())
        .then(d => setIsBookmarked(d.bookmarked))
        .catch(() => {});
    }
  }, [authUser, room?.id]);

  const toggleBookmark = async () => {
    if (!room || !authUser || bookmarkLoading) return;
    setBookmarkLoading(true);
    try {
      if (isBookmarked) {
        await fetch(`/api/project-rooms/bookmarks/${room.id}`, { method: "DELETE" });
        setIsBookmarked(false);
      } else {
        await fetch(`/api/project-rooms/bookmarks/${room.id}`, { method: "POST" });
        setIsBookmarked(true);
      }
    } catch {} finally {
      setBookmarkLoading(false);
    }
  };

  useEffect(() => {
    if (!room?.commitmentDeadline) return;
    const deadline = new Date(room.commitmentDeadline).getTime();

    const updateTimer = () => {
      const now = Date.now();
      const diff = deadline - now;
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
        return;
      }
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        expired: false,
      });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [room?.commitmentDeadline]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("cancel");
    if (token) {
      setCancelToken(token);
      setCancelDialogOpen(true);
    }
    const mToken = urlParams.get("modify");
    if (mToken) {
      setModifyToken(mToken);
      setModifyDialogOpen(true);
    }
  }, []);

  const cancelCommitmentMutation = useMutation({
    mutationFn: async () => {
      const csrfMatch = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (csrfMatch) headers["x-csrf-token"] = csrfMatch[1];
      const res = await fetch(`/api/project-rooms/cancel-commitment/${cancelToken}`, {
        method: "POST",
        headers,
        body: JSON.stringify({ reason: cancelReason }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to cancel commitment");
      }
      return res.json();
    },
    onSuccess: () => {
      setCancelSuccess(true);
      setCancelReason("");
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms/share", shareId] });
      toast({ title: "Commitment cancellato", description: "Il tuo commitment è stato cancellato con successo." });
    },
    onError: (error: any) => {
      toast({ title: "Errore", description: error.message || "Impossibile cancellare il commitment", variant: "destructive" });
    },
  });

  const modifyCommitmentMutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, any> = {};
      if (modifyAmount) {
        body.amount = Math.round(parseEurToNumber(modifyAmount) * 100);
      }
      if (modifyStatus) {
        body.status = modifyStatus;
      }
      const csrfMatch = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
      const hdrs: Record<string, string> = { "Content-Type": "application/json" };
      if (csrfMatch) hdrs["x-csrf-token"] = csrfMatch[1];
      const res = await fetch(`/api/project-rooms/modify-commitment/${modifyToken}`, {
        method: "PATCH",
        headers: hdrs,
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to modify commitment");
      }
      return res.json();
    },
    onSuccess: () => {
      setModifySuccess(true);
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms/share", shareId] });
      toast({ title: "Commitment aggiornato", description: "Il tuo commitment è stato aggiornato." });
    },
    onError: (error: any) => {
      toast({ title: "Errore", description: error.message || "Impossibile modificare il commitment", variant: "destructive" });
    },
  });

  const isDeadlineExpired = timeLeft?.expired === true;

  const commitMutation = useMutation({
    mutationFn: async () => {
      const amountCents = Math.round(parseEurToNumber(amount) * 100);
      const autoName = authUser ? `${authUser.firstName || ""} ${authUser.lastName || ""}`.trim() || authUser.email || "" : "";
      await apiRequest("POST", `/api/project-rooms/${shareId}/commit`, {
        investorName: autoName,
        investorEmail: authUser?.email || "",
        amount: amountCents,
        displayPreference,
        brokerCode: brokerRef || undefined,
      });
    },
    onSuccess: () => {
      toast({ title: "Interesse registrato", description: "Grazie per il tuo interesse!" });
      setCommitDialogOpen(false);
      setAmount("");
      setDisplayPreference("full_name");
      queryClient.invalidateQueries({ queryKey: ["/api/project-rooms/share", shareId] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to submit commitment", variant: "destructive" });
    },
  });

  const [confirmCommitOpen, setConfirmCommitOpen] = useState(false);

  const handleSubmitCommitment = () => {
    if (isDeadlineExpired) {
      toast({ title: "Deadline scaduta", description: "Il termine per i commitment è scaduto.", variant: "destructive" });
      return;
    }
    if (!authUser) {
      toast({ title: "Accesso richiesto", description: "Devi essere loggato per esprimere interesse.", variant: "destructive" });
      return;
    }
    if (!amount.trim()) {
      toast({ title: "Campo obbligatorio", description: "Inserisci l'importo dell'investimento.", variant: "destructive" });
      return;
    }
    const numAmount = parseEurToNumber(amount);
    if (!numAmount || numAmount <= 0) {
      toast({ title: "Invalid amount", description: "Please enter a valid amount.", variant: "destructive" });
      return;
    }
    setConfirmCommitOpen(true);
  };

  const handleConfirmCommit = () => {
    setConfirmCommitOpen(false);
    commitMutation.mutate();
  };

  const offerMutation = useMutation({
    mutationFn: async () => {
      const amountCents = Math.round(parseEurToNumber(offerAmount) * 100);
      if (!amountCents || amountCents <= 0) throw new Error("Importo non valido");

      const searchParams = new URLSearchParams(window.location.search);
      const brokerCode = searchParams.get("ref") || undefined;

      await apiRequest("POST", `/api/project-rooms/${room!.id}/ma-offers`, {
        buyerName: offerBuyerName,
        buyerEmail: offerBuyerEmail,
        amount: amountCents,
        note: offerNote || null,
        brokerCode,
      });
    },
    onSuccess: () => {
      toast({ title: "Proposta inviata!", description: "Il venditore riceverà la tua proposta e ti contatterà." });
      setShowOfferDialog(false);
      setOfferBuyerName("");
      setOfferBuyerEmail("");
      setOfferAmount("");
      setOfferNote("");
    },
    onError: (error: Error) => {
      toast({ title: "Errore", description: error.message, variant: "destructive" });
    },
  });

  const handlePasswordSubmit = async () => {
    setGateLoading(true);
    setGateError("");
    try {
      const res = await fetch(`/api/project-rooms/verify-password/${shareId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: gatePassword }),
      });
      if (!res.ok) {
        setGateError("Password non corretta");
        return;
      }
      const data = await res.json();
      setAccessToken(data.token);
      setAccessGate("none");
    } catch {
      setGateError("Errore di verifica");
    } finally {
      setGateLoading(false);
    }
  };

  const handleEmailSubmit = async () => {
    setGateLoading(true);
    setGateError("");
    try {
      const res = await fetch(`/api/project-rooms/verify-email/${shareId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: gateEmail }),
      });
      if (!res.ok) {
        setGateError("Email non autorizzata");
        return;
      }
      const data = await res.json();
      setAccessToken(data.token);
      setAccessGate("none");
    } catch {
      setGateError("Errore di verifica");
    } finally {
      setGateLoading(false);
    }
  };

  const handleNdaAccept = async () => {
    if (!ndaName.trim() || !ndaEmail.trim() || !ndaCheckbox) return;
    setGateLoading(true);
    setGateError("");
    try {
      const res = await fetch(`/api/project-rooms/accept-nda/${shareId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: ndaName, email: ndaEmail, phone: ndaPhone }),
      });
      if (!res.ok) {
        setGateError("Errore nell'accettazione NDA");
        return;
      }
      const data = await res.json();
      setNdaToken(data.token);
      setNdaPassed(true);
      setAccessGate("none");
      try { localStorage.setItem(`nda_token_${shareId}`, data.token); } catch {}
    } catch {
      setGateError("Errore di connessione");
    } finally {
      setGateLoading(false);
    }
  };

  if (!match) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <Skeleton className="h-10 w-64 mb-3" />
          <Skeleton className="h-5 w-96 mb-2" />
          <Skeleton className="h-6 w-20 mb-8" />
          <div className="flex gap-6">
            <div className="flex-1 space-y-4">
              <Skeleton className="h-10 w-80 mb-4" />
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
            <div className="w-[300px] shrink-0">
              <Skeleton className="h-48 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (accessGate === "auth") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
              <Lock className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-2xl font-semibold mb-2">{gateRoomName}</h1>
            <p className="text-muted-foreground leading-relaxed">
              Questo contenuto è riservato agli utenti registrati su FoolShare.
            </p>
          </div>
          <div className="rounded-xl border bg-card p-6 space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-base font-medium">Per continuare è necessario un account</h2>
              <p className="text-sm text-muted-foreground">
                Registrati gratuitamente per accedere a questa Project Room e a tutte le funzionalità della piattaforma.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <Button className="w-full" onClick={() => window.location.href = "/auth?tab=register"} data-testid="button-pr-register">
                <UserPlus className="w-4 h-4 mr-2" />
                Crea un account gratuito
              </Button>
              <Button variant="outline" className="w-full" onClick={() => window.location.href = "/auth"} data-testid="button-pr-login">
                <LogIn className="w-4 h-4 mr-2" />
                Ho già un account
              </Button>
            </div>
          </div>
          <p className="text-xs text-center text-muted-foreground mt-4">
            La registrazione è gratuita e richiede meno di un minuto.
          </p>
        </div>
      </div>
    );
  }

  if (accessGate === "password") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-medium mb-2">{gateRoomName}</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Questa Project Room è protetta da password.
          </p>
          <div className="space-y-3">
            <Input
              type="password"
              placeholder="Inserisci la password"
              value={gatePassword}
              onChange={(e) => setGatePassword(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handlePasswordSubmit(); }}
              data-testid="input-pr-password"
            />
            {gateError && <p className="text-sm text-destructive">{gateError}</p>}
            <Button className="w-full" onClick={handlePasswordSubmit} disabled={!gatePassword || gateLoading} data-testid="button-pr-password-submit">
              {gateLoading ? "Verifica..." : "Accedi"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (accessGate === "email") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-md text-center">
          <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
            <Mail className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-medium mb-2">{gateRoomName}</h1>
          <p className="text-sm text-muted-foreground mb-6">
            L'accesso a questa Project Room è limitato. Inserisci la tua email per verificare l'autorizzazione.
          </p>
          <div className="space-y-3">
            <Input
              type="email"
              placeholder="La tua email"
              value={gateEmail}
              onChange={(e) => setGateEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleEmailSubmit(); }}
              data-testid="input-pr-email"
            />
            {gateError && <p className="text-sm text-destructive">{gateError}</p>}
            <Button className="w-full" onClick={handleEmailSubmit} disabled={!gateEmail || gateLoading} data-testid="button-pr-email-submit">
              {gateLoading ? "Verifica..." : "Verifica Email"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (accessGate === "nda") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-lg">
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-medium mb-2">{gateRoomName}</h1>
            <p className="text-sm text-muted-foreground">
              Per accedere a questa Project Room è necessario accettare i termini di riservatezza (NDA).
            </p>
          </div>

          {ndaText && (
            <div className="border rounded-lg p-4 mb-6 max-h-48 overflow-y-auto bg-muted/30">
              <p className="text-sm whitespace-pre-wrap">{ndaText}</p>
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome e Cognome *</Label>
              <Input
                value={ndaName}
                onChange={(e) => setNdaName(e.target.value)}
                placeholder="Mario Rossi"
                data-testid="input-nda-name"
              />
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input
                type="email"
                value={ndaEmail}
                readOnly={!!authUser?.email}
                className={authUser?.email ? "bg-muted cursor-not-allowed" : ""}
                onChange={(e) => { if (!authUser?.email) setNdaEmail(e.target.value); }}
                placeholder="mario@example.com"
                data-testid="input-nda-email"
              />
            </div>
            <div className="space-y-2">
              <Label>Telefono</Label>
              <Input
                type="tel"
                value={ndaPhone}
                readOnly={!!(authUser as any)?.phone}
                className={(authUser as any)?.phone ? "bg-muted cursor-not-allowed" : ""}
                onChange={(e) => { if (!(authUser as any)?.phone) setNdaPhone(e.target.value); }}
                placeholder="+39 333 1234567"
                data-testid="input-nda-phone"
              />
            </div>
            <div className="flex items-start gap-3 pt-2">
              <input
                type="checkbox"
                id="nda-accept-check"
                checked={ndaCheckbox}
                onChange={(e) => setNdaCheckbox(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-gray-300"
                data-testid="checkbox-nda-accept"
              />
              <label htmlFor="nda-accept-check" className="text-sm text-muted-foreground cursor-pointer">
                Accetto i termini di riservatezza e mi impegno a non divulgare le informazioni contenute in questa Project Room.
              </label>
            </div>
            {gateError && <p className="text-sm text-destructive">{gateError}</p>}
            <Button
              className="w-full"
              onClick={handleNdaAccept}
              disabled={!ndaName.trim() || !ndaEmail.trim() || !ndaCheckbox || gateLoading}
              data-testid="button-nda-accept"
            >
              {gateLoading ? "Verifica..." : "Accetta e Accedi"}
            </Button>
          </div>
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
  const allTeamMembers = room.dbTeamMembers && room.dbTeamMembers.length > 0
    ? room.dbTeamMembers
    : teamMembers.map((m, i) => ({ id: `legacy-${i}`, name: m.name, role: m.role, experience: null, email: null, photoUrl: null, linkedIn: m.linkedIn || null }));

  const isFunding = !room.projectType || room.projectType === "funding";
  const isMa = room.projectType === "ma";

  const saleTypeLabels: Record<string, string> = {
    asset_sale: "Vendita Asset",
    equity_sale: "Vendita Equity",
    technology_license: "Licenza Tecnologia",
    acquihire: "Acqui-hire",
  };

  const theme = PROJECT_THEMES[room.colorTheme] || PROJECT_THEMES.default;
  const isThemed = !!(room.colorTheme && room.colorTheme !== "default");

  const parsedAssets = (() => {
    if (!room.assets) return null;
    try {
      const arr = JSON.parse(room.assets);
      if (Array.isArray(arr)) return arr as string[];
      return null;
    } catch {
      return null;
    }
  })();

  const totalCommitted = room.totalCommitted ?? 0;
  const targetRaise = room.targetRaise ?? 0;
  const progressPct = targetRaise > 0 ? Math.min(100, Math.round((totalCommitted / targetRaise) * 100)) : 0;
  const curr = room.currency || "EUR";
  const fmt = (cents: number) => formatCurrency(cents, curr);

  const commitDialogContent = (
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Esprimi Interesse</DialogTitle>
          <DialogDescription>
            Indica l'importo del tuo investimento per {room.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="amount">Importo ({curr}) *</Label>
            <Input
              id="amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={handleEurChange(setAmount)}
              placeholder="es. 25.000"
              data-testid="input-amount"
            />
          </div>
          {room.allowDisplayPreference && (
            <div className="space-y-1.5">
              <Label htmlFor="displayPref">Preferenza di visibilità</Label>
              <Select value={displayPreference} onValueChange={setDisplayPreference}>
                <SelectTrigger data-testid="select-display-preference">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_name">Mostra il mio nome</SelectItem>
                  <SelectItem value="anonymous">Mostra come anonimo</SelectItem>
                  <SelectItem value="founder_only">Visibile solo al fondatore</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setCommitDialogOpen(false)}
            data-testid="button-cancel-commit"
          >
            Annulla
          </Button>
          <Button
            onClick={handleSubmitCommitment}
            disabled={commitMutation.isPending || isDeadlineExpired}
            data-testid="button-submit-commit"
          >
            {commitMutation.isPending ? "Invio in corso..." : "Conferma Interesse"}
          </Button>
        </DialogFooter>
      </DialogContent>
  );

  const commitConfirmDialog = (
    <AlertDialog open={confirmCommitOpen} onOpenChange={setConfirmCommitOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle data-testid="text-confirm-commit-title">Conferma Commitment</AlertDialogTitle>
          <AlertDialogDescription data-testid="text-confirm-commit-description">
            Confermi il tuo commitment per questo progetto?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel data-testid="button-confirm-commit-cancel">Annulla</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirmCommit} data-testid="button-confirm-commit-confirm">
            Conferma
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  const cancelDialog = (
    <Dialog open={cancelDialogOpen} onOpenChange={(open) => {
      if (!open && !cancelSuccess) {
        setCancelDialogOpen(false);
      }
      if (!open && cancelSuccess) {
        setCancelDialogOpen(false);
      }
    }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{cancelSuccess ? "Commitment cancellato" : "Cancella il tuo commitment"}</DialogTitle>
          <DialogDescription>
            {cancelSuccess
              ? "Il tuo commitment è stato cancellato con successo."
              : "Stai per cancellare il tuo commitment. Per favore, indica il motivo della cancellazione."}
          </DialogDescription>
        </DialogHeader>
        {!cancelSuccess ? (
          <>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="cancelReason">Motivo della cancellazione *</Label>
                <Textarea
                  id="cancelReason"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Indica il motivo per cui desideri cancellare il tuo commitment..."
                  className="resize-none min-h-[100px]"
                  data-testid="input-cancel-reason"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setCancelDialogOpen(false)}
                data-testid="button-cancel-dismiss"
              >
                Annulla
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  if (!cancelReason.trim()) {
                    toast({ title: "Campo obbligatorio", description: "Per favore, indica il motivo della cancellazione.", variant: "destructive" });
                    return;
                  }
                  cancelCommitmentMutation.mutate();
                }}
                disabled={cancelCommitmentMutation.isPending}
                data-testid="button-confirm-cancel"
              >
                {cancelCommitmentMutation.isPending ? "Cancellazione..." : "Conferma cancellazione"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <DialogFooter>
            <Button onClick={() => setCancelDialogOpen(false)} data-testid="button-close-cancel-success">
              Chiudi
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );

  const modifyDialog = (
    <Dialog open={modifyDialogOpen} onOpenChange={(open) => {
      if (!open) {
        setModifyDialogOpen(false);
        setModifySuccess(false);
      }
    }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{modifySuccess ? "Commitment aggiornato" : "Modifica il tuo commitment"}</DialogTitle>
          <DialogDescription>
            {modifySuccess
              ? "Il tuo commitment è stato aggiornato con successo."
              : "Modifica l'importo e/o lo stato del tuo commitment."}
          </DialogDescription>
        </DialogHeader>
        {!modifySuccess ? (
          <>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="modifyAmount">Nuovo importo ({room?.currency || "EUR"})</Label>
                <Input
                  id="modifyAmount"
                  type="text"
                  inputMode="decimal"
                  value={modifyAmount}
                  onChange={handleEurChange(setModifyAmount)}
                  placeholder="Lascia vuoto per non modificare"
                  data-testid="input-modify-amount"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Stato</Label>
                <Select value={modifyStatus} onValueChange={setModifyStatus}>
                  <SelectTrigger data-testid="select-modify-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="interested">Interessato</SelectItem>
                    <SelectItem value="soft_committed">Soft Commit</SelectItem>
                    <SelectItem value="confirmed">Confermato</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setModifyDialogOpen(false)}
                data-testid="button-modify-dismiss"
              >
                Annulla
              </Button>
              <Button
                onClick={() => {
                  if (!modifyAmount && !modifyStatus) {
                    toast({ title: "Nessuna modifica", description: "Modifica almeno un campo.", variant: "destructive" });
                    return;
                  }
                  if (modifyAmount && parseEurToNumber(modifyAmount) <= 0) {
                    toast({ title: "Importo non valido", description: "Inserisci un importo positivo.", variant: "destructive" });
                    return;
                  }
                  modifyCommitmentMutation.mutate();
                }}
                disabled={modifyCommitmentMutation.isPending}
                data-testid="button-confirm-modify"
              >
                {modifyCommitmentMutation.isPending ? "Aggiornamento..." : "Conferma modifica"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <DialogFooter>
            <Button onClick={() => setModifyDialogOpen(false)} data-testid="button-close-modify-success">
              Chiudi
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );

  return (
    <div className={`min-h-screen ${isThemed ? theme.bg + " " + theme.text : "bg-background"}`}>
      {cancelDialog}
      {modifyDialog}

      <div className={`relative overflow-hidden border-b ${isThemed ? theme.borderColor : "border-border/40"} ${isThemed ? `bg-gradient-to-b ${theme.heroGradient}` : "bg-gradient-to-b from-primary/[0.04] via-background to-background"}`}>
        {!isThemed && <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/[0.08] via-transparent to-transparent pointer-events-none" />}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-8 sm:pb-10 relative z-10">
          <div className="absolute top-4 right-4 z-20">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" data-testid="button-share-project">
                  <Share2 className="w-4 h-4 mr-1.5" />
                  Condividi
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onClick={() => {
                    const pageUrl = `${window.location.origin}/p/${room.customSlug || room.shareId}`;
                    navigator.clipboard.writeText(pageUrl);
                    setLinkCopied(true);
                    toast({ title: "Link copiato" });
                    setTimeout(() => setLinkCopied(false), 2000);
                  }}
                  data-testid="button-share-copy"
                >
                  {linkCopied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                  Copia link
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    const pageUrl = `${window.location.origin}/p/${room.customSlug || room.shareId}`;
                    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`, "_blank");
                  }}
                  data-testid="button-share-linkedin"
                >
                  <SiLinkedin className="w-4 h-4 mr-2" />
                  LinkedIn
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    const pageUrl = `${window.location.origin}/p/${room.customSlug || room.shareId}`;
                    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(room.name + ' - ' + (room.oneLiner || ''))}`, "_blank");
                  }}
                  data-testid="button-share-twitter"
                >
                  <SiX className="w-4 h-4 mr-2" />
                  X / Twitter
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    const pageUrl = `${window.location.origin}/p/${room.customSlug || room.shareId}`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(room.name + ': ' + pageUrl)}`, "_blank");
                  }}
                  data-testid="button-share-whatsapp"
                >
                  <SiWhatsapp className="w-4 h-4 mr-2" />
                  WhatsApp
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    const pageUrl = `${window.location.origin}/p/${room.customSlug || room.shareId}`;
                    window.location.href = `mailto:?subject=${encodeURIComponent(room.name)}&body=${encodeURIComponent((room.oneLiner || '') + '\n\n' + pageUrl)}`;
                  }}
                  data-testid="button-share-email"
                >
                  <Mail className="w-4 h-4 mr-2" />
                  Email
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <header className="text-center mb-8" data-testid="section-header">
            <div className="flex items-center justify-center gap-3 mb-4">
              {getStatusBadge(room.status)}
              {isMa && (
                <Badge variant="secondary" className="bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20" data-testid="badge-in-vendita">In Vendita</Badge>
              )}
              {room.sector && (
                <Badge variant="outline" className="text-xs">{room.sector}</Badge>
              )}
            </div>
            <h1 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] mb-3 sm:mb-4" data-testid="text-project-name">
              {room.name}
            </h1>
            {room.oneLiner && (
              <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed font-light" data-testid="text-one-liner">
                {room.oneLiner}
              </p>
            )}
            <div className="flex items-center justify-center gap-4 mt-5 text-sm text-muted-foreground">
              {room.website && (
                <a href={room.website.startsWith("http") ? room.website : `https://${room.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                  <Globe className="w-4 h-4" />
                  Website
                </a>
              )}
              {authUser && !room.isOwner && (
                <button
                  onClick={toggleBookmark}
                  disabled={bookmarkLoading}
                  className={`flex items-center gap-1.5 transition-colors cursor-pointer ${isBookmarked ? "text-primary font-medium" : "hover:text-foreground"}`}
                  data-testid="button-bookmark"
                >
                  {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  {isBookmarked ? "Salvato" : "Salva"}
                </button>
              )}
            </div>
          </header>

          {isMa && room.askingPrice != null && room.askingPrice > 0 && (
            <Card className="max-w-3xl mx-auto border-violet-500/20 shadow-lg" data-testid="section-ma-hero">
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col md:flex-row md:items-center gap-6">
                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <DollarSign className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                      <span className="text-sm font-semibold text-violet-600 dark:text-violet-400">Prezzo Richiesto</span>
                    </div>
                    <span className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight" data-testid="hero-asking-price">{fmt(room.askingPrice)}</span>
                    {room.saleType && (
                      <p className="text-sm text-muted-foreground" data-testid="hero-sale-type">
                        {saleTypeLabels[room.saleType] || room.saleType}
                      </p>
                    )}
                    {room.equityPercentage && (
                      <p className="text-sm text-muted-foreground" data-testid="hero-equity-percentage">
                        Quota in Vendita: {room.equityPercentage}%
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-4 md:gap-6">
                    {room.monthlyRevenue != null && room.monthlyRevenue > 0 && (
                      <div className="text-center" data-testid="hero-monthly-revenue">
                        <p className="text-lg font-bold">{fmt(room.monthlyRevenue)}</p>
                        <p className="text-xs text-muted-foreground">Ricavi/mese</p>
                      </div>
                    )}
                    {room.revenueMultiple && (
                      <div className="text-center" data-testid="hero-revenue-multiple">
                        <p className="text-lg font-bold">{room.revenueMultiple}x</p>
                        <p className="text-xs text-muted-foreground">Multiplo</p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {isFunding && (targetRaise > 0 || (room.commitmentDeadline && timeLeft)) && (
            <Card className="max-w-3xl mx-auto border-primary/20 shadow-lg" data-testid="section-funding-hero">
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col md:flex-row md:items-center gap-6">
                  {targetRaise > 0 && (
                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Target className="w-4 h-4 text-primary" />
                        <span className="text-sm font-semibold text-primary">Raccolta in corso</span>
                      </div>
                      <div className="flex items-end gap-3 flex-wrap">
                        <span className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight" data-testid="hero-committed">{fmt(totalCommitted)}</span>
                        <span className="text-sm text-muted-foreground mb-1.5">raccolti su <span className="font-semibold text-foreground" data-testid="hero-target">{fmt(targetRaise)}</span></span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="w-full h-3 rounded-full bg-muted overflow-hidden" data-testid="hero-progress">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{progressPct}% raggiunto</span>
                          <span>{room.totalCommitments ?? 0} investitori</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {room.commitmentDeadline && timeLeft && (
                    <div className={`flex flex-col items-center gap-2 rounded-xl px-4 py-3 bg-amber-50 dark:bg-amber-950/30 ${targetRaise > 0 ? "md:border-l md:pl-6 md:ml-2 border-border" : ""}`} data-testid="hero-countdown">
                      {timeLeft.expired ? (
                        <div className="flex flex-col items-center gap-1">
                          <Clock className="w-5 h-5 text-destructive" />
                          <span className="text-sm font-semibold text-destructive">Raccolta chiusa</span>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 mb-1">
                            <span className="relative flex h-2.5 w-2.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
                            </span>
                            <Clock className="w-4 h-4" />
                            <span className="text-xs font-semibold uppercase tracking-wider">Tempo rimanente</span>
                          </div>
                          <div className="flex gap-2">
                            {[
                              { value: timeLeft.days, label: "giorni" },
                              { value: timeLeft.hours, label: "ore" },
                              { value: timeLeft.minutes, label: "min" },
                              { value: timeLeft.seconds, label: "sec" },
                            ].map((unit) => (
                              <div key={unit.label} className="flex flex-col items-center bg-background border border-border rounded-lg px-2 sm:px-3 py-1.5 sm:py-2 min-w-[44px] sm:min-w-[56px] shadow-sm">
                                <span className="text-lg sm:text-2xl font-bold tabular-nums text-primary">{String(unit.value).padStart(2, '0')}</span>
                                <span className="text-[9px] sm:text-[10px] text-muted-foreground uppercase">{unit.label}</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {isFunding && room.commitments && room.commitments.length > 0 && (
            <Card className="max-w-3xl mx-auto mt-4 border-border/50" data-testid="section-recent-commitments">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-muted-foreground flex items-center gap-1.5">
                    <HandCoins className="w-4 h-4" />
                    Ultimi Soft Commitment Ricevuti
                  </h3>
                  <span className="text-xs text-muted-foreground">{room.commitments.length} totali</span>
                </div>
                <div className="space-y-2">
                  {room.commitments
                    .slice()
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .slice(0, 5)
                    .map((c) => (
                      <div key={c.id} className="flex items-center justify-between gap-2 rounded-md border p-2.5" data-testid={`recent-commitment-${c.id}`}>
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center shrink-0">
                            <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {c.investorName}
                              {c.isOwnCommitment && <span className="text-xs text-primary ml-1">(tu)</span>}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(c.createdAt).toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" })} {new Date(c.createdAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {c.amount != null && (
                            <span className="text-sm font-semibold text-foreground">{fmt(c.amount)}</span>
                          )}
                          {getCommitmentStatusBadge(c.status)}
                        </div>
                      </div>
                    ))}
                </div>
                {room.commitments.length > 5 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full mt-3 text-primary"
                    onClick={() => {
                      setActiveTab("funding");
                      setTimeout(() => {
                        tabsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }, 100);
                    }}
                    data-testid="button-view-all-commitments"
                  >
                    Vedi tutti i {room.commitments.length} interessi →
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

        {room.pitchDeckId && room.documents && (() => {
          const deckDoc = room.documents.find(d => d.id === room.pitchDeckId);
          if (!deckDoc || !deckDoc.shareId) return null;
          return (
            <div className="mb-6" data-testid="section-pitch-deck-viewer">
              <Card>
                <CardContent className="p-4">
                  <PitchDeckViewer pdfUrl={`/api/documents/view/${deckDoc.shareId}?projectEmbed=true`} />
                </CardContent>
              </Card>
            </div>
          );
        })()}

        {room.youtubeUrl && (() => {
          const embedUrl = getYouTubeEmbedUrl(room.youtubeUrl);
          if (!embedUrl) return null;
          return (
            <div className="mb-6" data-testid="section-youtube-video">
              <Card>
                <CardContent className="p-0">
                  <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
                    <iframe
                      src={embedUrl}
                      className="absolute inset-0 w-full h-full rounded-md"
                      title="Video"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          );
        })()}

        {(() => {
          let parsedGallery: {url: string; caption?: string}[] = [];
          try {
            parsedGallery = room.galleryImages ? JSON.parse(room.galleryImages) : [];
            if (!Array.isArray(parsedGallery)) parsedGallery = [];
          } catch { parsedGallery = []; }
          return parsedGallery.length > 0 ? (
            <div className="mb-6" data-testid="section-hero-gallery">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {parsedGallery.map((img, index) => (
                  <div key={index} className="rounded-lg border overflow-hidden bg-background" data-testid={`hero-gallery-image-${index}`}>
                    <img
                      src={img.url}
                      alt={img.caption || `Immagine ${index + 1}`}
                      className="w-full h-40 sm:h-48 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => window.open(img.url, "_blank")}
                    />
                    {img.caption && (
                      <p className="text-xs text-muted-foreground p-2 text-center">{img.caption}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : null;
        })()}

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <div className="flex-1 min-w-0 w-full">
            <div ref={tabsSectionRef} />
            <Tabs value={activeTab} onValueChange={setActiveTab} data-testid="tabs-navigation">
              <TabsList className="mb-4 w-full sm:w-auto overflow-x-auto" data-testid="tabs-list">
                <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
                <TabsTrigger value="details" data-testid="tab-details">Details</TabsTrigger>
                {isFunding && <TabsTrigger value="funding" data-testid="tab-funding">Funding</TabsTrigger>}
                {isMa && <TabsTrigger value="sale-info" data-testid="tab-sale-info">Dettagli Vendita</TabsTrigger>}
                <TabsTrigger value="documents" data-testid="tab-documents">Documents</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-6" data-testid="tab-content-overview">
                {room.status === "active" && (
                  <div className="flex justify-center">
                    <div className="w-full max-w-md">
                      {!authUser ? (
                        <Button size="lg" className="w-full text-lg py-6 font-semibold" variant="outline" onClick={() => { window.location.href = "/auth"; }} data-testid="button-interested-login-top">
                          <DollarSign className="w-5 h-5 mr-2" />
                          ACCEDI PER INVESTIRE
                        </Button>
                      ) : (
                        <Dialog open={commitDialogOpen} onOpenChange={setCommitDialogOpen}>
                          <DialogTrigger asChild>
                            <Button size="lg" className={`w-full text-lg py-6 font-semibold ${isThemed ? `${theme.accent} ${theme.accentText}` : ""}`} data-testid="button-interested-top" disabled={isDeadlineExpired}>
                              <DollarSign className="w-5 h-5 mr-2" />
                              INVESTI IN QUESTO PROGETTO
                            </Button>
                          </DialogTrigger>
                          {commitDialogContent}
                        </Dialog>
                      )}
                    </div>
                  </div>
                )}

                {room.fundingObjective && (
                  <Card className={`overflow-hidden ${isThemed ? `${theme.cardBg} ${theme.cardBorder}` : "border-primary/15"}`} data-testid="card-funding-objective">
                    <div className={`px-6 py-4 border-b ${isThemed ? theme.cardBorder : "border-primary/10 bg-primary/[0.04]"}`}>
                      <div className="flex items-center gap-2.5">
                        <div className={`w-1.5 h-6 rounded-full ${isThemed ? "bg-current opacity-60" : "bg-primary"}`} />
                        <h3 className={`text-lg font-bold ${isThemed ? theme.text : "text-foreground"}`}>
                          {room.fundingObjectiveTitle || "Obiettivo del Finanziamento"}
                        </h3>
                      </div>
                    </div>
                    <CardContent className="p-6">
                      <div className="space-y-3">
                        {room.fundingObjective.split("\n").filter((p: string) => p.trim()).map((p: string, i: number) => {
                          const isNote = p.trim().toLowerCase().startsWith("nota");
                          if (isNote) {
                            return (
                              <div key={i} className={`flex gap-3 rounded-lg p-3 ${isThemed ? "bg-black/5 dark:bg-white/5" : "bg-amber-50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/30"}`}>
                                <span className="text-amber-500 text-sm mt-0.5 shrink-0">&#9432;</span>
                                <p className={`text-sm leading-relaxed ${isThemed ? theme.textMuted : "text-amber-900/80 dark:text-amber-200/80"}`}>{p}</p>
                              </div>
                            );
                          }
                          return (
                            <p key={i} className={`text-[15px] leading-[1.75] ${isThemed ? theme.textMuted : "text-foreground/80"}`}>
                              {p}
                            </p>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {room.description && (
                  <Card className="overflow-hidden" data-testid="card-description">
                    <div className="px-6 py-4 border-b border-border/50 bg-muted/30">
                      <div className="flex items-center gap-2.5">
                        <div className="w-1.5 h-6 rounded-full bg-muted-foreground/30" />
                        <h3 className="text-lg font-bold">Descrizione</h3>
                      </div>
                    </div>
                    <CardContent className="p-6">
                      <div className="space-y-3">
                        {room.description.split("\n").filter((p: string) => p.trim()).map((p: string, i: number) => (
                          <p key={i} className="text-[15px] text-foreground/80 leading-[1.75]">
                            {p}
                          </p>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {(room.problem || room.solution || room.businessModel || room.market) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-testid="section-pitch-grid">
                    {room.problem && (
                      <Card data-testid="card-problem">
                        <CardContent className="p-4">
                          <h3 className="text-sm font-semibold mb-2">Problem</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">{room.problem}</p>
                        </CardContent>
                      </Card>
                    )}
                    {room.solution && (
                      <Card data-testid="card-solution">
                        <CardContent className="p-4">
                          <h3 className="text-sm font-semibold mb-2">Solution</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">{room.solution}</p>
                        </CardContent>
                      </Card>
                    )}
                    {room.businessModel && (
                      <Card data-testid="card-business-model">
                        <CardContent className="p-4">
                          <h3 className="text-sm font-semibold mb-2">Business Model</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">{room.businessModel}</p>
                        </CardContent>
                      </Card>
                    )}
                    {room.market && (
                      <Card data-testid="card-market">
                        <CardContent className="p-4">
                          <h3 className="text-sm font-semibold mb-2">Market</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">{room.market}</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}

                {room.traction && (
                  <Card data-testid="card-traction">
                    <CardContent className="p-4">
                      <h3 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4" />
                        Traction
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{room.traction}</p>
                    </CardContent>
                  </Card>
                )}

                {(room.registrationDate || room.website || room.stage || room.sector || room.instrument || room.valuation) && (
                  <Card data-testid="card-fact-sheet">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                        <Building2 className="w-4 h-4" />
                        Fact Sheet
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                        {room.registrationDate && (
                          <div className="flex items-start gap-2" data-testid="fact-registration-date">
                            <Calendar className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                            <div>
                              <p className="text-xs text-muted-foreground">Registration Date</p>
                              <p className="text-sm font-medium">{(() => {
                                try {
                                  const d = new Date(room.registrationDate!);
                                  if (!isNaN(d.getTime())) {
                                    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
                                  }
                                } catch {}
                                return room.registrationDate;
                              })()}</p>
                            </div>
                          </div>
                        )}
                        {room.website && (
                          <div className="flex items-start gap-2" data-testid="fact-website">
                            <Globe className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                            <div>
                              <p className="text-xs text-muted-foreground">Website</p>
                              <a href={room.website.startsWith("http") ? room.website : `https://${room.website}`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium underline underline-offset-2">
                                {room.website}
                              </a>
                            </div>
                          </div>
                        )}
                        {room.stage && (
                          <div data-testid="fact-stage">
                            <p className="text-xs text-muted-foreground">Stage</p>
                            <p className="text-sm font-medium">{room.stage}</p>
                          </div>
                        )}
                        {room.sector && (
                          <div data-testid="fact-sector">
                            <p className="text-xs text-muted-foreground">Sector</p>
                            <p className="text-sm font-medium">{room.sector}</p>
                          </div>
                        )}
                        {room.instrument && (
                          <div data-testid="fact-instrument">
                            <p className="text-xs text-muted-foreground">Instrument</p>
                            <p className="text-sm font-medium">{room.instrument}</p>
                          </div>
                        )}
                        <div data-testid="fact-currency">
                          <p className="text-xs text-muted-foreground">Currency</p>
                          <p className="text-sm font-medium">{curr}</p>
                        </div>
                        {room.valuation != null && room.valuation > 0 && (
                          <div data-testid="fact-valuation">
                            <p className="text-xs text-muted-foreground">
                              {room.valuationType === "post-money" ? "Post-Money Valuation" : "Pre-Money Valuation"}
                            </p>
                            <p className="text-sm font-medium">{fmt(room.valuation)}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {room.primaryContacts && (() => {
                  let contacts: { firstName?: string; lastName?: string; email?: string; phone?: string }[] = [];
                  try { contacts = JSON.parse(room.primaryContacts); } catch {}
                  if (!Array.isArray(contacts) || contacts.length === 0) return null;
                  return (
                    <Card data-testid="card-primary-contacts">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                          <Phone className="w-4 h-4" />
                          Primary Contact
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {contacts.map((c, i) => (
                            <div key={i} className="rounded-md border p-3 space-y-1.5" data-testid={`card-contact-${i}`}>
                              <p className="text-sm font-medium" data-testid={`text-contact-name-${i}`}>
                                {[c.firstName, c.lastName].filter(Boolean).join(" ")}
                              </p>
                              {c.email && (
                                <a href={`mailto:${c.email}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline" data-testid={`link-contact-email-${i}`}>
                                  <Mail className="w-3.5 h-3.5" />
                                  {c.email}
                                </a>
                              )}
                              {c.phone && (
                                <a href={`tel:${c.phone}`} className="flex items-center gap-1.5 text-sm text-primary hover:underline" data-testid={`link-contact-phone-${i}`}>
                                  <Phone className="w-3.5 h-3.5" />
                                  {c.phone}
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })()}

                {kpis.length > 0 && (
                  <Card data-testid="card-key-metrics">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4" />
                        Key Metrics
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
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
                    </CardContent>
                  </Card>
                )}

                {allTeamMembers.length > 0 && (
                  <div data-testid="section-team-overview">
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                      <Users className="w-4 h-4" />
                      Team
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {allTeamMembers.map((member, i) => (
                        <div
                          key={member.id}
                          className="flex items-center gap-3 rounded-md border p-3"
                          data-testid={`card-team-member-${i}`}
                        >
                          <Avatar className="h-9 w-9 shrink-0">
                            {member.photoUrl && <AvatarImage src={member.photoUrl} alt={member.name} />}
                            <AvatarFallback className="text-xs font-medium">
                              {getInitials(member.name)}
                            </AvatarFallback>
                          </Avatar>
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
                )}
              </TabsContent>

              <TabsContent value="details" className="space-y-4" data-testid="tab-content-details">
                <h3 className="text-sm font-semibold flex items-center gap-1.5 mb-2">
                  <Users className="w-4 h-4" />
                  Team Members
                </h3>
                {allTeamMembers.length > 0 ? (
                  <div className="space-y-3">
                    {allTeamMembers.map((member, i) => (
                      <Card key={member.id} data-testid={`card-team-detail-${i}`}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-4">
                            <Avatar className="h-12 w-12 shrink-0">
                              {member.photoUrl && <AvatarImage src={member.photoUrl} alt={member.name} />}
                              <AvatarFallback className="text-sm font-medium">
                                {getInitials(member.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-sm font-semibold" data-testid={`text-member-name-${i}`}>{member.name}</p>
                                {member.linkedIn && (
                                  <a
                                    href={member.linkedIn}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-muted-foreground"
                                    data-testid={`link-member-linkedin-${i}`}
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground mb-1" data-testid={`text-member-role-${i}`}>{member.role}</p>
                              {member.experience && (
                                <p className="text-sm text-muted-foreground leading-relaxed mt-2" data-testid={`text-member-experience-${i}`}>
                                  {member.experience}
                                </p>
                              )}
                              {member.email && (
                                <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                                  <Mail className="w-3.5 h-3.5" />
                                  <a href={`mailto:${member.email}`} className="underline underline-offset-2" data-testid={`link-member-email-${i}`}>
                                    {member.email}
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-4 text-center" data-testid="text-no-team">
                    No team members listed yet.
                  </p>
                )}
              </TabsContent>

              {isFunding && <TabsContent value="funding" className="space-y-6" data-testid="tab-content-funding">
                <Card data-testid="card-funding-info">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <TrendingUp className="w-4 h-4" />
                      Funding Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    {targetRaise > 0 && (
                      <div data-testid="funding-progress">
                        <div className="flex items-end justify-between gap-2 mb-2 flex-wrap">
                          <p className="text-sm text-muted-foreground" data-testid="text-committed-of-target">
                            <span className="text-foreground font-semibold">{fmt(totalCommitted)}</span>
                            {" "}indicated of{" "}
                            <span className="font-medium">{fmt(targetRaise)}</span>
                            {" "}target
                          </p>
                          <span className="text-sm font-semibold" data-testid="text-progress-pct">{progressPct}%</span>
                        </div>
                        <Progress value={progressPct} className={`h-2 ${isThemed ? `${theme.progressBg} ${theme.progressFill}` : ""}`} data-testid="progress-funding" />
                        {room.commitmentDeadline && timeLeft && (
                          <div className="mt-4" data-testid="section-deadline-countdown">
                            {timeLeft.expired ? (
                              <div className="flex items-center gap-2 text-destructive">
                                <Clock className="w-4 h-4" />
                                <span className="text-sm font-medium">Commitment chiusi</span>
                              </div>
                            ) : (
                              <div>
                                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                                  <Clock className="w-4 h-4" />
                                  <span className="text-sm font-medium">Scadenza commitment</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {[
                                    { value: timeLeft.days, label: "giorni" },
                                    { value: timeLeft.hours, label: "ore" },
                                    { value: timeLeft.minutes, label: "min" },
                                    { value: timeLeft.seconds, label: "sec" },
                                  ].map((unit) => (
                                    <div key={unit.label} className="flex flex-col items-center bg-muted rounded-lg px-3 py-2 min-w-[60px]">
                                      <span className="text-lg font-bold tabular-nums">{String(unit.value).padStart(2, '0')}</span>
                                      <span className="text-xs text-muted-foreground">{unit.label}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {targetRaise > 0 && (
                        <div data-testid="funding-target">
                          <p className="text-xs text-muted-foreground">Target Amount</p>
                          <p className="text-sm font-semibold">{fmt(targetRaise)}</p>
                        </div>
                      )}
                      {totalCommitted > 0 && (
                        <div data-testid="funding-interest">
                          <p className="text-xs text-muted-foreground">Interest Amount</p>
                          <p className="text-sm font-semibold">{fmt(totalCommitted)}</p>
                        </div>
                      )}
                      {room.instrument && (
                        <div data-testid="funding-instrument">
                          <p className="text-xs text-muted-foreground">Instrument</p>
                          <p className="text-sm font-semibold">{room.instrument}</p>
                        </div>
                      )}
                      {room.valuation != null && room.valuation > 0 && (
                        <div data-testid="funding-valuation">
                          <p className="text-xs text-muted-foreground">
                            {room.valuationType === "post-money" ? "Post-Money Valuation" : "Pre-Money Valuation"}
                          </p>
                          <p className="text-sm font-semibold">{fmt(room.valuation)}</p>
                        </div>
                      )}
                      {(room.minTicket || room.maxTicket) && (
                        <div data-testid="funding-ticket-range">
                          <p className="text-xs text-muted-foreground">Ticket Range</p>
                          <p className="text-sm font-semibold">
                            {room.minTicket ? fmt(room.minTicket) : "N/A"}
                            {" – "}
                            {room.maxTicket ? fmt(room.maxTicket) : "N/A"}
                          </p>
                        </div>
                      )}
                      {capDiscount.cap && (
                        <div data-testid="funding-cap">
                          <p className="text-xs text-muted-foreground">Valuation Cap</p>
                          <p className="text-sm font-semibold">{fmt(capDiscount.cap)}</p>
                        </div>
                      )}
                      {capDiscount.discount && (
                        <div data-testid="funding-discount">
                          <p className="text-xs text-muted-foreground">Discount</p>
                          <p className="text-sm font-semibold">{capDiscount.discount}%</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {useOfFunds.length > 0 && (
                  <Card data-testid="card-use-of-funds">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                        <Target className="w-4 h-4" />
                        Use of Funds
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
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
                    </CardContent>
                  </Card>
                )}

                {room.showCommitments && (
                  <Card data-testid="section-commitments">
                    <CardHeader className="flex flex-row items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                        <HandCoins className="w-4 h-4" />
                        Investimenti
                        {room.totalCommitments != null && room.totalCommitments > 0 && (
                          <Badge variant="secondary" className="text-xs ml-1">{room.totalCommitments}</Badge>
                        )}
                      </CardTitle>
                      {room.status === "active" && commitConfirmDialog}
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
                                  <p className="text-sm font-medium truncate" data-testid={`text-investor-name-${c.id}`}>
                                    {c.investorName}
                                    {c.isOwnCommitment && <span className="text-xs text-primary ml-1">(tu)</span>}
                                  </p>
                                  <div className="flex items-center gap-2">
                                    {c.amount != null && (
                                      <span className="text-xs text-muted-foreground" data-testid={`text-commitment-amount-${c.id}`}>
                                        {fmt(c.amount)}
                                      </span>
                                    )}
                                    <span className="text-xs text-muted-foreground">
                                      {new Date(c.createdAt).toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" })} {new Date(c.createdAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {getCommitmentStatusBadge(c.status)}
                                {c.isOwnCommitment && c.cancellationToken && room.allowCommitmentSelfManage && (
                                  <div className="flex items-center gap-1">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setModifyToken(c.cancellationToken!);
                                        setModifyStatus(c.status);
                                        setModifyAmount("");
                                        setModifyDialogOpen(true);
                                      }}
                                      data-testid={`button-modify-own-${c.id}`}
                                      title="Modifica importo"
                                    >
                                      <Pencil className="h-3.5 w-3.5 mr-1" />
                                      Modifica
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-destructive hover:text-destructive border-destructive/30"
                                      onClick={() => {
                                        setCancelToken(c.cancellationToken!);
                                        setCancelDialogOpen(true);
                                      }}
                                      data-testid={`button-cancel-own-${c.id}`}
                                      title="Cancella commitment"
                                    >
                                      <Ban className="h-3.5 w-3.5 mr-1" />
                                      Cancella
                                    </Button>
                                  </div>
                                )}
                              </div>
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
              </TabsContent>}

              {isMa && <TabsContent value="sale-info" className="space-y-6" data-testid="tab-content-sale-info">
                <Card data-testid="card-sale-details">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <Briefcase className="w-4 h-4" />
                      Dettagli della Vendita
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {room.askingPrice != null && room.askingPrice > 0 && (
                        <div data-testid="sale-asking-price">
                          <p className="text-xs text-muted-foreground">Prezzo Richiesto</p>
                          <p className="text-sm font-semibold">{fmt(room.askingPrice)}</p>
                        </div>
                      )}
                      {room.saleType && (
                        <div data-testid="sale-type">
                          <p className="text-xs text-muted-foreground">Tipo di Vendita</p>
                          <p className="text-sm font-semibold">{saleTypeLabels[room.saleType] || room.saleType}</p>
                        </div>
                      )}
                      {room.monthlyRevenue != null && room.monthlyRevenue > 0 && (
                        <div data-testid="sale-monthly-revenue">
                          <p className="text-xs text-muted-foreground">Ricavi Mensili</p>
                          <p className="text-sm font-semibold">{fmt(room.monthlyRevenue)}</p>
                        </div>
                      )}
                      {room.monthlyProfit != null && room.monthlyProfit > 0 && (
                        <div data-testid="sale-monthly-profit">
                          <p className="text-xs text-muted-foreground">Profitto Mensile</p>
                          <p className="text-sm font-semibold">{fmt(room.monthlyProfit)}</p>
                        </div>
                      )}
                      {room.revenueMultiple && (
                        <div data-testid="sale-revenue-multiple">
                          <p className="text-xs text-muted-foreground">Multiplo dei Ricavi</p>
                          <p className="text-sm font-semibold">{room.revenueMultiple}x</p>
                        </div>
                      )}
                      {room.employeeCount != null && room.employeeCount > 0 && (
                        <div data-testid="sale-employee-count">
                          <p className="text-xs text-muted-foreground">Dipendenti</p>
                          <p className="text-sm font-semibold">{room.employeeCount}</p>
                        </div>
                      )}
                      {room.foundedYear != null && room.foundedYear > 0 && (
                        <div data-testid="sale-founded-year">
                          <p className="text-xs text-muted-foreground">Anno di Fondazione</p>
                          <p className="text-sm font-semibold">{room.foundedYear}</p>
                        </div>
                      )}
                      {room.equityPercentage && (
                        <div data-testid="sale-equity-percentage">
                          <p className="text-xs text-muted-foreground">Quota in Vendita</p>
                          <p className="text-sm font-semibold">{room.equityPercentage}%</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {room.reasonForSale && (
                  <Card data-testid="card-reason-for-sale">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold">Motivo della Vendita</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground leading-relaxed">{room.reasonForSale}</p>
                    </CardContent>
                  </Card>
                )}

                {room.assets && (
                  <Card data-testid="card-assets">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold">Asset Inclusi</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {parsedAssets ? (
                        <ul className="list-disc list-inside space-y-1">
                          {parsedAssets.map((asset, i) => (
                            <li key={i} className="text-sm text-muted-foreground" data-testid={`text-asset-${i}`}>{asset}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted-foreground leading-relaxed">{room.assets}</p>
                      )}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>}

              <TabsContent value="documents" className="space-y-4" data-testid="tab-content-documents">
                <Card data-testid="section-documents">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <FolderOpen className="w-4 h-4" />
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
                          const isGated = doc.gated;
                          const docHref = doc.shareId ? `/d/${doc.shareId}?from=${encodeURIComponent(`/p/${room.customSlug || room.shareId}`)}` : "#";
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

                {(() => {
                  let parsedVideoLinks: {url: string; title?: string}[] = [];
                  try {
                    parsedVideoLinks = room.videoLinks ? JSON.parse(room.videoLinks) : [];
                    if (!Array.isArray(parsedVideoLinks)) parsedVideoLinks = [];
                  } catch { parsedVideoLinks = []; }
                  return parsedVideoLinks.length > 0 ? (
                    <Card data-testid="section-video-links">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                          <Youtube className="w-4 h-4 text-red-600" />
                          Video
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          {parsedVideoLinks.map((link, index) => {
                            let displayTitle = link.title;
                            if (!displayTitle) {
                              try {
                                const u = new URL(link.url);
                                if (u.hostname.includes("youtube.com")) {
                                  const videoId = u.searchParams.get("v");
                                  displayTitle = videoId ? `YouTube Video (${videoId})` : "Video YouTube";
                                } else if (u.hostname.includes("youtu.be")) {
                                  const videoId = u.pathname.slice(1);
                                  displayTitle = videoId ? `YouTube Video (${videoId})` : "Video YouTube";
                                } else {
                                  displayTitle = "Video YouTube";
                                }
                              } catch {
                                displayTitle = "Video YouTube";
                              }
                            }
                            return (
                              <a
                                key={index}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                data-testid={`link-video-${index}`}
                              >
                                <div className="flex items-center gap-3 rounded-md border p-3 hover-elevate cursor-pointer">
                                  <div className="w-9 h-9 rounded-md bg-red-50 dark:bg-red-950/30 flex items-center justify-center shrink-0">
                                    <Youtube className="w-4 h-4 text-red-600" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium truncate" data-testid={`text-video-title-${index}`}>
                                      {displayTitle}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate">{link.url}</p>
                                  </div>
                                  <ExternalLink className="w-4 h-4 text-muted-foreground shrink-0" />
                                </div>
                              </a>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  ) : null;
                })()}

                {(() => {
                  let parsedGallery: {url: string; caption?: string}[] = [];
                  try {
                    parsedGallery = room.galleryImages ? JSON.parse(room.galleryImages) : [];
                    if (!Array.isArray(parsedGallery)) parsedGallery = [];
                  } catch { parsedGallery = []; }
                  return parsedGallery.length > 0 ? (
                    <Card data-testid="section-gallery-images">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                          <ImageIcon className="w-4 h-4 text-blue-600" />
                          Gallery
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 gap-3">
                          {parsedGallery.map((img, index) => (
                            <div key={index} className="rounded-lg border overflow-hidden" data-testid={`gallery-view-image-${index}`}>
                              <img
                                src={img.url}
                                alt={img.caption || `Immagine ${index + 1}`}
                                className="w-full h-40 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                onClick={() => window.open(img.url, "_blank")}
                              />
                              {img.caption && (
                                <p className="text-xs text-muted-foreground p-2 text-center">{img.caption}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ) : null;
                })()}
              </TabsContent>
            </Tabs>
          </div>

          <aside className="w-[300px] shrink-0 hidden lg:block" data-testid="sidebar">
            <div className="sticky top-6 z-50 space-y-4">
              <Card className={isThemed ? `${theme.cardBg} ${theme.cardBorder}` : ""} data-testid="sidebar-company-card">
                <CardHeader className="pb-3">
                  <CardTitle className={`text-sm font-semibold flex items-center gap-1.5 ${isThemed ? theme.text : ""}`}>
                    <Building2 className="w-4 h-4" />
                    Company
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {isFunding && (room.targetRaise || room.minTicket || room.maxTicket) && (
                    <div data-testid="sidebar-capital-seeking">
                      <p className="text-xs text-muted-foreground mb-0.5">Capital Seeking</p>
                      <p className="text-sm font-semibold">
                        {room.targetRaise
                          ? fmt(room.targetRaise)
                          : `${room.minTicket ? fmt(room.minTicket) : "N/A"} – ${room.maxTicket ? fmt(room.maxTicket) : "N/A"}`
                        }
                      </p>
                    </div>
                  )}
                  {isFunding && room.valuation != null && room.valuation > 0 && (
                    <div data-testid="sidebar-valuation">
                      <p className="text-xs text-muted-foreground mb-0.5">
                        {room.valuationType === "post-money" ? "Post-Money Valuation" : "Pre-Money Valuation"}
                      </p>
                      <p className="text-sm font-semibold">{fmt(room.valuation)}</p>
                    </div>
                  )}
                  {isMa && room.askingPrice != null && room.askingPrice > 0 && (
                    <div data-testid="sidebar-asking-price">
                      <p className="text-xs text-muted-foreground mb-0.5">Prezzo Richiesto</p>
                      <p className="text-sm font-semibold">{fmt(room.askingPrice)}</p>
                    </div>
                  )}
                  {isMa && room.saleType && (
                    <div data-testid="sidebar-sale-type">
                      <p className="text-xs text-muted-foreground mb-0.5">Tipo di Vendita</p>
                      <p className="text-sm font-semibold">{saleTypeLabels[room.saleType] || room.saleType}</p>
                    </div>
                  )}
                  {isMa && room.monthlyRevenue != null && room.monthlyRevenue > 0 && (
                    <div data-testid="sidebar-monthly-revenue">
                      <p className="text-xs text-muted-foreground mb-0.5">Ricavi Mensili</p>
                      <p className="text-sm font-semibold">{fmt(room.monthlyRevenue)}</p>
                    </div>
                  )}
                  {isMa && room.equityPercentage && (
                    <div data-testid="sidebar-equity-percentage">
                      <p className="text-xs text-muted-foreground mb-0.5">Quota in Vendita</p>
                      <p className="text-sm font-semibold">{room.equityPercentage}%</p>
                    </div>
                  )}
                  <div data-testid="sidebar-currency">
                    <p className="text-xs text-muted-foreground mb-0.5">Currency</p>
                    <p className="text-sm font-semibold">{curr}</p>
                  </div>
                  {(() => {
                    let contacts: { firstName?: string; lastName?: string; email?: string; phone?: string }[] = [];
                    if (room.primaryContacts) {
                      try { contacts = JSON.parse(room.primaryContacts); } catch {}
                    }
                    if (Array.isArray(contacts) && contacts.length > 0) {
                      return (
                        <>
                          <Separator />
                          <div data-testid="sidebar-contacts">
                            <p className="text-xs text-muted-foreground mb-2">Contatti</p>
                            <div className="space-y-3">
                              {contacts.map((c, i) => (
                                <div key={i} data-testid={`sidebar-contact-${i}`}>
                                  <p className="text-sm font-medium">{[c.firstName, c.lastName].filter(Boolean).join(" ")}</p>
                                  {c.email && (
                                    <a href={`mailto:${c.email}`} className="text-sm text-primary hover:underline flex items-center gap-1 mt-0.5" data-testid={`sidebar-contact-email-${i}`}>
                                      <Mail className="w-3.5 h-3.5" />
                                      {c.email}
                                    </a>
                                  )}
                                  {c.phone && (
                                    <a href={`tel:${c.phone}`} className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5" data-testid={`sidebar-contact-phone-${i}`}>
                                      <Phone className="w-3.5 h-3.5" />
                                      {c.phone}
                                    </a>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </>
                      );
                    }
                    return null;
                  })()}
                </CardContent>
              </Card>

              {isFunding && room.status === "active" && commitConfirmDialog}

              {isMa && room.status === "active" && room.acceptsOffers && (
                <div className="flex justify-center">
                  <Button
                    className="w-full"
                    onClick={() => setShowOfferDialog(true)}
                    data-testid="button-make-offer"
                  >
                    <Handshake className="h-4 w-4 mr-2" />
                    Fai una Proposta
                  </Button>
                </div>
              )}

              <div className="text-center pt-2">
                <Link href="/">
                  <Button variant="ghost" size="sm" data-testid="link-back-home">
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Back to FoolShare
                  </Button>
                </Link>
              </div>
            </div>
          </aside>
        </div>

        <div className="lg:hidden mt-6">
          <Card data-testid="mobile-company-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Building2 className="w-4 h-4" />
                Company
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isFunding && (room.targetRaise || room.minTicket || room.maxTicket) && (
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Capital Seeking</p>
                  <p className="text-sm font-semibold">
                    {room.targetRaise
                      ? fmt(room.targetRaise)
                      : `${room.minTicket ? fmt(room.minTicket) : "N/A"} – ${room.maxTicket ? fmt(room.maxTicket) : "N/A"}`
                    }
                  </p>
                </div>
              )}
              {isFunding && room.valuation != null && room.valuation > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">
                    {room.valuationType === "post-money" ? "Post-Money Valuation" : "Pre-Money Valuation"}
                  </p>
                  <p className="text-sm font-semibold">{fmt(room.valuation)}</p>
                </div>
              )}
              {isMa && room.askingPrice != null && room.askingPrice > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Prezzo Richiesto</p>
                  <p className="text-sm font-semibold">{fmt(room.askingPrice)}</p>
                </div>
              )}
              {isMa && room.saleType && (
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Tipo di Vendita</p>
                  <p className="text-sm font-semibold">{saleTypeLabels[room.saleType] || room.saleType}</p>
                </div>
              )}
              {isMa && room.monthlyRevenue != null && room.monthlyRevenue > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">Ricavi Mensili</p>
                  <p className="text-sm font-semibold">{fmt(room.monthlyRevenue)}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Currency</p>
                <p className="text-sm font-semibold">{curr}</p>
              </div>
              {(() => {
                let contacts: { firstName?: string; lastName?: string; email?: string; phone?: string }[] = [];
                if (room.primaryContacts) {
                  try { contacts = JSON.parse(room.primaryContacts); } catch {}
                }
                if (Array.isArray(contacts) && contacts.length > 0) {
                  return (
                    <>
                      <Separator />
                      <div data-testid="sidebar-contacts-mobile">
                        <p className="text-xs text-muted-foreground mb-2">Contatti</p>
                        <div className="space-y-3">
                          {contacts.map((c, i) => (
                            <div key={i}>
                              <p className="text-sm font-medium">{[c.firstName, c.lastName].filter(Boolean).join(" ")}</p>
                              {c.email && (
                                <a href={`mailto:${c.email}`} className="text-sm text-primary hover:underline flex items-center gap-1 mt-0.5">
                                  <Mail className="w-3.5 h-3.5" />
                                  {c.email}
                                </a>
                              )}
                              {c.phone && (
                                <a href={`tel:${c.phone}`} className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                                  <Phone className="w-3.5 h-3.5" />
                                  {c.phone}
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  );
                }
                return null;
              })()}
            </CardContent>
          </Card>
          {isMa && room.status === "active" && room.acceptsOffers && (
            <div className="mt-4 flex justify-center">
              <Button
                className="w-full"
                onClick={() => setShowOfferDialog(true)}
                data-testid="button-make-offer-mobile"
              >
                <Handshake className="h-4 w-4 mr-2" />
                Fai una Proposta
              </Button>
            </div>
          )}
          <div className="mt-4 text-center">
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="link-back-home-mobile">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back to FoolShare
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <Dialog open={showOfferDialog} onOpenChange={setShowOfferDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Fai una Proposta di Acquisto</DialogTitle>
            <DialogDescription>
              Invia la tua proposta per questo progetto. Il venditore la esaminerà e ti contatterà.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="offer-name">Nome e Cognome *</Label>
              <Input
                id="offer-name"
                value={offerBuyerName}
                onChange={(e) => setOfferBuyerName(e.target.value)}
                placeholder="Mario Rossi"
                data-testid="input-offer-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="offer-email">Email *</Label>
              <Input
                id="offer-email"
                type="email"
                value={offerBuyerEmail}
                onChange={(e) => setOfferBuyerEmail(e.target.value)}
                placeholder="mario@esempio.it"
                data-testid="input-offer-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="offer-amount">Offerta (EUR) *</Label>
              <Input
                id="offer-amount"
                type="text"
                inputMode="decimal"
                value={offerAmount}
                onChange={handleEurChange(setOfferAmount)}
                placeholder="es. 500.000"
                data-testid="input-offer-amount"
              />
              {room?.askingPrice && (
                <p className="text-xs text-muted-foreground">
                  Prezzo richiesto: {formatCurrency(room.askingPrice, room?.currency || "EUR")}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="offer-note">Note (opzionale)</Label>
              <Textarea
                id="offer-note"
                value={offerNote}
                onChange={(e) => setOfferNote(e.target.value)}
                placeholder="Aggiungi eventuali note o condizioni..."
                rows={3}
                data-testid="input-offer-note"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowOfferDialog(false)} data-testid="button-cancel-offer">
              Annulla
            </Button>
            <Button
              onClick={() => offerMutation.mutate()}
              disabled={offerMutation.isPending || !offerBuyerName.trim() || !offerBuyerEmail.trim() || !offerAmount.trim()}
              data-testid="button-submit-offer"
            >
              {offerMutation.isPending ? "Invio..." : "Invia Proposta"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
