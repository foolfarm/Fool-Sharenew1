import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Upload, FileText, X, Check, Shield, FileSpreadsheet, Presentation } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const ACCEPTED_TYPES: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
  "application/vnd.ms-powerpoint": ".ppt",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/msword": ".doc",
};

const ACCEPTED_EXTENSIONS = [".pdf", ".pptx", ".ppt", ".xlsx", ".xls", ".docx", ".doc"];

function isAcceptedFile(file: File): boolean {
  if (ACCEPTED_TYPES[file.type]) return true;
  const ext = file.name.toLowerCase().match(/\.[^.]+$/)?.[0];
  return ext ? ACCEPTED_EXTENSIONS.includes(ext) : false;
}

function stripExtension(filename: string): string {
  return filename.replace(/\.(pdf|pptx?|xlsx?|docx?)$/i, "");
}

function getFileIcon(filename: string) {
  const ext = filename.toLowerCase().match(/\.[^.]+$/)?.[0] || "";
  if ([".xls", ".xlsx"].includes(ext)) return FileSpreadsheet;
  if ([".ppt", ".pptx"].includes(ext)) return Presentation;
  return FileText;
}

interface UploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadComplete: () => void;
  folderId?: string | null;
}

type UploadState = "idle" | "uploading" | "saving" | "complete" | "error";

const DEFAULT_NDA_TEXT = `Accettando questi termini, l'utente si impegna a:

1. Non divulgare, copiare o distribuire il contenuto di questo documento a terzi
2. Utilizzare le informazioni contenute esclusivamente per gli scopi concordati
3. Mantenere la riservatezza delle informazioni per un periodo illimitato

La violazione di questi termini può comportare azioni legali.`;

