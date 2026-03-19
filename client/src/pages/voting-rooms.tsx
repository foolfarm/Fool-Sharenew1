import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Plus, Vote, Share2, Copy, Trash2, Users, CheckCircle2, XCircle, X } from "lucide-react";
import type { VotingRoom } from "@shared/schema";

export default function VotingRoomsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [voteType, setVoteType] = useState("yes_no");
  const [customOptions, setCustomOptions] = useState<string[]>(["", ""]);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);

  const { data: rooms, isLoading } = useQuery<VotingRoom[]>({
    queryKey: ["/api/voting-rooms"],
  });

  const { data: roomDetail } = useQuery<any>({
    queryKey: ["/api/voting-rooms", selectedRoom],
    enabled: !!selectedRoom,
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/voting-rooms", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/voting-rooms"] });
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      setVoteType("yes_no");
      setCustomOptions(["", ""]);
      toast({ title: "Voting Room creata" });
    },
    onError: () => {
      toast({ title: "Errore nella creazione", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/voting-rooms/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/voting-rooms"] });
      setSelectedRoom(null);
      toast({ title: "Voting Room eliminata" });
    },
    onError: () => {
      toast({ title: "Errore nell'eliminazione", variant: "destructive" });
    },
  });

  const closeMutation = useMutation({
    mutationFn: async ({ id, ...body }: { id: string; status?: string; showInMarketplace?: boolean }) => {
      const res = await apiRequest("PATCH", `/api/voting-rooms/${id}`, body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/voting-rooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/voting-rooms", selectedRoom] });
      toast({ title: "Stato aggiornato" });
    },
    onError: () => {
      toast({ title: "Errore nell'aggiornamento", variant: "destructive" });
    },
  });

  const handleCreate = () => {
    if (!title.trim()) return;
    const options = voteType === "custom" ? customOptions.filter(o => o.trim()) : undefined;
    if (voteType === "custom" && (!options || options.length < 2)) {
      toast({ title: "Servono almeno 2 opzioni", variant: "destructive" });
      return;
    }
    createMutation.mutate({ title, description, voteType, options });
  };

  const copyLink = (shareId: string) => {
    const base = window.location.origin;
    navigator.clipboard.writeText(`${base}/v/${shareId}`);
    toast({ title: "Link copiato!" });
  };

  const getOptions = (room: any): string[] => {
    if (room.voteType === "yes_no") return ["Sì", "No"];
    if (room.options) {
      try { return JSON.parse(room.options); } catch { return []; }
    }
    return [];
  };

  const getVoteCounts = (roomData: any) => {
    const opts = getOptions(roomData);
    const counts: Record<string, number> = {};
    opts.forEach(o => { counts[o] = 0; });
    if (roomData.votes) {
      roomData.votes.forEach((v: any) => {
        counts[v.choice] = (counts[v.choice] || 0) + 1;
      });
    }
    return counts;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard")} data-testid="button-back-dashboard">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Vote className="w-6 h-6" />
                Voting Rooms
              </h1>
              <p className="text-sm text-muted-foreground">Crea votazioni e condividile</p>
            </div>
          </div>
          <Button onClick={() => setCreateOpen(true)} data-testid="button-create-voting-room">
            <Plus className="w-4 h-4 mr-1" />
            Nuova Votazione
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Caricamento...</div>
        ) : !rooms || rooms.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Vote className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Nessuna Voting Room</h3>
              <p className="text-muted-foreground mb-4">Crea la tua prima votazione per iniziare</p>
              <Button onClick={() => setCreateOpen(true)} data-testid="button-create-first-voting-room">
                <Plus className="w-4 h-4 mr-1" />
                Crea Votazione
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {rooms.map((room) => (
              <Card
                key={room.id}
                className="cursor-pointer hover-elevate transition-all"
                onClick={() => setSelectedRoom(room.id)}
                data-testid={`voting-room-card-${room.id}`}
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-base font-semibold truncate">{room.title}</h3>
                        <Badge variant={room.status === "active" ? "default" : "secondary"} data-testid={`badge-voting-status-${room.id}`}>
                          {room.status === "active" ? "Attiva" : "Chiusa"}
                        </Badge>
                      </div>
                      {room.description && (
                        <p className="text-sm text-muted-foreground line-clamp-1">{room.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        Tipo: {room.voteType === "yes_no" ? "Sì / No" : "Opzioni personalizzate"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 ml-3">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => { e.stopPropagation(); copyLink(room.shareId); }}
                        data-testid={`button-copy-voting-link-${room.id}`}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(room.id); }}
                        data-testid={`button-delete-voting-room-${room.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nuova Voting Room</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Oggetto del voto *</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Es. Approvazione bilancio 2025"
                  data-testid="input-voting-title"
                />
              </div>
              <div>
                <Label>Descrizione (opzionale)</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descrizione aggiuntiva..."
                  rows={3}
                  data-testid="input-voting-description"
                />
              </div>
              <div>
                <Label>Tipo di voto</Label>
                <Select value={voteType} onValueChange={setVoteType}>
                  <SelectTrigger data-testid="select-vote-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes_no">Sì / No</SelectItem>
                    <SelectItem value="custom">Opzioni personalizzate</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {voteType === "custom" && (
                <div className="space-y-2">
                  <Label>Opzioni di risposta</Label>
                  {customOptions.map((opt, idx) => (
                    <div key={idx} className="flex gap-2">
                      <Input
                        value={opt}
                        onChange={(e) => {
                          const updated = [...customOptions];
                          updated[idx] = e.target.value;
                          setCustomOptions(updated);
                        }}
                        placeholder={`Opzione ${idx + 1}`}
                        data-testid={`input-custom-option-${idx}`}
                      />
                      {customOptions.length > 2 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 shrink-0"
                          onClick={() => setCustomOptions(customOptions.filter((_, i) => i !== idx))}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCustomOptions([...customOptions, ""])}
                    data-testid="button-add-option"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Aggiungi opzione
                  </Button>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Annulla</Button>
              <Button onClick={handleCreate} disabled={createMutation.isPending} data-testid="button-confirm-create-voting">
                {createMutation.isPending ? "Creazione..." : "Crea Votazione"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={!!selectedRoom} onOpenChange={() => setSelectedRoom(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            {roomDetail && (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between">
                    <DialogTitle className="text-xl">{roomDetail.title}</DialogTitle>
                    <Badge variant={roomDetail.status === "active" ? "default" : "secondary"}>
                      {roomDetail.status === "active" ? "Attiva" : "Chiusa"}
                    </Badge>
                  </div>
                  {roomDetail.description && (
                    <p className="text-sm text-muted-foreground">{roomDetail.description}</p>
                  )}
                </DialogHeader>

                <div className="flex items-center gap-2 mb-4">
                  <Button variant="outline" size="sm" onClick={() => copyLink(roomDetail.shareId)} data-testid="button-copy-detail-link">
                    <Share2 className="w-4 h-4 mr-1" />
                    Copia Link
                  </Button>
                  {roomDetail.status === "active" ? (
                    <Button variant="outline" size="sm" onClick={() => closeMutation.mutate({ id: roomDetail.id, status: "closed" })} data-testid="button-close-voting">
                      <XCircle className="w-4 h-4 mr-1" />
                      Chiudi Votazione
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => closeMutation.mutate({ id: roomDetail.id, status: "active" })} data-testid="button-reopen-voting">
                      <CheckCircle2 className="w-4 h-4 mr-1" />
                      Riapri Votazione
                    </Button>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-lg border p-3 mb-4">
                  <div className="space-y-0.5 pr-4">
                    <p className="text-sm font-medium">Mostra in Progetti pubblicati</p>
                    <p className="text-xs text-muted-foreground">La votazione sarà visibile nella pagina pubblica dei progetti</p>
                  </div>
                  <Switch
                    checked={roomDetail.showInMarketplace ?? true}
                    onCheckedChange={(checked) => {
                      closeMutation.mutate({ id: roomDetail.id, showInMarketplace: checked });
                    }}
                    data-testid="switch-voting-show-in-marketplace"
                  />
                </div>

                <div className="mb-4">
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    Risultati ({roomDetail.votes?.length || 0} voti)
                  </h4>
                  {(() => {
                    const counts = getVoteCounts(roomDetail);
                    const total = roomDetail.votes?.length || 0;
                    return (
                      <div className="grid grid-cols-2 gap-2 mb-3">
                        {Object.entries(counts).map(([option, count]) => (
                          <div key={option} className="border rounded-lg p-3 text-center">
                            <div className="text-lg font-bold">{count as number}</div>
                            <div className="text-sm text-muted-foreground">{option}</div>
                            {total > 0 && (
                              <div className="text-xs text-muted-foreground">
                                {Math.round(((count as number) / total) * 100)}%
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {roomDetail.votes && roomDetail.votes.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-2">Dettaglio voti</h4>
                    <div className="border rounded-lg divide-y">
                      {roomDetail.votes.map((v: any) => (
                        <div key={v.id} className="flex items-center justify-between p-3" data-testid={`vote-entry-${v.id}`}>
                          <span className="font-medium text-sm">{v.userName}</span>
                          <Badge variant="outline">{v.choice}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
