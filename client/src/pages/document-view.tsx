import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { FileText, Download, ArrowLeft, Copy, Eye, Shield, Lock, Mail, PenTool, LogIn, UserPlus, ShieldX, Send, CheckCircle, Info, ScrollText, ZoomIn, ZoomOut, Maximize, Minimize, ChevronLeft, ChevronRight, X, Printer } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { SignatureModal } from "@/components/SignatureModal";
import { useAuth } from "@/hooks/use-auth";
import type { Document, DocumentField } from "@shared/schema";
import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).href;

function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function FieldInput({
  field,
  value,
  onChange,
  color,
}: {
  field: DocumentField;
  value: any;
  onChange: (val: any) => void;
  color: string;
}) {
  const baseStyle = {
    borderColor: color,
    backgroundColor: `${color}08`,
  };

  switch (field.type) {
    case "checkbox":
      return (
        <label
          className="flex items-center gap-2 h-full px-1 rounded border cursor-pointer"
          style={baseStyle}
        >
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
            className="rounded"
            data-testid={`input-field-${field.id}`}
          />
          <span className="text-xs truncate">{field.label}</span>
        </label>
      );
    case "textarea":
      return (
        <div className="h-full">
          <textarea
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.label + (field.required ? " *" : "")}
            className="w-full h-full text-xs p-1 rounded border resize-none bg-transparent focus:outline-none focus:ring-1"
            style={{ ...baseStyle, outlineColor: color }}
            data-testid={`input-field-${field.id}`}
          />
        </div>
      );
    case "signature":
      return (
        <div
          className="h-full rounded border flex items-center justify-center cursor-pointer"
          style={baseStyle}
          onClick={() => {
            const name = prompt("Inserisci la tua firma (nome completo):");
            if (name) onChange(name);
          }}
          data-testid={`input-field-${field.id}`}
        >
          {value ? (
            <span className="text-sm italic font-serif">{value}</span>
          ) : (
            <span className="text-xs text-muted-foreground">{field.label + (field.required ? " *" : "")}</span>
          )}
        </div>
      );
    case "date":
      return (
        <input
          type="date"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-full text-xs px-1 rounded border bg-transparent focus:outline-none focus:ring-1"
          style={{ ...baseStyle, outlineColor: color }}
          data-testid={`input-field-${field.id}`}
        />
      );
    default:
      return (
        <input
          type={field.type === "email" ? "email" : "text"}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.label + (field.required ? " *" : "")}
          className="w-full h-full text-xs px-2 rounded border bg-transparent focus:outline-none focus:ring-1"
          style={{ ...baseStyle, outlineColor: color }}
          data-testid={`input-field-${field.id}`}
        />
      );
  }
}