export function UploadModal({ open, onOpenChange, onUploadComplete, folderId }: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [requiresNda, setRequiresNda] = useState(false);
  const [ndaText, setNdaText] = useState(DEFAULT_NDA_TEXT);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [showStorageFullDialog, setShowStorageFullDialog] = useState(false);
  const [storageFullRedirect, setStorageFullRedirect] = useState("/add-ons");
  const [storageFullMessage, setStorageFullMessage] = useState("");
  const { toast } = useToast();

  const resetState = useCallback(() => {
    setFile(null);
    setTitle("");
    setRequiresNda(false);
    setNdaText(DEFAULT_NDA_TEXT);
    setUploadState("idle");
    setProgress(0);
    setDragActive(false);
  }, []);

  const handleClose = useCallback(() => {
    if (uploadState !== "uploading" && uploadState !== "saving") {
      resetState();
      onOpenChange(false);
    }
  }, [uploadState, resetState, onOpenChange]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && isAcceptedFile(droppedFile)) {
      setFile(droppedFile);
      setTitle(stripExtension(droppedFile.name));
    } else {
      toast({
        title: "Formato non valido",
        description: "Formati supportati: PDF, PowerPoint, Excel, Word",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (isAcceptedFile(selectedFile)) {
        setFile(selectedFile);
        setTitle(stripExtension(selectedFile.name));
      } else {
        toast({
          title: "Formato non valido",
          description: "Formati supportati: PDF, PowerPoint, Excel, Word",
          variant: "destructive",
        });
      }
    }
  }, [toast]);

  const handleUpload = useCallback(async () => {
    if (!file || !title.trim()) return;

    setUploadState("uploading");
    setProgress(10);

    try {
      const urlResponse = await fetch("/api/uploads/request-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: file.name,
          size: file.size,
          contentType: file.type,
        }),
      });

      if (!urlResponse.ok) {
        throw new Error("Impossibile ottenere URL di upload");
      }

      const { uploadURL, objectPath } = await urlResponse.json();
      setProgress(30);

      await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      setProgress(70);
      setUploadState("saving");

      const saveResponse = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: title.trim(),
          originalFilename: file.name,
          objectPath,
          fileSize: file.size,
          mimeType: file.type,
          requiresNda,
          ndaText: requiresNda ? ndaText : null,
          folderId: folderId || null,
        }),
      });

      if (!saveResponse.ok) {
        const errorData = await saveResponse.json().catch(() => null);
        if (errorData?.storageFull || errorData?.redirectTo) {
          setUploadState("error");
          setStorageFullRedirect(errorData.redirectTo || "/add-ons");
          setStorageFullMessage(errorData.error || "Spazio di archiviazione esaurito");
          setShowStorageFullDialog(true);
          return;
        }
        throw new Error(errorData?.error || errorData?.message || "Impossibile salvare il documento");
      }

      setProgress(100);
      setUploadState("complete");

      toast({ title: "Documento caricato" });

      setTimeout(() => {
        resetState();
        onOpenChange(false);
        onUploadComplete();
      }, 800);
    } catch (error) {
      setUploadState("error");
      toast({
        title: "Errore",
        description: error instanceof Error ? error.message : "Si è verificato un errore",
        variant: "destructive",
      });
    }
  }, [file, title, requiresNda, ndaText, toast, resetState, onOpenChange, onUploadComplete]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Carica documento</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!file ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`
                relative border border-dashed rounded-lg p-8 text-center transition-colors
                ${dragActive ? "border-foreground bg-muted/50" : "border-muted-foreground/30 hover:border-muted-foreground/50"}
              `}
            >
              <input
                type="file"
                accept=".pdf,.pptx,.ppt,.xlsx,.xls,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                data-testid="input-file-upload"
              />
              <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm mb-1">
                Trascina qui il file
              </p>
              <p className="text-xs text-muted-foreground">
                PDF, PowerPoint, Excel, Word
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 border rounded-lg overflow-hidden">
                <div className="w-9 h-9 rounded border flex items-center justify-center flex-shrink-0">
                  {(() => { const Icon = getFileIcon(file.name); return <Icon className="w-4 h-4 text-muted-foreground" />; })()}
                </div>
                <div className="flex-1 min-w-0 overflow-hidden">
                  <p className="text-sm font-medium truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                {uploadState === "idle" && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 flex-shrink-0"
                    onClick={() => setFile(null)}
                    data-testid="button-remove-file"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
                {uploadState === "complete" && (
                  <div className="w-8 h-8 rounded-full bg-foreground flex items-center justify-center">
                    <Check className="w-4 h-4 text-background" />
                  </div>
                )}
              </div>

              {uploadState === "idle" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-sm">Titolo</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Nome del documento"
                      className="h-9"
                      data-testid="input-document-title"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">Richiedi firma NDA</p>
                        <p className="text-xs text-muted-foreground">
                          Chi visualizza deve accettare i termini
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={requiresNda}
                      onCheckedChange={setRequiresNda}
                      data-testid="switch-requires-nda"
                    />
                  </div>

                  {requiresNda && (
                    <div className="space-y-2">
                      <Label htmlFor="ndaText" className="text-sm">Testo NDA</Label>
                      <Textarea
                        id="ndaText"
                        value={ndaText}
                        onChange={(e) => setNdaText(e.target.value)}
                        placeholder="Inserisci i termini dell'accordo di riservatezza..."
                        className="min-h-[120px] text-xs"
                        data-testid="textarea-nda-text"
                      />
                    </div>
                  )}
                </>
              )}

              {(uploadState === "uploading" || uploadState === "saving") && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>
                      {uploadState === "uploading"
                        ? "Caricamento..."
                        : file && file.type !== "application/pdf"
                          ? "Conversione in PDF..."
                          : "Salvataggio..."}
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-1" />
                </div>
              )}

              {uploadState === "idle" && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleClose} className="flex-1">
                    Annulla
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleUpload}
                    disabled={!title.trim()}
                    className="flex-1"
                    data-testid="button-upload-confirm"
                  >
                    Carica
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>

      <Dialog open={showStorageFullDialog} onOpenChange={setShowStorageFullDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5 text-destructive" />
              </div>
              Spazio esaurito
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{storageFullMessage}</p>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => { setShowStorageFullDialog(false); resetState(); onOpenChange(false); }} data-testid="button-storage-full-close">
                Chiudi
              </Button>
              <Button className="flex-1" onClick={() => { window.location.href = storageFullRedirect; }} data-testid="button-storage-full-upgrade">
                Upgrade
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
}

interface ReplaceFileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documentId: string;
  documentTitle: string;
  onReplaceComplete: () => void;
}

