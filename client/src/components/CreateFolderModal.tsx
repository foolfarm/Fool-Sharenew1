import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { X, FolderPlus } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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

const DEFAULT_NDA_TEXT = `Accettando questi termini, l'utente si impegna a:

1. Non divulgare, copiare o distribuire il contenuto di questo documento a terzi
2. Utilizzare le informazioni contenute esclusivamente per gli scopi concordati
3. Mantenere la riservatezza delle informazioni per un periodo illimitato

La violazione di questi termini può comportare azioni legali.`;

interface CreateFolderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parentFolderId?: string | null;
}

export function CreateFolderModal({ open, onOpenChange, parentFolderId }: CreateFolderModalProps) {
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

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/folders", {
        name,
        color,
        parentFolderId: parentFolderId || null,
        visibility,
        accessPassword: visibility === "private" ? accessPassword : null,
        allowedEmails: visibility === "limited" ? allowedEmails : null,
        allowDownload,
        allowPrint,
        allowIndexing,
        allowCopying,
        allowEmbedding,
        requiresNda,
        requiresSignature: false,
        ndaText: requiresNda ? ndaText : null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/folders"] });
      toast({ title: "Cartella creata" });
      handleClose();
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile creare la cartella", variant: "destructive" });
    },
  });

  const handleClose = () => {
    setName("");
    setColor("#6366f1");
    setVisibility("standard");
    setAccessPassword("");
    setAllowedEmails([]);
    setEmailInput("");
    setAllowDownload(true);
    setAllowPrint(true);
    setAllowIndexing(true);
    setAllowCopying(true);
    setAllowEmbedding(false);
    setRequiresNda(false);
    setRequiresSignature(false);
    setNdaText("");
    onOpenChange(false);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderPlus className="w-5 h-5" />
            {parentFolderId ? "Nuova sottocartella" : "Nuova cartella"}
          </DialogTitle>
          <DialogDescription>
            I documenti in questa cartella erediteranno le impostazioni di condivisione
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="folder-name">Nome cartella</Label>
            <Input
              id="folder-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="es. Contratti 2025"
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

            {requiresNda && (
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
            <Button variant="outline" className="flex-1" onClick={handleClose} data-testid="button-cancel">
              Annulla
            </Button>
            <Button
              className="flex-1"
              onClick={() => createMutation.mutate()}
              disabled={!name.trim() || createMutation.isPending}
              data-testid="button-create-folder"
            >
              {createMutation.isPending ? "Creazione..." : "Crea cartella"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