function PdfWithFields({
  pdfUrl,
  fields,
  formValues,
  onValueChange,
}: {
  pdfUrl: string;
  fields: DocumentField[];
  formValues: Record<string, any>;
  onValueChange: (fieldId: string, value: any) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<{ canvas: HTMLCanvasElement; width: number; height: number }[]>([]);

  useEffect(() => {
    let cancelled = false;
    const loadPdf = async () => {
      try {
        const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
        const rendered: typeof pages = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = window.document.createElement("canvas");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext("2d")!;
          await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
          rendered.push({ canvas, width: viewport.width, height: viewport.height });
        }
        if (!cancelled) setPages(rendered);
      } catch (e) {
        console.error("PDF load error:", e);
      }
    };
    loadPdf();
    return () => { cancelled = true; };
  }, [pdfUrl]);

  const fieldColors: Record<string, string> = {
    text: "#3b82f6",
    email: "#10b981",
    date: "#f59e0b",
    signature: "#8b5cf6",
    checkbox: "#ef4444",
    textarea: "#06b6d4",
  };

  return (
    <div ref={containerRef} className="flex-1 overflow-auto bg-muted/30 p-4">
      <div className="max-w-3xl mx-auto space-y-4">
        {pages.map((pg, pageIdx) => {
          const pageNum = pageIdx + 1;
          const pageFields = fields.filter((f) => f.page === pageNum);
          return (
            <div key={pageIdx} className="relative bg-white shadow-sm rounded-md overflow-hidden" style={{ aspectRatio: `${pg.width}/${pg.height}` }}>
              <canvas
                ref={(el) => {
                  if (el && el !== pg.canvas) {
                    const parent = el.parentElement;
                    if (parent) parent.replaceChild(pg.canvas, el);
                  }
                }}
                className="w-full h-full block"
                style={{ display: "block", width: "100%", height: "100%" }}
              />
              {pageFields.map((field) => (
                <div
                  key={field.id}
                  className="absolute"
                  style={{
                    left: `${field.x}%`,
                    top: `${field.y}%`,
                    width: `${field.width}%`,
                    height: `${field.height}%`,
                  }}
                  data-testid={`field-input-${field.id}`}
                >
                  <FieldInput
                    field={field}
                    value={formValues[field.id]}
                    onChange={(val) => onValueChange(field.id, val)}
                    color={fieldColors[field.type] || "#3b82f6"}
                  />
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const pdfDocCache = new Map<string, any>();
const pdfDocLoadingPromises = new Map<string, Promise<any>>();
const pdfDataCache = new Map<string, ArrayBuffer>();
const thumbCache = new Map<string, { thumbs: string[]; aspects: number[]; numPages: number }>();
const pageRenderCache = new Map<string, string>();

function getPdfDocument(pdfUrl: string): Promise<any> {
  const cached = pdfDocCache.get(pdfUrl);
  if (cached) return Promise.resolve(cached);

  const existing = pdfDocLoadingPromises.get(pdfUrl);
  if (existing) return existing;

  const promise = (async () => {
    let data = pdfDataCache.get(pdfUrl);
    if (!data) {
      const resp = await fetch(pdfUrl);
      if (!resp.ok) throw new Error(`Failed to fetch PDF: ${resp.status}`);
      data = await resp.arrayBuffer();
      pdfDataCache.set(pdfUrl, data);
    }
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(data) }).promise;
    pdfDocCache.set(pdfUrl, pdf);
    pdfDocLoadingPromises.delete(pdfUrl);
    return pdf;
  })();
  pdfDocLoadingPromises.set(pdfUrl, promise);
  return promise;
}

function renderPageHiRes(pdfUrl: string, pageNum: number): Promise<string> {
  const cacheKey = `${pdfUrl}__p${pageNum}`;
  const cached = pageRenderCache.get(cacheKey);
  if (cached) return Promise.resolve(cached);

  return getPdfDocument(pdfUrl).then(async (pdf) => {
    const page = await pdf.getPage(pageNum);
    const dpr = window.devicePixelRatio || 1;
    const vp = page.getViewport({ scale: 1.5 * dpr });
    const canvas = window.document.createElement("canvas");
    canvas.width = vp.width;
    canvas.height = vp.height;
    await page.render({ canvasContext: canvas.getContext("2d")!, viewport: vp, canvas } as any).promise;
    const src = canvas.toDataURL("image/jpeg", 0.88);
    pageRenderCache.set(cacheKey, src);
    return src;
  });
}

function ResponsivePdfViewer({ pdfUrl, allowCopying }: { pdfUrl: string; allowCopying: boolean }) {
  const mainRef = useRef<HTMLDivElement>(null);
  const thumbSidebarRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [aspects, setAspects] = useState<number[]>([]);
  const [numPages, setNumPages] = useState(0);
  const [mainImages, setMainImages] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState(0);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [zoom, setZoom] = useState(100);
  const [fullscreen, setFullscreen] = useState(false);
  const [fsPage, setFsPage] = useState(0);
  const renderingRef = useRef<Set<number>>(new Set());
  const ZOOM_STEPS = [50, 75, 100, 125, 150, 200];

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const cached = thumbCache.get(pdfUrl);
    if (cached) {
      setThumbs(cached.thumbs);
      setAspects(cached.aspects);
      setNumPages(cached.numPages);
      setLoading(false);
      return;
    }

    const loadThumbs = async () => {
      try {
        const pdf = await getPdfDocument(pdfUrl);
        const thumbResults: string[] = [];
        const aspectResults: number[] = [];
        const dpr = window.devicePixelRatio || 1;

        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const unscaledVp = page.getViewport({ scale: 1 });
          aspectResults.push(unscaledVp.width / unscaledVp.height);

          const thumbScale = 0.25 * dpr;
          const thumbVp = page.getViewport({ scale: thumbScale });
          const canvas = window.document.createElement("canvas");
          canvas.width = thumbVp.width;
          canvas.height = thumbVp.height;
          await page.render({ canvasContext: canvas.getContext("2d")!, viewport: thumbVp, canvas } as any).promise;
          thumbResults.push(canvas.toDataURL("image/jpeg", 0.6));
        }
        if (!cancelled) {
          thumbCache.set(pdfUrl, { thumbs: thumbResults, aspects: aspectResults, numPages: pdf.numPages });
          setThumbs(thumbResults);
          setAspects(aspectResults);
          setNumPages(pdf.numPages);
          setLoading(false);
        }
      } catch (e) {
        console.error("PDF thumb error:", e);
        if (!cancelled) setLoading(false);
      }
    };
    loadThumbs();
    return () => { cancelled = true; };
  }, [pdfUrl]);

  const loadVisiblePages = useCallback(() => {
    const container = mainRef.current;
    if (!container || numPages === 0) return;
    const containerRect = container.getBoundingClientRect();
    const buffer = containerRect.height;

    pageRefs.current.forEach((ref, idx) => {
      if (!ref) return;
      const rect = ref.getBoundingClientRect();
      const inRange = rect.bottom >= containerRect.top - buffer && rect.top <= containerRect.bottom + buffer;
      if (inRange && !mainImages[idx] && !renderingRef.current.has(idx)) {
        renderingRef.current.add(idx);
        renderPageHiRes(pdfUrl, idx + 1).then((src) => {
          setMainImages((prev) => ({ ...prev, [idx]: src }));
          renderingRef.current.delete(idx);
        });
      }
    });
  }, [numPages, pdfUrl, mainImages]);

  useEffect(() => {
    if (numPages === 0) return;
    const timer = setTimeout(loadVisiblePages, 100);
    return () => clearTimeout(timer);
  }, [numPages, loadVisiblePages]);

  useEffect(() => {
    const el = mainRef.current;
    if (!el || numPages === 0) return;
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const containerRect = el.getBoundingClientRect();
        const midY = containerRect.top + containerRect.height / 3;
        let closest = 0;
        let closestDist = Infinity;
        pageRefs.current.forEach((ref, idx) => {
          if (ref) {
            const rect = ref.getBoundingClientRect();
            const dist = Math.abs(rect.top - midY);
            if (dist < closestDist) { closestDist = dist; closest = idx; }
          }
        });
        setActivePage(closest);
        loadVisiblePages();
        ticking = false;
      });
    };
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleScroll);
  }, [numPages, loadVisiblePages]);

  useEffect(() => {
    if (!fullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
      if (e.key === "ArrowRight" || e.key === "ArrowDown") setFsPage((p) => Math.min(p + 1, numPages - 1));
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") setFsPage((p) => Math.max(p - 1, 0));
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [fullscreen, numPages]);

  useEffect(() => {
    if (fullscreen && !mainImages[fsPage] && !renderingRef.current.has(fsPage)) {
      renderingRef.current.add(fsPage);
      renderPageHiRes(pdfUrl, fsPage + 1).then((src) => {
        setMainImages((prev) => ({ ...prev, [fsPage]: src }));
        renderingRef.current.delete(fsPage);
      });
    }
  }, [fullscreen, fsPage, pdfUrl, mainImages]);

  const scrollToPage = (idx: number) => {
    const ref = pageRefs.current[idx];
    if (ref) {
      ref.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const zoomIn = () => {
    const next = ZOOM_STEPS.find((s) => s > zoom);
    if (next) setZoom(next);
  };
  const zoomOut = () => {
    const prev = [...ZOOM_STEPS].reverse().find((s) => s < zoom);
    if (prev) setZoom(prev);
  };

  const enterFullscreen = (pageIdx?: number) => {
    setFsPage(pageIdx !== undefined ? pageIdx : activePage);
    setFullscreen(true);
  };

  if (fullscreen && numPages > 0) {
    const imgSrc = mainImages[fsPage] || thumbs[fsPage];
    return (
      <div className="fixed inset-0 z-50 bg-black flex flex-col" data-testid="pdf-fullscreen">
        <div className="flex items-center justify-between px-4 py-2 bg-black/80 text-white flex-shrink-0">
          <span className="text-sm font-medium">{fsPage + 1} / {numPages}</span>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" onClick={() => setFsPage(Math.max(0, fsPage - 1))} disabled={fsPage === 0} className="text-white hover:bg-white/20" data-testid="fullscreen-prev">
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => setFsPage(Math.min(numPages - 1, fsPage + 1))} disabled={fsPage === numPages - 1} className="text-white hover:bg-white/20" data-testid="fullscreen-next">
              <ChevronRight className="w-5 h-5" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => setFullscreen(false)} className="text-white hover:bg-white/20" data-testid="fullscreen-close">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center overflow-hidden p-4">
          <img
            src={imgSrc}
            alt={`Pagina ${fsPage + 1}`}
            className="max-w-full max-h-full object-contain"
            draggable={false}
            data-testid="fullscreen-image"
          />
        </div>
        {!allowCopying && (
          <div className="absolute inset-0 z-10" style={{ userSelect: "none", cursor: "default" }} onMouseDown={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()} />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-1 overflow-hidden" data-testid="responsive-pdf-viewer">
      {!loading && numPages > 1 && (
        <aside
          ref={thumbSidebarRef}
          className="hidden md:block w-[180px] flex-shrink-0 border-r bg-muted/50"
          style={{ overflowY: "auto", overscrollBehavior: "contain" }}
          data-testid="pdf-thumbnail-sidebar"
        >
          <div className="p-3 flex flex-col gap-2">
            {thumbs.map((src, idx) => {
              const isActive = activePage === idx;
              return (
                <button
                  key={idx}
                  ref={(el) => { thumbRefs.current[idx] = el; }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActivePage(idx);
                    scrollToPage(idx);
                  }}
                  className={`relative rounded-md overflow-hidden flex-shrink-0 border-2 transition-all cursor-pointer ${isActive ? "border-primary ring-2 ring-primary/30 shadow-md" : "border-transparent hover:border-muted-foreground/30"}`}
                  data-testid={`thumb-page-${idx}`}
                >
                  <img src={src} alt={`Pagina ${idx + 1}`} className="w-full h-auto block pointer-events-none" draggable={false} />
                  <span className={`absolute bottom-1 right-1 text-[10px] rounded px-1 pointer-events-none ${isActive ? "bg-primary text-primary-foreground" : "bg-black/60 text-white"}`}>{idx + 1}</span>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        {!loading && numPages > 0 && (
          <div className="flex items-center justify-center gap-2 px-3 py-2 border-b bg-background flex-shrink-0 z-20 relative" data-testid="pdf-toolbar">
            <Button size="icon" variant="ghost" onClick={zoomOut} disabled={zoom <= ZOOM_STEPS[0]} data-testid="btn-zoom-out">
              <ZoomOut className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium min-w-[3.5rem] text-center" data-testid="text-zoom-level">{zoom}%</span>
            <Button size="icon" variant="ghost" onClick={zoomIn} disabled={zoom >= ZOOM_STEPS[ZOOM_STEPS.length - 1]} data-testid="btn-zoom-in">
              <ZoomIn className="w-4 h-4" />
            </Button>
            <Separator orientation="vertical" className="h-5 mx-1" />
            <Button size="icon" variant="ghost" onClick={() => enterFullscreen()} data-testid="btn-fullscreen">
              <Maximize className="w-4 h-4" />
            </Button>
            <span className="text-xs text-muted-foreground ml-2">{activePage + 1} / {numPages}</span>
          </div>
        )}

        <div
          ref={mainRef}
          className="flex-1 overflow-auto bg-muted/30 p-4"
          style={{ overscrollBehavior: "contain", ...(allowCopying ? {} : { userSelect: "none", WebkitUserSelect: "none" }) }}
          onContextMenu={allowCopying ? undefined : (e) => e.preventDefault()}
        >
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Skeleton className="w-full max-w-md h-[60vh] rounded-md" />
            </div>
          )}
          <div className="flex flex-col items-center gap-4 mx-auto" style={{ maxWidth: `${Math.round(896 * zoom / 100)}px` }}>
            {Array.from({ length: numPages }).map((_, idx) => {
              const aspect = aspects[idx] || (16 / 9);
              const imgSrc = mainImages[idx];
              return (
                <div
                  key={idx}
                  ref={(el) => { pageRefs.current[idx] = el; }}
                  className="w-full cursor-pointer"
                  onDoubleClick={() => enterFullscreen(idx)}
                >
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={`Pagina ${idx + 1}`}
                      className="w-full h-auto bg-white shadow-sm rounded-md block"
                      draggable={false}
                      data-testid={`pdf-page-${idx}`}
                    />
                  ) : (
                    <div
                      className="w-full bg-muted/60 rounded-md flex items-center justify-center"
                      style={{ aspectRatio: `${aspect}` }}
                      data-testid={`pdf-page-placeholder-${idx}`}
                    >
                      <div className="animate-pulse text-muted-foreground text-sm">Caricamento pagina {idx + 1}...</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DocumentViewPage() {
  usePageMeta("Visualizza Documento | FoolShare", "Visualizza il documento condiviso in modo sicuro.");
  const [match, params] = useRoute("/d/:shareId");
  const shareId = params?.shareId;
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading: authLoading, loginMutation, registerMutation } = useAuth();
  const isOwnerPreview = new URLSearchParams(window.location.search).get("ownerPreview") === "true";
  const [ndaAccepted, setNdaAccepted] = useState(false);
  const [ndaToken, setNdaToken] = useState<string | null>(null);
  const [ndaName, setNdaName] = useState("");
  const [ndaEmail, setNdaEmail] = useState("");
  const [ndaPhone, setNdaPhone] = useState("");
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [signatureModalOpen, setSignatureModalOpen] = useState(false);
  const [signerEmail, setSignerEmail] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regFirstName, setRegFirstName] = useState("");
  const [regLastName, setRegLastName] = useState("");
  const [limitedAccessDenied, setLimitedAccessDenied] = useState(false);
  const [limitedCheckDone, setLimitedCheckDone] = useState(false);

  const handleOverlayWheel = useCallback((e: React.WheelEvent) => {
    try {
      iframeRef.current?.contentWindow?.scrollBy(0, e.deltaY);
    } catch {
    }
  }, []);

  const { data: document, isLoading, error } = useQuery<Document>({
    queryKey: ["/api/documents/share", shareId],
    queryFn: async () => {
      const res = await fetch(`/api/documents/share/${shareId}`);
      if (!res.ok) {
        throw new Error("Document not found");
      }
      return res.json();
    },
    enabled: !!shareId,
  });

  const { data: fields } = useQuery<DocumentField[]>({
    queryKey: ["/api/documents/share", shareId, "fields", accessToken],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (accessToken) params.set("accessToken", accessToken);
      const url = `/api/documents/share/${shareId}/fields${params.toString() ? `?${params.toString()}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!shareId,
  });

  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitterName, setSubmitterName] = useState("");
  const [submitterEmail, setSubmitterEmail] = useState("");

  const submitFieldsMutation = useMutation({
    mutationFn: async () => {
      const params = new URLSearchParams();
      if (accessToken) params.set("accessToken", accessToken);
      const url = `/api/documents/share/${shareId}/submit${params.toString() ? `?${params.toString()}` : ""}`;
      const res = await apiRequest("POST", url, {
        submitterName: submitterName || undefined,
        submitterEmail: submitterEmail || undefined,
        data: formValues,
      });
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: "Modulo inviato con successo" });
    },
    onError: (error: any) => {
      toast({ title: "Errore", description: error.message || "Invio non riuscito", variant: "destructive" });
    },
  });

  const acceptNdaMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/documents/accept-nda/${shareId}`, {
        name: ndaName,
        email: ndaEmail,
        phone: ndaPhone,
      });
      return res.json();
    },
    onSuccess: (data) => {
      setNdaToken(data.token);
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Impossibile accettare i termini",
        variant: "destructive",
      });
    },
  });

  const verifyPasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/documents/verify-password/${shareId}`, { password });
      return res.json();
    },
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      toast({ title: "Accesso concesso" });
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Password non valida",
        variant: "destructive",
      });
    },
  });

  const verifyEmailMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/documents/verify-email/${shareId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        const err: any = new Error(data.message || "Verification failed");
        err.errorType = data.error;
        err.email = data.email;
        throw err;
      }
      return data;
    },
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      setLimitedAccessDenied(false);
      setLimitedCheckDone(true);
    },
    onError: (error: any) => {
      setLimitedCheckDone(true);
      if (error.errorType === "email_not_allowed") {
        setLimitedAccessDenied(true);
      } else if (error.errorType === "auth_required") {
        setLimitedAccessDenied(false);
      }
    },
  });

  useEffect(() => {
    if (
      document?.visibility === "limited" &&
      !accessToken &&
      isAuthenticated &&
      !authLoading &&
      shareId &&
      !verifyEmailMutation.isPending &&
      !limitedCheckDone
    ) {
      verifyEmailMutation.mutate();
    }
  }, [document?.visibility, isAuthenticated, authLoading, shareId, accessToken, limitedCheckDone]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: "Link copiato" });
  };

  const handleDownload = () => {
    if (document && document.allowDownload) {
      let url = `/api/documents/download/${shareId}`;
      const params = new URLSearchParams();
      if (accessToken) params.set("accessToken", accessToken);
      if (ndaToken) params.set("token", ndaToken);
      if (signerEmail) params.set("signerEmail", signerEmail);
      if (params.toString()) url += `?${params.toString()}`;
      window.open(url, "_blank");
    }
  };

  const handlePrint = () => {
    if (document && document.allowPrint) {
      window.print();
    }
  };

  const handleAcceptNda = () => {
    if (ndaAccepted && ndaName.trim() && ndaEmail.trim() && ndaPhone.trim()) {
      acceptNdaMutation.mutate();
    }
  };

  useEffect(() => {
    if (document && !document.allowCopying) {
      const handleContextMenu = (e: MouseEvent) => e.preventDefault();
      const handleCopyKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "c") {
          e.preventDefault();
        }
      };
      const handleSelectStart = (e: Event) => e.preventDefault();
      const handleDragStart = (e: Event) => e.preventDefault();
      const style = window.document.createElement("style");
      style.textContent = "body { user-select: none !important; -webkit-user-select: none !important; }";
      window.document.head.appendChild(style);
      window.addEventListener("contextmenu", handleContextMenu);
      window.addEventListener("keydown", handleCopyKeyDown);
      window.addEventListener("selectstart", handleSelectStart);
      window.addEventListener("dragstart", handleDragStart);
      return () => {
        window.removeEventListener("contextmenu", handleContextMenu);
        window.removeEventListener("keydown", handleCopyKeyDown);
        window.removeEventListener("selectstart", handleSelectStart);
        window.removeEventListener("dragstart", handleDragStart);
        if (style.parentNode) style.parentNode.removeChild(style);
      };
    }
  }, [document?.allowCopying]);

  useEffect(() => {
    if (document && !document.allowPrint) {
      const handlePrintKeyDown = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "p") {
          e.preventDefault();
        }
      };
      const handleBeforePrint = (e: Event) => {
        e.preventDefault();
      };
      const style = window.document.createElement("style");
      style.textContent = "@media print { body { display: none !important; } }";
      window.document.head.appendChild(style);
      window.addEventListener("keydown", handlePrintKeyDown);
      window.addEventListener("beforeprint", handleBeforePrint);
      return () => {
        window.removeEventListener("keydown", handlePrintKeyDown);
        window.removeEventListener("beforeprint", handleBeforePrint);
        if (style.parentNode) style.parentNode.removeChild(style);
      };
    }
  }, [document?.allowPrint]);

  if (!match) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        </header>
        <div className="flex items-center justify-center h-[calc(100vh-3.5rem)]">
          <Skeleton className="w-full max-w-4xl h-[80vh] mx-4" />
        </div>
      </div>
    );
  }

  if (error || !document) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center px-4">
          <div className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto mb-4">
            <FileText className="w-5 h-5 text-muted-foreground" />
          </div>
          <h1 className="text-lg font-medium mb-2">Document not found</h1>
          <p className="text-sm text-muted-foreground mb-6">
            The document may have been removed or the link is invalid
          </p>
          <Link href="/">
            <Button size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = isOwnerPreview && user && document.userId === user.id;

  // Show download-only page for link_only visibility
  if (document.visibility === "link_only" && !isOwner) {
    const needsNda = document.requiresNda && !ndaToken;
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            </div>
          </div>
        </header>
        <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
          <div className="w-full max-w-md">
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
                {needsNda ? <Shield className="w-7 h-7 text-primary" /> : <Download className="w-7 h-7 text-primary" />}
              </div>
              <h1 className="text-2xl font-semibold mb-2" data-testid="text-link-only-title">{document.title}</h1>
              <p className="text-muted-foreground leading-relaxed mb-6" data-testid="text-link-only-description">
                {needsNda ? "Per scaricare questo documento è necessario accettare l'accordo di riservatezza." : "Questo documento è disponibile solo per il download."}
              </p>
            </div>

            {needsNda ? (
              <div className="space-y-4">
                <Card>
                  <CardContent className="pt-4 space-y-3">
                    <h3 className="font-semibold text-sm">Accordo di Riservatezza (NDA)</h3>
                    <div className="text-xs text-muted-foreground whitespace-pre-wrap max-h-32 overflow-y-auto border rounded p-3 bg-muted/30">
                      {document.ndaText || "Accettando questi termini, l'utente si impegna a non divulgare il contenuto di questo documento."}
                    </div>
                    <div className="space-y-2">
                      <Input placeholder="Nome completo" value={ndaName} onChange={(e) => setNdaName(e.target.value)} data-testid="input-nda-name-link" />
                      <Input placeholder="Email" type="email" value={ndaEmail} onChange={(e) => setNdaEmail(e.target.value)} data-testid="input-nda-email-link" />
                      <Input placeholder="Telefono" type="tel" value={ndaPhone} onChange={(e) => setNdaPhone(e.target.value)} data-testid="input-nda-phone-link" />
                    </div>
                    <div className="flex items-start gap-2">
                      <Checkbox
                        id="nda-accept-link"
                        checked={ndaAccepted}
                        onCheckedChange={(v) => setNdaAccepted(v === true)}
                        data-testid="checkbox-nda-accept-link"
                      />
                      <Label htmlFor="nda-accept-link" className="text-xs leading-tight cursor-pointer">
                        Ho letto e accetto i termini dell'accordo di riservatezza
                      </Label>
                    </div>
                    <Button
                      className="w-full"
                      onClick={handleAcceptNda}
                      disabled={!ndaAccepted || !ndaName.trim() || !ndaEmail.trim() || !ndaPhone.trim() || acceptNdaMutation.isPending}
                      data-testid="button-nda-accept-link"
                    >
                      {acceptNdaMutation.isPending ? "Accettazione..." : "Accetta NDA"}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-6">
                  {document.originalFilename} &middot; {formatFileSize(document.fileSize)}
                </p>
                <Button size="lg" onClick={handleDownload} className="w-full" data-testid="button-link-only-download">
                  <Download className="w-5 h-5 mr-2" />
                  Scarica documento
                </Button>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // Show auth gate for standard visibility (requires registration)
  if ((document as any).requiresAuth && document.visibility === "standard" && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            </div>
          </div>
        </header>
        <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
                <Lock className="w-7 h-7 text-primary" />
              </div>
              <h1 className="text-2xl font-semibold mb-2" data-testid="text-standard-title">{document.title}</h1>
              <p className="text-muted-foreground leading-relaxed" data-testid="text-standard-description">
                Questo documento è riservato agli utenti registrati su FoolShare.
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Registrati gratuitamente o accedi per visualizzare il contenuto.
              </p>
            </div>

            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login" data-testid="tab-standard-login">
                  <LogIn className="w-4 h-4 mr-2" />
                  Accedi
                </TabsTrigger>
                <TabsTrigger value="register" data-testid="tab-standard-register">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Registrati
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="std-login-email">Email</Label>
                  <Input
                    id="std-login-email"
                    type="email"
                    placeholder="La tua email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && loginEmail && loginPassword) {
                        loginMutation.mutate({ email: loginEmail, password: loginPassword });
                      }
                    }}
                    data-testid="input-standard-login-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="std-login-password">Password</Label>
                  <Input
                    id="std-login-password"
                    type="password"
                    placeholder="La tua password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && loginEmail && loginPassword) {
                        loginMutation.mutate({ email: loginEmail, password: loginPassword });
                      }
                    }}
                    data-testid="input-standard-login-password"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={() => loginMutation.mutate({ email: loginEmail, password: loginPassword })}
                  disabled={!loginEmail || !loginPassword || loginMutation.isPending}
                  data-testid="button-standard-login"
                >
                  {loginMutation.isPending ? "Accesso in corso..." : "Accedi"}
                </Button>
              </TabsContent>

              <TabsContent value="register" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="std-reg-first-name">Nome</Label>
                    <Input
                      id="std-reg-first-name"
                      placeholder="Nome"
                      value={regFirstName}
                      onChange={(e) => setRegFirstName(e.target.value)}
                      data-testid="input-standard-reg-first-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="std-reg-last-name">Cognome</Label>
                    <Input
                      id="std-reg-last-name"
                      placeholder="Cognome"
                      value={regLastName}
                      onChange={(e) => setRegLastName(e.target.value)}
                      data-testid="input-standard-reg-last-name"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="std-reg-email">Email</Label>
                  <Input
                    id="std-reg-email"
                    type="email"
                    placeholder="La tua email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    data-testid="input-standard-reg-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="std-reg-password">Password</Label>
                  <Input
                    id="std-reg-password"
                    type="password"
                    placeholder="Crea una password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    data-testid="input-standard-reg-password"
                  />
                </div>
                <Button
                  className="w-full"
                  onClick={() => registerMutation.mutate({
                    email: regEmail,
                    password: regPassword,
                    firstName: regFirstName,
                    lastName: regLastName,
                  })}
                  disabled={!regEmail || !regPassword || registerMutation.isPending}
                  data-testid="button-standard-register"
                >
                  {registerMutation.isPending ? "Registrazione in corso..." : "Registrati"}
                </Button>
              </TabsContent>
            </Tabs>

            <div className="mt-6 text-center">
              <Link href="/">
                <Button variant="ghost" size="sm" data-testid="button-standard-cancel">
                  Annulla
                </Button>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Show password entry screen for private visibility
  if (document.visibility === "private" && !accessToken && !isOwner) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            </div>
          </div>
        </header>

        <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
          <div className="w-full max-w-md">
            <div className="text-center mb-8">
              <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
                <Lock className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-medium mb-2">{document.title}</h1>
              <p className="text-sm text-muted-foreground">
                Questo documento è protetto da password
              </p>
            </div>

            <div className="space-y-4">
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && verifyPasswordMutation.mutate()}
                data-testid="input-password"
              />
              <div className="flex gap-3">
                <Link href="/" className="flex-1">
                  <Button variant="outline" className="w-full" size="sm">
                    Annulla
                  </Button>
                </Link>
                <Button
                  onClick={() => verifyPasswordMutation.mutate()}
                  disabled={!password || verifyPasswordMutation.isPending}
                  className="flex-1"
                  size="sm"
                  data-testid="button-verify-password"
                >
                  {verifyPasswordMutation.isPending ? "Verifica in corso..." : "Accedi"}
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Show email verification screen for limited visibility
  if (document.visibility === "limited" && !accessToken && !isOwner) {
    if (authLoading || (isAuthenticated && !limitedCheckDone && !verifyEmailMutation.isPending)) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center space-y-4">
            <Skeleton className="w-14 h-14 rounded-full mx-auto" />
            <Skeleton className="w-48 h-6 mx-auto" />
            <p className="text-sm text-muted-foreground">Verifica accesso in corso...</p>
          </div>
        </div>
      );
    }

    if (isAuthenticated && limitedAccessDenied) {
      return (
        <div className="min-h-screen bg-background">
          <header className="border-b bg-background/95 backdrop-blur-sm">
            <div className="max-w-5xl mx-auto px-6">
              <div className="flex items-center justify-between h-14 gap-4">
                <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
              </div>
            </div>
          </header>
          <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
            <div className="w-full max-w-md">
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-full border-2 border-destructive/50 flex items-center justify-center mx-auto mb-4">
                  <ShieldX className="w-6 h-6 text-destructive" />
                </div>
                <h1 className="text-xl font-medium mb-2" data-testid="text-access-denied-title">Accesso negato</h1>
                <p className="text-sm text-muted-foreground mb-4" data-testid="text-access-denied-message">
                  L'account {user?.email} non ha accesso a questo documento. Accedi con un altro account autorizzato.
                </p>
                <Button
                  variant="outline"
                  className="mb-6"
                  onClick={async () => {
                    await apiRequest("POST", "/api/logout");
                    setLimitedCheckDone(false);
                    setLimitedAccessDenied(false);
                    queryClient.invalidateQueries({ queryKey: ["/api/user"] });
                  }}
                  data-testid="button-switch-account"
                >
                  <LogIn className="w-4 h-4 mr-2" />
                  Cambia account
                </Button>
              </div>
            </div>
          </main>
        </div>
      );
    }

    if (!isAuthenticated) {
      return (
        <div className="min-h-screen bg-background">
          <header className="border-b bg-background/95 backdrop-blur-sm">
            <div className="max-w-5xl mx-auto px-6">
              <div className="flex items-center justify-between h-14 gap-4">
                <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
              </div>
            </div>
          </header>
          <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4">
            <div className="w-full max-w-md">
              <div className="text-center mb-8">
                <div className="w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-4">
                  <Lock className="w-6 h-6" />
                </div>
                <h1 className="text-xl font-medium mb-2" data-testid="text-limited-title">{document.title}</h1>
                <p className="text-sm text-muted-foreground" data-testid="text-limited-description">
                  Questo documento è condiviso con persone specifiche. Accedi o registrati per verificare il tuo accesso.
                </p>
              </div>

              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login" data-testid="tab-login">
                    <LogIn className="w-4 h-4 mr-2" />
                    Accedi
                  </TabsTrigger>
                  <TabsTrigger value="register" data-testid="tab-register">
                    <UserPlus className="w-4 h-4 mr-2" />
                    Registrati
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="login" className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="La tua email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && loginEmail && loginPassword) {
                          setLimitedCheckDone(false);
                          setLimitedAccessDenied(false);
                          loginMutation.mutate({ email: loginEmail, password: loginPassword });
                        }
                      }}
                      data-testid="input-login-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="La tua password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && loginEmail && loginPassword) {
                          setLimitedCheckDone(false);
                          setLimitedAccessDenied(false);
                          loginMutation.mutate({ email: loginEmail, password: loginPassword });
                        }
                      }}
                      data-testid="input-login-password"
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setLimitedCheckDone(false);
                      setLimitedAccessDenied(false);
                      loginMutation.mutate({ email: loginEmail, password: loginPassword });
                    }}
                    disabled={!loginEmail || !loginPassword || loginMutation.isPending}
                    data-testid="button-login"
                  >
                    {loginMutation.isPending ? "Accesso in corso..." : "Accedi"}
                  </Button>
                </TabsContent>

                <TabsContent value="register" className="space-y-4 mt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="reg-first-name">Nome</Label>
                      <Input
                        id="reg-first-name"
                        placeholder="Nome"
                        value={regFirstName}
                        onChange={(e) => setRegFirstName(e.target.value)}
                        data-testid="input-reg-first-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-last-name">Cognome</Label>
                      <Input
                        id="reg-last-name"
                        placeholder="Cognome"
                        value={regLastName}
                        onChange={(e) => setRegLastName(e.target.value)}
                        data-testid="input-reg-last-name"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="La tua email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      data-testid="input-reg-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Password</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      placeholder="Minimo 6 caratteri"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      data-testid="input-reg-password"
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setLimitedCheckDone(false);
                      setLimitedAccessDenied(false);
                      registerMutation.mutate({
                        email: regEmail,
                        password: regPassword,
                        firstName: regFirstName || undefined,
                        lastName: regLastName || undefined,
                      });
                    }}
                    disabled={!regEmail || !regPassword || registerMutation.isPending}
                    data-testid="button-register"
                  >
                    {registerMutation.isPending ? "Registrazione in corso..." : "Registrati"}
                  </Button>
                </TabsContent>
              </Tabs>

              <div className="mt-4">
                <Link href="/">
                  <Button variant="outline" className="w-full" size="sm" data-testid="button-cancel">
                    Annulla
                  </Button>
                </Link>
              </div>
            </div>
          </main>
        </div>
      );
    }
  }

  // Show signature requirement screen if document requires signature and not yet signed
  // This replaces the NDA checkbox flow when requiresSignature is true
  if (document.requiresSignature && !signerEmail && !isOwner) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            </div>
          </div>
        </header>

        <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4 py-8">
          <div className="w-full max-w-md flex flex-col items-center gap-6">
            <Card className="w-full">
              <CardContent className="pt-8 pb-8 px-8 flex flex-col items-center text-center gap-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Shield className="w-7 h-7 text-primary" />
                </div>

                <div className="space-y-2">
                  <Badge variant="secondary" className="no-default-hover-elevate no-default-active-elevate mb-1">
                    <Lock className="w-3 h-3 mr-1" />
                    Documento protetto
                  </Badge>
                  <h1 className="text-xl font-semibold" data-testid="text-signature-title">{document.title}</h1>
                </div>

                <Separator />

                <div className="flex items-start gap-3 rounded-md bg-muted/50 p-4 text-left w-full">
                  <Info className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Questo documento è protetto. Per accedervi è necessario firmare un accordo di non divulgazione (NDA).
                  </p>
                </div>

                <Button className="w-full" onClick={() => setSignatureModalOpen(true)} data-testid="button-open-signature">
                  <PenTool className="w-4 h-4 mr-2" />
                  Firma NDA
                </Button>
              </CardContent>
            </Card>

            <p className="text-xs text-muted-foreground">Powered by foolshare</p>

            <SignatureModal
              open={signatureModalOpen}
              onOpenChange={setSignatureModalOpen}
              shareId={shareId!}
              documentTitle={document.title}
              ndaTemplateFields={(document as any).ndaTemplateFields || null}
              useStandardTemplate={(document as any).useStandardTemplate}
              onSignatureComplete={(email) => {
                setSignerEmail(email);
              }}
            />
          </div>
        </main>
      </div>
    );
  }

  // Show NDA acceptance screen if required and not yet accepted (only when signature is not required)
  if (document.requiresNda && !document.requiresSignature && !ndaToken && !isOwner) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-background/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-6">
            <div className="flex items-center justify-between h-14 gap-4">
              <FoolShareLogo size="sm" showTagline={false} linkTo="/" />
            </div>
          </div>
        </header>

        <main className="flex items-center justify-center min-h-[calc(100vh-3.5rem)] px-4 py-8">
          <div className="w-full max-w-xl flex flex-col items-center gap-6">
            <Card className="w-full">
              <CardContent className="p-0">
                <div className="flex flex-col items-center text-center px-8 pt-8 pb-6 gap-3">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <Shield className="w-6 h-6 text-primary" />
                  </div>
                  <h1 className="text-xl font-semibold" data-testid="text-nda-title">{document.title}</h1>
                  <p className="text-sm text-muted-foreground">
                    Per visualizzare questo documento devi accettare i seguenti termini
                  </p>
                </div>

                <Separator />

                <div className="px-8 py-6">
                  <div className="flex items-center gap-2 mb-3">
                    <ScrollText className="w-4 h-4 text-muted-foreground" />
                    <h3 className="font-semibold text-sm">Non-Disclosure Agreement (NDA) — Accordo di Riservatezza</h3>
                  </div>
                  <div className="rounded-md bg-muted/40 p-4">
                    <div className="text-xs text-muted-foreground whitespace-pre-wrap max-h-56 overflow-y-auto leading-relaxed pr-2">
                      {document.ndaText || `Accedendo a questo documento, l'utente riconosce che le informazioni contenute sono confidenziali, proprietarie e strategiche.

Accettando questi termini, l'utente si impegna a:

1. Non divulgare, copiare, riprodurre, fotografare, registrare o distribuire il contenuto, in tutto o in parte, a soggetti terzi, in qualsiasi forma.
2. Utilizzare le informazioni esclusivamente per gli scopi autorizzati e concordati con il titolare.
3. Non utilizzare i contenuti per finalità competitive, speculative o commerciali non autorizzate.
4. Non condividere credenziali, link di accesso o contenuti con persone non espressamente autorizzate.
5. Adottare tutte le misure ragionevoli per proteggere la riservatezza delle informazioni.
6. Riconoscere che i contenuti possono includere know-how, strategie, dati sensibili, proprietà intellettuale e informazioni riservate.
7. Accettare che ogni violazione potrà comportare responsabilità civile, penale e risarcitoria.
8. Mantenere l'obbligo di riservatezza anche dopo la cessazione del rapporto o dell'accesso alla piattaforma.

La violazione di uno o più punti potrà comportare azioni legali, richieste di risarcimento danni e l'immediata revoca dell'accesso.

Se non accetti integralmente questi termini, ti invitiamo a non procedere.`}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="px-8 py-6 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="nda-name">Nome e Cognome <span className="text-destructive">*</span></Label>
                      <Input
                        id="nda-name"
                        value={ndaName}
                        onChange={(e) => setNdaName(e.target.value)}
                        placeholder="Mario Rossi"
                        data-testid="input-nda-name"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="nda-email">Email <span className="text-destructive">*</span></Label>
                      <Input
                        id="nda-email"
                        type="email"
                        value={ndaEmail}
                        onChange={(e) => setNdaEmail(e.target.value)}
                        placeholder="mario@esempio.it"
                        data-testid="input-nda-email"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="nda-phone">Numero di cellulare <span className="text-destructive">*</span></Label>
                    <Input
                      id="nda-phone"
                      type="tel"
                      value={ndaPhone}
                      onChange={(e) => setNdaPhone(e.target.value)}
                      placeholder="+39 333 1234567"
                      data-testid="input-nda-phone"
                    />
                  </div>
                </div>

                <Separator />

                <div className="px-8 py-6 space-y-5">
                  <div className="flex items-start gap-3 rounded-md bg-muted/50 p-4">
                    <Checkbox
                      id="accept-nda"
                      checked={ndaAccepted}
                      onCheckedChange={(checked) => setNdaAccepted(checked === true)}
                      className="mt-0.5"
                      data-testid="checkbox-accept-nda"
                    />
                    <label htmlFor="accept-nda" className="text-sm cursor-pointer leading-relaxed">
                      Ho letto e accetto i termini dell'accordo di riservatezza
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Link href="/" className="flex-1">
                      <Button variant="outline" className="w-full">
                        Annulla
                      </Button>
                    </Link>
                    <Button
                      onClick={handleAcceptNda}
                      disabled={!ndaAccepted || !ndaName.trim() || !ndaEmail.trim() || !ndaPhone.trim() || acceptNdaMutation.isPending}
                      className="flex-1"
                      data-testid="button-accept-nda"
                    >
                      {acceptNdaMutation.isPending ? "Accettazione..." : "Accetta e visualizza"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <p className="text-xs text-muted-foreground">Powered by foolshare</p>
          </div>
        </main>
      </div>
    );
  }

  const buildPdfUrl = () => {
    let url = `/api/documents/view/${shareId}`;
    const params = new URLSearchParams();
    if (accessToken) params.set("accessToken", accessToken);
    if (ndaToken) params.set("token", ndaToken);
    if (signerEmail) params.set("signerEmail", signerEmail);
    if (params.toString()) url += `?${params.toString()}`;
    const hideToolbar = !document.allowDownload || !document.allowPrint;
    if (hideToolbar) url += "#toolbar=0";
    return url;
  };

  const pdfUrl = buildPdfUrl();
  const hasFields = fields && fields.length > 0;

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      <header className="border-b bg-background/95 backdrop-blur-sm flex-shrink-0">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                data-testid="button-back"
                onClick={() => {
                  const params = new URLSearchParams(window.location.search);
                  const from = params.get("from");
                  if (from && from.startsWith("/")) {
                    window.location.href = from;
                  } else if (window.history.length > 1) {
                    window.history.back();
                  } else {
                    window.location.href = "/dashboard";
                  }
                }}
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div className="min-w-0">
                <h1 className="font-medium text-sm truncate" data-testid="text-document-title">
                  {document.title}
                </h1>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {document.viewCount}
                  </span>
                  {document.requiresNda && (
                    <span className="flex items-center gap-1">
                      <Shield className="w-3 h-3" />
                      NDA
                    </span>
                  )}
                  {document.visibility === "private" && (
                    <span className="flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      Private
                    </span>
                  )}
                  {document.visibility === "limited" && (
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      Limited
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={handleCopyLink}
                data-testid="button-share"
              >
                <Copy className="w-4 h-4" />
              </Button>
              {document.allowPrint && (
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handlePrint} data-testid="button-print">
                  <Printer className="w-4 h-4" />
                </Button>
              )}
              {document.allowDownload && (
                <Button size="sm" onClick={handleDownload} data-testid="button-download">
                  <Download className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">Download</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {hasFields && !submitted ? (
        <main className="flex-1 flex flex-col overflow-hidden">
          <PdfWithFields
            pdfUrl={pdfUrl}
            fields={fields!}
            formValues={formValues}
            onValueChange={(fieldId, value) => setFormValues(prev => ({ ...prev, [fieldId]: value }))}
          />
          <div className="border-t bg-background p-4">
            <div className="max-w-2xl mx-auto flex items-end gap-3 flex-wrap">
              <div className="flex-1 min-w-[150px]">
                <label className="text-xs text-muted-foreground mb-1 block">Nome (opzionale)</label>
                <Input
                  value={submitterName}
                  onChange={(e) => setSubmitterName(e.target.value)}
                  placeholder="Il tuo nome"
                  data-testid="input-submitter-name"
                />
              </div>
              <div className="flex-1 min-w-[150px]">
                <label className="text-xs text-muted-foreground mb-1 block">Email (opzionale)</label>
                <Input
                  value={submitterEmail}
                  onChange={(e) => setSubmitterEmail(e.target.value)}
                  placeholder="La tua email"
                  type="email"
                  data-testid="input-submitter-email"
                />
              </div>
              <Button
                onClick={() => {
                  if (fields) {
                    const missing = fields.filter(f => f.required && (!formValues[f.id] || formValues[f.id] === ""));
                    if (missing.length > 0) {
                      toast({ title: `Il campo "${missing[0].label}" è obbligatorio`, variant: "destructive" });
                      return;
                    }
                  }
                  submitFieldsMutation.mutate();
                }}
                disabled={submitFieldsMutation.isPending}
                data-testid="button-submit-fields"
              >
                <Send className="w-4 h-4 mr-2" />
                {submitFieldsMutation.isPending ? "Invio..." : "Invia"}
              </Button>
            </div>
          </div>
        </main>
      ) : hasFields && submitted ? (
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h2 className="text-lg font-medium mb-2">Modulo inviato con successo</h2>
            <p className="text-sm text-muted-foreground">Grazie per aver compilato il documento.</p>
          </div>
        </main>
      ) : (
        <main className="flex-1 flex flex-col overflow-hidden bg-muted/30">
          <ResponsivePdfViewer pdfUrl={pdfUrl} allowCopying={document.allowCopying ?? true} />
        </main>
      )}
    </div>
  );
}
