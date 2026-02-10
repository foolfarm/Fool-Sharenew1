import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Type,
  Mail,
  Calendar,
  PenTool,
  CheckSquare,
  AlignLeft,
  X,
  Save,
} from "lucide-react";
import type { Document, DocumentField } from "@shared/schema";
import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).href;

const FIELD_COLORS: Record<string, string> = {
  text: "#3b82f6",
  email: "#10b981",
  date: "#f59e0b",
  signature: "#8b5cf6",
  checkbox: "#ef4444",
  textarea: "#06b6d4",
};

const FIELD_DEFAULTS: Record<string, { width: number; height: number }> = {
  text: { width: 25, height: 4 },
  email: { width: 25, height: 4 },
  date: { width: 25, height: 4 },
  signature: { width: 30, height: 8 },
  checkbox: { width: 4, height: 4 },
  textarea: { width: 35, height: 10 },
};

const FIELD_TYPES = [
  { type: "text", label: "Testo", icon: Type },
  { type: "email", label: "Email", icon: Mail },
  { type: "date", label: "Data", icon: Calendar },
  { type: "signature", label: "Firma", icon: PenTool },
  { type: "checkbox", label: "Casella", icon: CheckSquare },
  { type: "textarea", label: "Area testo", icon: AlignLeft },
];

interface LocalField {
  id: string;
  type: string;
  label: string;
  required: boolean;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  sortOrder: number;
}

