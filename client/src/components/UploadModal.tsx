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
import { Upload, FileText, X, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploadComplete: () => void;
}

type UploadState = "idle" | "uploading" | "saving" | "complete" | "error";

export function UploadModal({ open, onOpenChange, onUploadComplete }: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const { toast } = useToast();

  const resetState = useCallback(() => {
    setFile(null);
    setTitle("");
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
    if (droppedFile && droppedFile.type === "application/pdf") {
      setFile(droppedFile);
      setTitle(droppedFile.name.replace(/\.pdf$/i, ""));
    } else {
      toast({
        title: "Formato non valido",
        description: "Per favore carica solo file PDF",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type === "application/pdf") {
        setFile(selectedFile);
        setTitle(selectedFile.name.replace(/\.pdf$/i, ""));
      } else {
        toast({
          title: "Formato non valido",
          description: "Per favore carica solo file PDF",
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
        }),
      });

      if (!saveResponse.ok) {
        throw new Error("Impossibile salvare il documento");
      }

      setProgress(100);
      setUploadState("complete");

      toast({
        title: "Documento caricato",
        description: "Il tuo documento è stato caricato con successo",
      });

      setTimeout(() => {
        resetState();
        onOpenChange(false);
        onUploadComplete();
      }, 1000);
    } catch (error) {
      setUploadState("error");
      toast({
        title: "Errore di caricamento",
        description: error instanceof Error ? error.message : "Si è verificato un errore",
        variant: "destructive",
      });
    }
  }, [file, title, toast, resetState, onOpenChange, onUploadComplete]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Carica Documento</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!file ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`
                relative border-2 border-dashed rounded-lg p-8 text-center transition-colors
                ${dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"}
              `}
            >
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                data-testid="input-file-upload"
              />
              <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-4" />
              <p className="text-sm font-medium mb-1">
                Trascina qui il tuo PDF
              </p>
              <p className="text-xs text-muted-foreground">
                oppure clicca per selezionare
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <div className="w-10 h-10 rounded bg-primary/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                {uploadState === "idle" && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => setFile(null)}
                    data-testid="button-remove-file"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
                {uploadState === "complete" && (
                  <div className="w-8 h-8 rounded-full bg-chart-3 flex items-center justify-center">
                    <Check className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>

              {uploadState === "idle" && (
                <div className="space-y-2">
                  <Label htmlFor="title">Titolo del documento</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Inserisci un titolo"
                    data-testid="input-document-title"
                  />
                </div>
              )}

              {(uploadState === "uploading" || uploadState === "saving") && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>{uploadState === "uploading" ? "Caricamento..." : "Salvataggio..."}</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} />
                </div>
              )}

              {uploadState === "idle" && (
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleClose} className="flex-1">
                    Annulla
                  </Button>
                  <Button
                    onClick={handleUpload}
                    disabled={!title.trim()}
                    className="flex-1"
                    data-testid="button-upload-confirm"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Carica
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