export function ReplaceFileModal({ open, onOpenChange, documentId, documentTitle, onReplaceComplete }: ReplaceFileModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();

  const resetState = useCallback(() => {
    setFile(null);
    setUploadState("idle");
    setProgress(0);
    setDragActive(false);
  }, []);

  const handleClose = useCallback(() => {
    if (uploadState !== "uploading" && uploadState !== "saving") {
      resetState();
      onOpenChange(false);
    }
  }, [uploadState, resetState, onOpenChange]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && isAcceptedFile(droppedFile)) {
      setFile(droppedFile);
    } else {
      toast({
        title: "Formato non valido",
        description: "Formati supportati: PDF, PowerPoint, Excel, Word",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (isAcceptedFile(selectedFile)) {
        setFile(selectedFile);
      } else {
        toast({
          title: "Formato non valido",
          description: "Formati supportati: PDF, PowerPoint, Excel, Word",
          variant: "destructive",
        });
      }
    }
  }, [toast]);

  const handleReplace = useCallback(async () => {
    if (!file) return;

    setUploadState("uploading");
    setProgress(10);

    try {
      const urlResponse = await fetch("/api/uploads/request-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: file.name,
          size: file.size,
          contentType: file.type,
        }),
      });

      if (!urlResponse.ok) {
        throw new Error("Impossibile ottenere URL di upload");
      }

      const { uploadURL, objectPath } = await urlResponse.json();
      setProgress(30);

      await fetch(uploadURL, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });

      setProgress(70);
      setUploadState("saving");

      const replaceResponse = await fetch(`/api/documents/${documentId}/replace`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          objectPath,
          originalFilename: file.name,
          fileSize: file.size,
          mimeType: file.type,
        }),
      });

      if (!replaceResponse.ok) {
        throw new Error("Impossibile aggiornare il documento");
      }

      setProgress(100);
      setUploadState("complete");

      toast({ title: "Documento aggiornato" });

      setTimeout(() => {
        resetState();
        onOpenChange(false);
        onReplaceComplete();
      }, 800);
    } catch (error) {
      setUploadState("error");
      toast({
        title: "Errore",
        description: error instanceof Error ? error.message : "Si è verificato un errore",
        variant: "destructive",
      });
    }
  }, [file, documentId, toast, resetState, onOpenChange, onReplaceComplete]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Aggiorna documento</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-medium truncate" data-testid="text-replace-title">{documentTitle}</p>
            <p className="text-xs text-muted-foreground" data-testid="text-replace-info">
              Il file verrà sostituito mantenendo lo stesso link di condivisione e le impostazioni.
            </p>
          </div>

          {!file ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`
                relative border border-dashed rounded-lg p-8 text-center transition-colors
                ${dragActive ? "border-foreground bg-muted/50" : "border-muted-foreground/30 hover:border-muted-foreground/50"}
              `}
            >
              <input
                type="file"
                accept=".pdf,.pptx,.ppt,.xlsx,.xls,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                data-testid="input-file-replace"
              />
              <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm mb-1">
                Trascina qui il nuovo file
              </p>
              <p className="text-xs text-muted-foreground">
                PDF, PowerPoint, Excel, Word
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 border rounded-lg overflow-hidden">
                <div className="w-9 h-9 rounded border flex items-center justify-center flex-shrink-0">
                  {(() => { const Icon = getFileIcon(file.name); return <Icon className="w-4 h-4 text-muted-foreground" />; })()}
                </div>
                <div className="flex-1 min-w-0 overflow-hidden">
                  <p className="text-sm font-medium truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                {uploadState === "idle" && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="flex-shrink-0"
                    onClick={() => setFile(null)}
                    data-testid="button-remove-replace-file"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
                {uploadState === "complete" && (
                  <div className="w-8 h-8 rounded-full bg-foreground flex items-center justify-center">
                    <Check className="w-4 h-4 text-background" />
                  </div>
                )}
              </div>

              {(uploadState === "uploading" || uploadState === "saving") && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>
                      {uploadState === "uploading"
                        ? "Caricamento..."
                        : file && file.type !== "application/pdf"
                          ? "Conversione in PDF..."
                          : "Salvataggio..."}
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-1" />
                </div>
              )}

              {uploadState === "idle" && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleClose} className="flex-1">
                    Annulla
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleReplace}
                    className="flex-1"
                    data-testid="button-replace-confirm"
                  >
                    Aggiorna
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
