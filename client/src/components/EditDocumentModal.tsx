import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Trash2, Upload, Send, X, Plus, Folder as FolderIcon, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import type { Document, Folder, Tag } from "@shared/schema";

const DEFAULT_NDA_TEXT = `Accettando questi termini, l'utente si impegna a:

1. Non divulgare, copiare o distribuire il contenuto di questo documento a terzi
2. Utilizzare le informazioni contenute esclusivamente per gli scopi concordati
3. Mantenere la riservatezza delle informazioni per un periodo illimitato

La violazione di questi termini può comportare azioni legali.`;

const updateDocumentSchema = z.object({
  originalFilename: z.string().min(1, "Filename is required"),
  folderId: z.string().nullable().optional(),
  visibility: z.enum(["standard", "public", "private", "limited", "link_only"]),
  accessPassword: z.string().nullable().optional(),
  allowedEmails: z.array(z.string().email()).nullable().optional(),
  requiresNda: z.boolean(),
  requiresSignature: z.boolean(),
  ndaText: z.string().nullable().optional(),
  ndaDocumentPath: z.string().nullable().optional(),
  allowDownload: z.boolean(),
  allowPrint: z.boolean(),
  allowIndexing: z.boolean(),
  allowCopying: z.boolean(),
  allowEmbedding: z.enum(["any", "none"]),
  signatureFields: z.string().nullable().optional(),
  ndaTemplateFields: z.string().nullable().optional(),
});

export type UpdateDocumentData = z.infer<typeof updateDocumentSchema>;

interface EditDocumentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  document: Document | null;
  folders?: Folder[];
  onSave: (data: UpdateDocumentData) => void;
  onDelete: () => void;
  isPending?: boolean;
  isPro?: boolean;
}