function FieldOverlay({
  field,
  isSelected,
  onSelect,
  onMouseDown,
}: {
  field: LocalField;
  isSelected: boolean;
  onSelect: () => void;
  onMouseDown: (e: React.MouseEvent, mode: "move" | "resize") => void;
}) {
  const color = FIELD_COLORS[field.type] || "#888";
  const ft = FIELD_TYPES.find((t) => t.type === field.type);
  const Icon = ft?.icon;

  return (
    <div
      style={{
        position: "absolute",
        left: `${field.x}%`,
        top: `${field.y}%`,
        width: `${field.width}%`,
        height: `${field.height}%`,
        border: `${isSelected ? 2 : 1}px solid ${color}`,
        backgroundColor: `${color}20`,
        cursor: "move",
        zIndex: isSelected ? 20 : 10,
        display: "flex",
        alignItems: "center",
        gap: "4px",
        padding: "0 4px",
        fontSize: "10px",
        color: color,
        userSelect: "none",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
      onMouseDown={(e) => onMouseDown(e, "move")}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      data-testid={`field-overlay-${field.id}`}
    >
      {Icon && <Icon className="w-3 h-3 shrink-0" />}
      <span className="truncate" style={{ fontSize: "9px", fontWeight: 500 }}>
        {field.label}
      </span>
      <div
        style={{
          position: "absolute",
          right: 0,
          bottom: 0,
          width: "8px",
          height: "8px",
          cursor: "se-resize",
          backgroundColor: color,
          opacity: isSelected ? 0.7 : 0,
        }}
        onMouseDown={(e) => {
          e.stopPropagation();
          onMouseDown(e, "resize");
        }}
        data-testid={`resize-handle-${field.id}`}
      />
    </div>
  );
}

export default function FieldEditorPage() {
  usePageMeta("Editor Campi | FoolShare", "Posiziona campi compilabili sul documento.");
  const [match, params] = useRoute("/documents/:id/fields");
  const documentId = params?.id;
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();

  const [fields, setFields] = useState<LocalField[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [fieldsLoaded, setFieldsLoaded] = useState(false);
  const [pdfReady, setPdfReady] = useState(false);

  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const pageContainersRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const dragStateRef = useRef<{
    fieldId: string;
    startX: number;
    startY: number;
    startFieldX: number;
    startFieldY: number;
    pageNum: number;
    mode: "move" | "resize";
    startFieldW: number;
    startFieldH: number;
  } | null>(null);
  const fieldsRef = useRef<LocalField[]>([]);
  fieldsRef.current = fields;

  const { data: document, isLoading: docLoading } = useQuery<Document>({
    queryKey: ["/api/documents", documentId],
    enabled: !!documentId,
  });

  const { data: existingFields } = useQuery<DocumentField[]>({
    queryKey: ["/api/documents", documentId, "fields"],
    enabled: !!documentId,
  });

  useEffect(() => {
    if (existingFields && !fieldsLoaded) {
      setFields(
        existingFields.map((f) => ({
          id: f.id,
          type: f.type,
          label: f.label,
          required: f.required,
          page: f.page,
          x: f.x,
          y: f.y,
          width: f.width,
          height: f.height,
          sortOrder: f.sortOrder,
        }))
      );
      setFieldsLoaded(true);
    }
  }, [existingFields, fieldsLoaded]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = fields.map((f, i) => ({
        type: f.type,
        label: f.label,
        required: f.required,
        page: f.page,
        x: f.x,
        y: f.y,
        width: f.width,
        height: f.height,
        sortOrder: i,
        documentId: documentId!,
      }));
      await apiRequest("PUT", `/api/documents/${documentId}/fields`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/documents", documentId, "fields"] });
      toast({ title: "Campi salvati con successo" });
    },
    onError: () => {
      toast({ title: "Errore nel salvataggio", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (!document?.shareId) return;

    const renderPdf = async () => {
      try {
        const response = await fetch(`/api/documents/view/${document.shareId}`, {
          credentials: "include",
        });
        if (!response.ok) return;
        const blob = await response.blob();
        const arrayBuffer = await blob.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        setTotalPages(pdf.numPages);

        const container = canvasContainerRef.current;
        if (!container) return;

        const existingCanvases = container.querySelectorAll(".pdf-page-wrapper");
        existingCanvases.forEach((el) => el.remove());
        pageContainersRef.current.clear();

        const maxWidth = Math.min(container.clientWidth - 32, 800);

        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1 });
          const scale = maxWidth / viewport.width;
          const scaledViewport = page.getViewport({ scale });

          const wrapper = window.document.createElement("div");
          wrapper.className = "pdf-page-wrapper";
          wrapper.style.position = "relative";
          wrapper.style.width = `${scaledViewport.width}px`;
          wrapper.style.height = `${scaledViewport.height}px`;
          wrapper.style.margin = "0 auto 16px auto";
          wrapper.dataset.page = String(i);

          const canvas = window.document.createElement("canvas");
          canvas.width = scaledViewport.width;
          canvas.height = scaledViewport.height;
          canvas.style.display = "block";
          canvas.style.width = "100%";
          canvas.style.height = "100%";

          wrapper.appendChild(canvas);
          container.appendChild(wrapper);
          pageContainersRef.current.set(i, wrapper);

          await page.render({ canvas, viewport: scaledViewport }).promise;
        }

        setPdfReady(true);
      } catch (err) {
        console.error("PDF render error:", err);
      }
    };

    renderPdf();
  }, [document?.shareId]);

  const handleScroll = useCallback(() => {
    const container = canvasContainerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    let closestPage = 1;
    let closestDist = Infinity;

    pageContainersRef.current.forEach((el, pageNum) => {
      const rect = el.getBoundingClientRect();
      const dist = Math.abs(rect.top - containerRect.top);
      if (dist < closestDist) {
        closestDist = dist;
        closestPage = pageNum;
      }
    });

    setCurrentPage(closestPage);
  }, []);

  const addField = useCallback(
    (type: string) => {
      const defaults = FIELD_DEFAULTS[type] || { width: 25, height: 4 };
      const newField: LocalField = {
        id: `temp_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        type,
        label: FIELD_TYPES.find((ft) => ft.type === type)?.label || type,
        required: false,
        page: currentPage,
        x: 10,
        y: 10,
        width: defaults.width,
        height: defaults.height,
        sortOrder: fieldsRef.current.length,
      };
      setFields((prev) => [...prev, newField]);
      setSelectedFieldId(newField.id);
    },
    [currentPage]
  );

  const deleteField = useCallback(
    (id: string) => {
      setFields((prev) => prev.filter((f) => f.id !== id));
      setSelectedFieldId((prev) => (prev === id ? null : prev));
    },
    []
  );

  const updateField = useCallback((id: string, updates: Partial<LocalField>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, fieldId: string, pageNum: number, mode: "move" | "resize") => {
      e.stopPropagation();
      e.preventDefault();
      const field = fieldsRef.current.find((f) => f.id === fieldId);
      if (!field) return;

      setSelectedFieldId(fieldId);

      dragStateRef.current = {
        fieldId,
        startX: e.clientX,
        startY: e.clientY,
        startFieldX: field.x,
        startFieldY: field.y,
        pageNum,
        mode,
        startFieldW: field.width,
        startFieldH: field.height,
      };

      const handleMouseMove = (ev: MouseEvent) => {
        const state = dragStateRef.current;
        if (!state) return;

        const pageContainer = pageContainersRef.current.get(state.pageNum);
        if (!pageContainer) return;

        const rect = pageContainer.getBoundingClientRect();
        const deltaXPercent = ((ev.clientX - state.startX) / rect.width) * 100;
        const deltaYPercent = ((ev.clientY - state.startY) / rect.height) * 100;

        if (state.mode === "move") {
          const newX = Math.max(0, Math.min(100 - state.startFieldW, state.startFieldX + deltaXPercent));
          const newY = Math.max(0, Math.min(100 - state.startFieldH, state.startFieldY + deltaYPercent));
          setFields((prev) =>
            prev.map((f) =>
              f.id === state.fieldId
                ? { ...f, x: Math.round(newX), y: Math.round(newY) }
                : f
            )
          );
        } else {
          const newW = Math.max(3, state.startFieldW + deltaXPercent);
          const newH = Math.max(2, state.startFieldH + deltaYPercent);
          setFields((prev) =>
            prev.map((f) =>
              f.id === state.fieldId
                ? { ...f, width: Math.round(newW), height: Math.round(newH) }
                : f
            )
          );
        }
      };

      const handleMouseUp = () => {
        dragStateRef.current = null;
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    []
  );

  const getFieldIcon = (type: string) => {
    const ft = FIELD_TYPES.find((t) => t.type === type);
    if (!ft) return null;
    const Icon = ft.icon;
    return <Icon className="w-3 h-3" />;
  };

  const fieldsByPage = fields.reduce<Record<number, LocalField[]>>((acc, f) => {
    if (!acc[f.page]) acc[f.page] = [];
    acc[f.page].push(f);
    return acc;
  }, {});

  if (!match) return <div />;

  if (docLoading) {
    return (
      <div className="h-screen flex flex-col bg-background">
        <div className="h-14 border-b flex items-center justify-between gap-4 px-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="flex-1 flex">
          <div className="w-[280px] border-r p-4">
            <Skeleton className="h-8 w-full mb-3" />
            <Skeleton className="h-8 w-full mb-3" />
            <Skeleton className="h-8 w-full" />
          </div>
          <div className="flex-1 flex items-center justify-center">
            <Skeleton className="w-[600px] h-[800px]" />
          </div>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Documento non trovato</p>
          <Button variant="outline" onClick={() => setLocation("/dashboard")} data-testid="button-back-not-found">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Torna alla dashboard
          </Button>
        </div>
      </div>
    );
  }

  if (document.userId !== user?.id) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Non hai i permessi per modificare questo documento</p>
          <Button variant="outline" onClick={() => setLocation("/dashboard")} data-testid="button-back-forbidden">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Torna alla dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background" data-testid="field-editor-page">
      <div className="h-14 border-b flex items-center justify-between gap-4 px-4 shrink-0 sticky top-0 z-50 bg-background">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/dashboard")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <span className="font-medium truncate" data-testid="text-document-title">
            {document.title}
          </span>
        </div>
        <div className="text-sm text-muted-foreground" data-testid="text-page-indicator">
          {totalPages > 0 ? `Pagina ${currentPage} di ${totalPages}` : "Caricamento..."}
        </div>
        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
          data-testid="button-save"
        >
          <Save className="w-4 h-4 mr-2" />
          {saveMutation.isPending ? "Salvataggio..." : "Salva"}
        </Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-[280px] border-r flex flex-col shrink-0 overflow-y-auto bg-background">
          <div className="p-4 border-b">
            <p className="text-sm font-medium mb-3">Aggiungi campo</p>
            <div className="grid grid-cols-2 gap-2">
              {FIELD_TYPES.map((ft) => {
                const Icon = ft.icon;
                return (
                  <Button
                    key={ft.type}
                    variant="outline"
                    size="sm"
                    className="justify-start gap-2"
                    onClick={() => addField(ft.type)}
                    data-testid={`button-add-field-${ft.type}`}
                  >
                    <Icon className="w-4 h-4" style={{ color: FIELD_COLORS[ft.type] }} />
                    <span className="text-xs">{ft.label}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="p-4 flex-1">
            <p className="text-sm font-medium mb-3">Campi posizionati</p>
            {fields.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Nessun campo aggiunto. Clicca un tipo di campo per aggiungerlo.
              </p>
            )}
            {Object.entries(fieldsByPage)
              .sort(([a], [b]) => Number(a) - Number(b))
              .map(([pageStr, pageFields]) => (
                <div key={pageStr} className="mb-4">
                  <p className="text-xs text-muted-foreground mb-2">Pagina {pageStr}</p>
                  <div className="space-y-2">
                    {pageFields.map((field) => (
                      <div
                        key={field.id}
                        className={`border rounded-md p-2 text-xs cursor-pointer transition-colors ${
                          selectedFieldId === field.id
                            ? "border-primary bg-accent/50"
                            : "hover-elevate"
                        }`}
                        onClick={() => setSelectedFieldId(field.id)}
                        data-testid={`sidebar-field-${field.id}`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span style={{ color: FIELD_COLORS[field.type] }}>
                              {getFieldIcon(field.type)}
                            </span>
                            <span className="text-muted-foreground capitalize">{field.type}</span>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteField(field.id);
                            }}
                            data-testid={`button-delete-field-${field.id}`}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                        <Input
                          value={field.label}
                          onChange={(e) => updateField(field.id, { label: e.target.value })}
                          onClick={(e) => e.stopPropagation()}
                          className="h-7 text-xs mb-1.5"
                          data-testid={`input-field-label-${field.id}`}
                        />
                        <div className="flex items-center gap-1.5">
                          <Checkbox
                            id={`req-${field.id}`}
                            checked={field.required}
                            onCheckedChange={(checked) =>
                              updateField(field.id, { required: !!checked })
                            }
                            onClick={(e) => e.stopPropagation()}
                            data-testid={`checkbox-required-${field.id}`}
                          />
                          <label htmlFor={`req-${field.id}`} className="text-xs text-muted-foreground">
                            Obbligatorio
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div
          ref={canvasContainerRef}
          className="flex-1 overflow-y-auto p-4 bg-muted/30"
          onScroll={handleScroll}
          onClick={() => setSelectedFieldId(null)}
          data-testid="pdf-container"
        >
          {pdfReady &&
            Array.from(pageContainersRef.current.entries()).map(([pageNum, container]) => {
              const pageFields = fields.filter((f) => f.page === pageNum);
              if (pageFields.length === 0) return null;
              return createPortal(
                pageFields.map((field) => (
                  <FieldOverlay
                    key={field.id}
                    field={field}
                    isSelected={selectedFieldId === field.id}
                    onSelect={() => setSelectedFieldId(field.id)}
                    onMouseDown={(e, mode) => handleMouseDown(e, field.id, pageNum, mode)}
                  />
                )),
                container,
                `page-${pageNum}`
              );
            })}
        </div>
      </div>
    </div>
  );
}
