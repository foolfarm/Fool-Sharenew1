import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { X, Folder, Trash2, Send, Upload, Loader2, Plus } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Folder as FolderType } from "@shared/schema";

const DEFAULT_NDA_TEXT = `Accettando questi termini, l'utente si impegna a:

1. Non divulgare, copiare o distribuire il contenuto di questo documento a terzi
2. Utilizzare le informazioni contenute esclusivamente per gli scopi concordati
3. Mantenere la riservatezza delle informazioni per un periodo illimitato

La violazione di questi termini può comportare azioni legali.`;

const FOLDER_COLORS = [
  "#6366f1", // indigo - default
  "#ec4899", // pink
  "#f97316", // orange
  "#eab308", // yellow
  "#22c55e", // green
  "#06b6d4", // cyan
  "#8b5cf6", // purple
  "#ef4444", // red
  "#64748b", // slate
  "#78716c", // stone
];

interface EditFolderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folder: FolderType | null;
  onDelete?: () => void;
  isPro?: boolean;
}

export function EditFolderModal({ open, onOpenChange, folder, onDelete, isPro = false }: EditFolderModalProps) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [color, setColor] = useState("#6366f1");
  const [visibility, setVisibility] = useState<"standard" | "public" | "private" | "limited" | "link_only">("standard");
  const [accessPassword, setAccessPassword] = useState("");
  const [allowedEmails, setAllowedEmails] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState("");
  const [allowDownload, setAllowDownload] = useState(true);
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowIndexing, setAllowIndexing] = useState(true);
  const [allowCopying, setAllowCopying] = useState(true);
  const [allowEmbedding, setAllowEmbedding] = useState(false);
  const [requiresNda, setRequiresNda] = useState(false);
  const [requiresSignature, setRequiresSignature] = useState(false);
  const [ndaText, setNdaText] = useState("");
  const [ndaDocumentPath, setNdaDocumentPath] = useState<string | null>(null);
  const [ndaUploading, setNdaUploading] = useState(false);
  const [ndaFileName, setNdaFileName] = useState<string | null>(null);
  const [sigFields, setSigFields] = useState<Array<{key: string; type: string; label: string; page: number; top: number; left: number}>>([]);

  useEffect(() => {
    if (folder) {
      setName(folder.name);
      setColor(folder.color || "#6366f1");
      setVisibility(folder.visibility as any || "standard");
      setAccessPassword("");
      setAllowedEmails(folder.allowedEmails || []);
      setAllowDownload(folder.allowDownload);
      setAllowPrint(folder.allowPrint);
      setAllowIndexing(folder.allowIndexing);
      setAllowCopying(folder.allowCopying);
      setAllowEmbedding(folder.allowEmbedding ?? false);
      setRequiresNda(folder.requiresNda);
      setRequiresSignature(folder.requiresSignature ?? false);
      setNdaText(folder.ndaText || (folder.requiresNda ? DEFAULT_NDA_TEXT : ""));
      setNdaDocumentPath(folder.ndaDocumentPath || null);
      setNdaFileName(folder.ndaDocumentPath ? "Documento NDA caricato" : null);
      if (folder.signatureFields) {
        try { setSigFields(JSON.parse(folder.signatureFields)); } catch { setSigFields([]); }
      } else {
        setSigFields([]);
      }
    }
  }, [folder]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!folder) return;
      await apiRequest("PATCH", `/api/folders/${folder.id}`, {
        name,
        color,
        visibility,
        ...(visibility === "private" && accessPassword ? { accessPassword } : visibility !== "private" ? { accessPassword: null } : {}),
        allowedEmails: visibility === "limited" ? allowedEmails : null,
        allowDownload,
        allowPrint,
        allowIndexing,
        allowCopying,
        allowEmbedding,
        requiresNda,
        requiresSignature: false,
        ndaText: requiresNda ? ndaText : null,
        ndaDocumentPath: null,
        signatureFields: null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/folders"] });
      toast({ title: "Cartella aggiornata" });
      if (visibility === "limited" && allowedEmails.length > 0 && folder) {
        sendInvitesMutation.mutate();
      }
      onOpenChange(false);
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile aggiornare la cartella", variant: "destructive" });
    },
  });

  const sendInvitesMutation = useMutation({
    mutationFn: async () => {
      if (!folder) return;
      const res = await apiRequest("POST", `/api/folders/${folder.id}/send-invitations`);
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Inviti inviati", description: `Inviati ${data.sent} su ${data.total} email` });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile inviare gli inviti", variant: "destructive" });
    },
  });

  const handleNdaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      toast({ title: "Errore", description: "Il documento NDA deve essere un file PDF", variant: "destructive" });
      return;
    }
    setNdaUploading(true);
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
      setNdaDocumentPath(objectPath);
      setNdaFileName(file.name);
      toast({ title: "NDA caricato" });
    } catch (error) {
      toast({ title: "Errore", description: "Impossibile caricare il documento NDA", variant: "destructive" });
    } finally {
      setNdaUploading(false);
    }
  };

  const addEmail = () => {
    const trimmed = emailInput.trim().toLowerCase();
    if (trimmed && !allowedEmails.includes(trimmed) && trimmed.includes("@")) {
      setAllowedEmails([...allowedEmails, trimmed]);
      setEmailInput("");
    }
  };

  const removeEmail = (email: string) => {
    setAllowedEmails(allowedEmails.filter((e) => e !== email));
  };

  if (!folder) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Folder className="w-5 h-5" />
            Modifica cartella
          </DialogTitle>
          <DialogDescription>
            Le modifiche si applicheranno a tutti i documenti nella cartella
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="folder-name">Nome cartella</Label>
            <Input
              id="folder-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="input-folder-name"
            />
          </div>

          <div className="space-y-2">
            <Label>Colore cartella</Label>
            <div className="flex flex-wrap gap-2">
              {FOLDER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${color === c ? "border-foreground scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: c }}
                  onClick={() => setColor(c)}
                  data-testid={`color-${c.replace("#", "")}`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Visibilità</Label>
            <Select value={visibility} onValueChange={(v) => setVisibility(v as any)}>
              <SelectTrigger data-testid="select-visibility">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard - Richiede registrazione (Sicurezza Base)</SelectItem>
                <SelectItem value="public">Public - Chiunque con il link (Meno Sicuro)</SelectItem>
                <SelectItem value="link_only">Link Only - Solo download, no visualizzazione</SelectItem>
                <SelectItem value="private">Private - Protetto da password (Sicurezza Media)</SelectItem>
                <SelectItem value="limited">Limited - Solo email specifiche (Massima Sicurezza)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {visibility === "private" && (
            <div className="space-y-2">
              <Label htmlFor="folder-password">Password di accesso</Label>
              <Input
                id="folder-password"
                type="password"
                value={accessPassword}
                onChange={(e) => setAccessPassword(e.target.value)}
                placeholder="Inserisci password"
                data-testid="input-folder-password"
              />
            </div>
          )}

          {visibility === "limited" && (
            <div className="space-y-2">
              <Label>Email autorizzate</Label>
              <div className="flex gap-2">
                <Input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addEmail())}
                  placeholder="email@esempio.com"
                  data-testid="input-allowed-email"
                />
                <Button type="button" variant="outline" onClick={addEmail} data-testid="button-add-email">
                  Aggiungi
                </Button>
              </div>
              {allowedEmails.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {allowedEmails.map((email) => (
                    <Badge key={email} variant="secondary" className="gap-1">
                      {email}
                      <button onClick={() => removeEmail(email)} className="hover:text-destructive">
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
              {allowedEmails.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => sendInvitesMutation.mutate()}
                  disabled={sendInvitesMutation.isPending}
                  className="mt-2"
                  data-testid="button-send-invites"
                >
                  <Send className="w-4 h-4 mr-1" />
                  {sendInvitesMutation.isPending ? "Invio..." : "Invia inviti"}
                </Button>
              )}
            </div>
          )}

          <div className="border-t pt-4 space-y-3">
            <p className="text-sm font-medium">Permessi</p>
            
            <div className="flex items-center justify-between">
              <Label htmlFor="allow-download" className="cursor-pointer">Consenti download</Label>
              <Switch
                id="allow-download"
                checked={allowDownload}
                onCheckedChange={setAllowDownload}
                data-testid="switch-allow-download"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="allow-print" className="cursor-pointer">Consenti stampa</Label>
              <Switch
                id="allow-print"
                checked={allowPrint}
                onCheckedChange={setAllowPrint}
                data-testid="switch-allow-print"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="allow-indexing" className="cursor-pointer">Consenti indicizzazione</Label>
              <Switch
                id="allow-indexing"
                checked={allowIndexing}
                onCheckedChange={setAllowIndexing}
                data-testid="switch-allow-indexing"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="allow-copying" className="cursor-pointer">Consenti copia testo</Label>
              <Switch
                id="allow-copying"
                checked={allowCopying}
                onCheckedChange={setAllowCopying}
                data-testid="switch-allow-copying"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="allow-embedding" className="cursor-pointer">Consenti incorporamento</Label>
              <Switch
                id="allow-embedding"
                checked={allowEmbedding}
                onCheckedChange={setAllowEmbedding}
                data-testid="switch-allow-embedding"
              />
            </div>
          </div>

          <div className="border-t pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="requires-nda" className="cursor-pointer">Richiedi accettazione NDA</Label>
              <Switch
                id="requires-nda"
                checked={requiresNda}
                onCheckedChange={(checked) => {
                  setRequiresNda(checked);
                  if (!checked) setRequiresSignature(false);
                  if (checked && !ndaText) setNdaText(DEFAULT_NDA_TEXT);
                }}
                data-testid="switch-requires-nda"
              />
            </div>

            <div className="flex items-center justify-between opacity-50">
              <div>
                <Label htmlFor="requires-signature" className="cursor-pointer">Richiedi firma elettronica <span className="text-[10px] ml-1 text-muted-foreground">(Coming soon)</span></Label>
                <p className="text-xs text-muted-foreground">Firma elettronica legalmente valida tramite SignatureAPI</p>
              </div>
              <Switch
                id="requires-signature"
                checked={false}
                disabled
                data-testid="switch-requires-signature"
              />
            </div>

            {requiresSignature && (
              <div className="p-3 border rounded-lg space-y-3 opacity-50 pointer-events-none">
                <Label>Documento NDA (PDF) <span className="text-[10px] ml-1 text-muted-foreground">(Coming soon)</span></Label>
                <p className="text-xs text-muted-foreground">
                  Carica il tuo documento NDA in formato PDF. Aggiungi il testo [[signer_signature]] nel PDF dove vuoi che appaia la firma.
                </p>
                <div className="flex items-center gap-2">
                  <label className="flex-1">
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={handleNdaUpload}
                      data-testid="input-nda-upload"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={(e) => {
                        const input = (e.currentTarget.parentElement as HTMLLabelElement).querySelector('input');
                        input?.click();
                      }}
                      disabled={ndaUploading}
                      data-testid="button-upload-nda"
                    >
                      {ndaUploading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Caricamento...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          {ndaFileName ? "Sostituisci NDA" : "Carica NDA"}
                        </>
                      )}
                    </Button>
                  </label>
                  {ndaFileName && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setNdaDocumentPath(null);
                        setNdaFileName(null);
                      }}
                      data-testid="button-remove-nda"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
                {ndaFileName && (
                  <p className="text-xs text-muted-foreground">{ndaFileName}</p>
                )}
              </div>
            )}

            {requiresSignature && ndaFileName && (
              <div className="p-3 border rounded-lg space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Label>Campi firma nel PDF</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const newField = {
                        key: `field_${Date.now()}`,
                        type: "signature" as const,
                        label: "",
                        page: 1,
                        top: 600,
                        left: 72,
                      };
                      setSigFields([...sigFields, newField]);
                    }}
                    data-testid="button-add-signature-field"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Aggiungi campo
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Configura i campi che il firmatario dovrà compilare nel PDF. Specifica tipo, pagina e posizione (in punti PDF, A4 = 595x842).
                </p>
                {sigFields.length === 0 && (
                  <p className="text-xs text-muted-foreground italic">
                    Nessun campo configurato. Se il PDF contiene [[signer_signature]], verrà rilevato automaticamente.
                  </p>
                )}
                {sigFields.map((field, index) => (
                  <div key={field.key} className="p-2 border rounded-md space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-medium">Campo {index + 1}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setSigFields(sigFields.filter((_, i) => i !== index));
                        }}
                        data-testid={`button-remove-field-${index}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-muted-foreground">Tipo</label>
                        <Select
                          value={field.type}
                          onValueChange={(v) => {
                            const updated = [...sigFields];
                            updated[index] = { ...updated[index], type: v };
                            setSigFields(updated);
                          }}
                        >
                          <SelectTrigger data-testid={`select-field-type-${index}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="signature">Firma</SelectItem>
                            <SelectItem value="text_input">Campo testo</SelectItem>
                            <SelectItem value="initials">Iniziali</SelectItem>
                            <SelectItem value="recipient_name">Nome firmatario</SelectItem>
                            <SelectItem value="recipient_email">Email firmatario</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Etichetta</label>
                        <Input
                          value={field.label}
                          onChange={(e) => {
                            const updated = [...sigFields];
                            updated[index] = { ...updated[index], label: e.target.value };
                            setSigFields(updated);
                          }}
                          placeholder="es. Firma"
                          data-testid={`input-field-label-${index}`}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-xs text-muted-foreground">Pagina</label>
                        <Input
                          type="number"
                          min={1}
                          value={field.page}
                          onChange={(e) => {
                            const updated = [...sigFields];
                            updated[index] = { ...updated[index], page: parseInt(e.target.value) || 1 };
                            setSigFields(updated);
                          }}
                          data-testid={`input-field-page-${index}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Dall'alto (pt)</label>
                        <Input
                          type="number"
                          min={0}
                          value={field.top}
                          onChange={(e) => {
                            const updated = [...sigFields];
                            updated[index] = { ...updated[index], top: parseInt(e.target.value) || 0 };
                            setSigFields(updated);
                          }}
                          data-testid={`input-field-top-${index}`}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Da sinistra (pt)</label>
                        <Input
                          type="number"
                          min={0}
                          value={field.left}
                          onChange={(e) => {
                            const updated = [...sigFields];
                            updated[index] = { ...updated[index], left: parseInt(e.target.value) || 0 };
                            setSigFields(updated);
                          }}
                          data-testid={`input-field-left-${index}`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {requiresNda && !requiresSignature && (
              <div className="space-y-2">
                <Label htmlFor="nda-text">Testo NDA</Label>
                <Textarea
                  id="nda-text"
                  value={ndaText}
                  onChange={(e) => setNdaText(e.target.value)}
                  placeholder="Inserisci il testo dell'accordo di riservatezza..."
                  rows={4}
                  data-testid="textarea-nda-text"
                />
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-4">
            {onDelete && (
              <Button
                variant="outline"
                size="icon"
                onClick={onDelete}
                className="text-destructive hover:text-destructive"
                data-testid="button-delete-folder"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} data-testid="button-cancel">
              Annulla
            </Button>
            <Button
              className="flex-1"
              onClick={() => updateMutation.mutate()}
              disabled={!name.trim() || updateMutation.isPending}
              data-testid="button-save-folder"
            >
              {updateMutation.isPending ? "Salvataggio..." : "Salva"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