export function EditDocumentModal({
  open,
  onOpenChange,
  document,
  folders = [],
  onSave,
  onDelete,
  isPending = false,
  isPro = false,
}: EditDocumentModalProps) {
  const { toast } = useToast();
  const [emailInput, setEmailInput] = useState("");
  const [ndaUploading, setNdaUploading] = useState(false);
  const [ndaFileName, setNdaFileName] = useState<string | null>(null);
  const [sigFields, setSigFields] = useState<Array<{key: string; type: string; label: string; page: number; top: number; left: number}>>([]);

  const { data: userTags } = useQuery<Tag[]>({
    queryKey: ["/api/tags"],
  });

  const { data: documentTagsData, refetch: refetchDocTags } = useQuery<Tag[]>({
    queryKey: ["/api/documents", document?.id, "tags"],
    queryFn: async () => {
      if (!document) return [];
      const res = await fetch(`/api/documents/${document.id}/tags`, { credentials: "include" });
      return res.json();
    },
    enabled: !!document,
  });

  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#6366f1");

  const createTagMutation = useMutation({
    mutationFn: async (data: { name: string; color: string }) => {
      const res = await apiRequest("POST", "/api/tags", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      setNewTagName("");
    },
  });

  const toggleTagMutation = useMutation({
    mutationFn: async (tagIds: string[]) => {
      if (!document) return;
      await apiRequest("PUT", `/api/documents/${document.id}/tags`, { tagIds });
    },
    onSuccess: () => {
      refetchDocTags();
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
    },
  });

  const deleteTagMutation = useMutation({
    mutationFn: async (tagId: string) => {
      await apiRequest("DELETE", `/api/tags/${tagId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      refetchDocTags();
      queryClient.invalidateQueries({ queryKey: ["/api/documents"] });
    },
  });

  const form = useForm<UpdateDocumentData>({
    resolver: zodResolver(updateDocumentSchema),
    defaultValues: {
      originalFilename: "",
      folderId: null,
      visibility: "standard",
      accessPassword: null,
      allowedEmails: [],
      requiresNda: false,
      requiresSignature: false,
      ndaText: null,
      ndaDocumentPath: null,
      allowDownload: false,
      allowPrint: false,
      allowIndexing: false,
      allowCopying: false,
      allowEmbedding: "none",
      signatureFields: null,
      ndaTemplateFields: null,
    },
  });

  const visibility = form.watch("visibility");
  const requiresNda = form.watch("requiresNda");
  const requiresSignature = form.watch("requiresSignature");
  const allowedEmails = form.watch("allowedEmails") || [];

  const sendInvitationsMutation = useMutation({
    mutationFn: async () => {
      if (!document) throw new Error("No document");
      const res = await apiRequest("POST", `/api/documents/${document.id}/send-invitations`);
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Invitations sent",
        description: `${data.sent} of ${data.total} emails sent successfully`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send invitations",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (document && open) {
      const filenameWithoutExt = document.originalFilename.replace(/\.[^.]+$/, "");
      
      setNdaFileName(document.ndaDocumentPath ? "Documento NDA caricato" : null);
      form.reset({
        originalFilename: filenameWithoutExt,
        folderId: document.folderId || null,
        visibility: (document.visibility as "standard" | "public" | "private" | "limited" | "link_only") || "standard",
        accessPassword: null,
        allowedEmails: document.allowedEmails || [],
        requiresNda: document.requiresNda,
        requiresSignature: document.requiresSignature ?? false,
        ndaText: document.ndaText || (document.requiresNda ? DEFAULT_NDA_TEXT : null),
        ndaDocumentPath: document.ndaDocumentPath || null,
        allowDownload: document.allowDownload,
        allowPrint: document.allowPrint,
        allowIndexing: document.allowIndexing,
        allowCopying: document.allowCopying,
        allowEmbedding: document.allowEmbedding ? "any" : "none",
        signatureFields: document.signatureFields || null,
        ndaTemplateFields: (document as any).ndaTemplateFields || null,
      });
      if (document.signatureFields) {
        try { setSigFields(JSON.parse(document.signatureFields)); } catch { setSigFields([]); }
      } else {
        setSigFields([]);
      }
    }
  }, [document, open, form]);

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
      form.setValue("ndaDocumentPath", objectPath);
      setNdaFileName(file.name);
      toast({ title: "NDA caricato", description: "Il documento NDA è stato caricato con successo" });

      try {
        const detectRes = await apiRequest("POST", "/api/documents/detect-nda-fields", {
          ndaDocumentPath: objectPath,
        });
        const detectData = await detectRes.json();
        if (detectData.fields && detectData.fields.length > 0) {
          (form as any).setValue("ndaTemplateFields", JSON.stringify(detectData.fields));
          toast({ title: "Campi rilevati", description: `${detectData.fields.length} campi template trovati nel documento NDA` });
        }
      } catch (detectError) {
        console.warn("Template field detection failed:", detectError);
      }
    } catch (error) {
      toast({ title: "Errore", description: "Impossibile caricare il documento NDA", variant: "destructive" });
    } finally {
      setNdaUploading(false);
    }
  };

  const handleSubmit = (data: UpdateDocumentData) => {
    data.requiresSignature = false;
    data.signatureFields = null;
    data.ndaTemplateFields = null;
    data.ndaDocumentPath = null;
    onSave(data);
  };

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this document?")) {
      onDelete();
    }
  };

  const handleReplace = () => {
    toast({ title: "Coming soon" });
  };

  const addEmail = () => {
    const email = emailInput.trim().toLowerCase();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const current = form.getValues("allowedEmails") || [];
      if (!current.includes(email)) {
        form.setValue("allowedEmails", [...current, email]);
      }
      setEmailInput("");
    }
  };

  const removeEmail = (email: string) => {
    const current = form.getValues("allowedEmails") || [];
    form.setValue("allowedEmails", current.filter(e => e !== email));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogDescription className="sr-only">
          Edit document settings
        </DialogDescription>
        <DialogHeader>
          <DialogTitle>Edit Document</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="originalFilename"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Filename</FormLabel>
                  <div className="flex items-center gap-2">
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Document name"
                        data-testid="input-filename"
                      />
                    </FormControl>
                    <span className="text-sm text-muted-foreground">
                      {document?.originalFilename?.match(/\.[^.]+$/)?.[0] || ".pdf"}
                    </span>
                  </div>
                </FormItem>
              )}
            />

            {isPro && folders.length > 0 && (
              <FormField
                control={form.control}
                name="folderId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Folder</FormLabel>
                    <FormControl>
                      <Select
                        value={field.value || "none"}
                        onValueChange={(v) => field.onChange(v === "none" ? null : v)}
                      >
                        <SelectTrigger data-testid="select-folder">
                          <SelectValue placeholder="No folder" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">
                            <span className="flex items-center gap-2">
                              No folder
                            </span>
                          </SelectItem>
                          {folders.map((folder) => (
                            <SelectItem key={folder.id} value={folder.id}>
                              <span className="flex items-center gap-2">
                                <FolderIcon className="w-3 h-3" />
                                {folder.name}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription className="text-xs">
                      Documents in a folder inherit its sharing settings
                    </FormDescription>
                  </FormItem>
                )}
              />
            )}

            {isPro && (<>
            <FormField
              control={form.control}
              name="visibility"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Visibility</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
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
                  </FormControl>
                </FormItem>
              )}
            />

            {visibility === "private" && (
              <FormField
                control={form.control}
                name="accessPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Access Password</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value || ""}
                        type="password"
                        placeholder="Enter password"
                        data-testid="input-access-password"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            )}

            {visibility === "limited" && (
              <FormItem>
                <FormLabel>Allowed Emails</FormLabel>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="Add email address"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addEmail();
                        }
                      }}
                      data-testid="input-add-email"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={addEmail}
                      data-testid="button-add-email"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  {allowedEmails.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {allowedEmails.map((email) => (
                        <Badge key={email} variant="secondary" className="gap-1">
                          {email}
                          <button
                            type="button"
                            onClick={() => removeEmail(email)}
                            className="hover:bg-muted rounded-full"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                      ))}
                    </div>
                  )}
                  {document && document.visibility === "limited" && allowedEmails.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => sendInvitationsMutation.mutate()}
                      disabled={sendInvitationsMutation.isPending}
                      className="w-full"
                      data-testid="button-send-invitations"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      {sendInvitationsMutation.isPending ? "Sending..." : "Send Invitations"}
                    </Button>
                  )}
                </div>
              </FormItem>
            )}
            </>)}

            {isPro && (<>
            <FormField
              control={form.control}
              name="requiresNda"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <FormLabel className="text-base">Richiedi accettazione NDA</FormLabel>
                    <FormDescription className="text-xs">
                      Il visitatore compila un form con nome, email e cellulare e accetta i termini
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={(checked) => {
                        field.onChange(checked);
                        if (checked) {
                          form.setValue("requiresSignature", false);
                          if (!form.getValues("ndaText")) {
                            form.setValue("ndaText", DEFAULT_NDA_TEXT);
                          }
                        }
                      }}
                      data-testid="switch-requires-nda"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="requiresSignature"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between p-3 border rounded-lg opacity-50">
                  <div>
                    <FormLabel className="text-base">Richiedi firma NDA <Badge variant="outline" className="ml-2 text-[10px]">Coming soon</Badge></FormLabel>
                    <FormDescription className="text-xs">
                      Firma elettronica legalmente valida tramite SignatureAPI
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={false}
                      disabled
                      data-testid="switch-requires-signature"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {requiresSignature && (
              <div className="p-3 border rounded-lg space-y-3 opacity-50 pointer-events-none">
                <Label>Documento NDA personalizzato (opzionale) <Badge variant="outline" className="ml-2 text-[10px]">Coming soon</Badge></Label>
                <p className="text-xs text-muted-foreground">
                  Se non carichi un documento, verrà utilizzato il template NDA standard bilingue (IT/EN) con i dati della tua azienda compilati automaticamente dalle impostazioni del profilo. Puoi caricare un tuo PDF personalizzato con il testo [[signer_signature]] dove vuoi che appaia la firma.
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
                        form.setValue("ndaDocumentPath", null);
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
                      const updated = [...sigFields, newField];
                      setSigFields(updated);
                      form.setValue("signatureFields", JSON.stringify(updated));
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
                    Nessun campo configurato. Se il PDF contiene [[signer_signature]], verrà rilevato automaticamente. Altrimenti, aggiungi campi manualmente.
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
                          const updated = sigFields.filter((_, i) => i !== index);
                          setSigFields(updated);
                          form.setValue("signatureFields", updated.length > 0 ? JSON.stringify(updated) : null);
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
                            form.setValue("signatureFields", JSON.stringify(updated));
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
                            form.setValue("signatureFields", JSON.stringify(updated));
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
                            form.setValue("signatureFields", JSON.stringify(updated));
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
                            form.setValue("signatureFields", JSON.stringify(updated));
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
                            form.setValue("signatureFields", JSON.stringify(updated));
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
              <FormField
                control={form.control}
                name="ndaText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Testo NDA</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value || ""}
                        placeholder="Inserisci il testo dell'accordo di riservatezza..."
                        className="min-h-[100px]"
                        data-testid="textarea-nda-text"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            )}
            </>)}

            {isPro && (<>
            <FormField
              control={form.control}
              name="allowDownload"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <FormLabel className="text-base">Allow downloading</FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-allow-download"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="allowPrint"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <FormLabel className="text-base">Allow printing</FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-allow-print"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="allowIndexing"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <FormLabel className="text-base">
                      Allow indexing by search engines
                    </FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-allow-indexing"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="allowCopying"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <FormLabel className="text-base">Allow copying text</FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      data-testid="switch-allow-copying"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="allowEmbedding"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allow embedding</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger data-testid="select-allow-embedding">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any website</SelectItem>
                        <SelectItem value="none">None</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                </FormItem>
              )}
            />
            </>)}

            <div className="space-y-3">
              <label className="text-sm font-medium">Tag</label>
              <div className="flex flex-wrap gap-2">
                {(userTags || []).map((tag) => {
                  const isAssigned = (documentTagsData || []).some(dt => dt.id === tag.id);
                  return (
                    <div key={tag.id} className="flex items-center gap-0.5">
                      <Badge
                        variant={isAssigned ? "default" : "outline"}
                        className="cursor-pointer toggle-elevate"
                        style={{
                          backgroundColor: isAssigned ? tag.color : undefined,
                          borderColor: tag.color,
                          color: isAssigned ? 'white' : tag.color,
                        }}
                        onClick={() => {
                          const currentIds = (documentTagsData || []).map(dt => dt.id);
                          const newIds = isAssigned
                            ? currentIds.filter(id => id !== tag.id)
                            : [...currentIds, tag.id];
                          toggleTagMutation.mutate(newIds);
                        }}
                        data-testid={`badge-tag-toggle-${tag.id}`}
                      >
                        {tag.name}
                      </Badge>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-5 w-5"
                        onClick={() => {
                          if (confirm(`Eliminare il tag "${tag.name}"?`)) {
                            deleteTagMutation.mutate(tag.id);
                          }
                        }}
                        data-testid={`button-delete-tag-${tag.id}`}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newTagColor}
                  onChange={(e) => setNewTagColor(e.target.value)}
                  className="w-8 h-8 rounded cursor-pointer border-0"
                  data-testid="input-tag-color"
                />
                <Input
                  placeholder="Nuovo tag..."
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newTagName.trim()) {
                      e.preventDefault();
                      createTagMutation.mutate({ name: newTagName.trim(), color: newTagColor });
                    }
                  }}
                  className="flex-1"
                  data-testid="input-new-tag-name"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (newTagName.trim()) {
                      createTagMutation.mutate({ name: newTagName.trim(), color: newTagColor });
                    }
                  }}
                  disabled={!newTagName.trim() || createTagMutation.isPending}
                  data-testid="button-create-tag"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between sm:space-x-2 pt-6">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={isPending}
                data-testid="button-delete-document"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>

              <div className="flex gap-2 sm:flex-row flex-col-reverse">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleReplace}
                  disabled={isPending}
                  data-testid="button-replace-document"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Replace
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                  disabled={isPending}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  size="sm"
                  disabled={isPending}
                  data-testid="button-save-document"
                >
                  {isPending ? "Saving..." : "Save"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
