import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Vote, CheckCircle2, User, LogIn, Lock, UserPlus } from "lucide-react";

export default function VotingRoomViewPage() {
  const { shareId } = useParams<{ shareId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

  const { data: room, isLoading } = useQuery<any>({
    queryKey: ["/api/v", shareId],
    queryFn: async () => {
      const res = await fetch(`/api/v/${shareId}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
  });

  const voteMutation = useMutation({
    mutationFn: async (choice: string) => {
      const res = await apiRequest("POST", `/api/v/${shareId}/vote`, { choice });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/v", shareId] });
      toast({ title: "Voto registrato!" });
      setSelectedChoice(null);
    },
    onError: (err: any) => {
      toast({ title: err.message || "Errore nel voto", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Caricamento...</div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center">
          <Vote className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold mb-2">Votazione non trovata</h2>
          <p className="text-muted-foreground">Questo link non è valido o la votazione è stata eliminata.</p>
        </Card>
      </div>
    );
  }

  const options: string[] = room.voteType === "yes_no"
    ? ["Sì", "No"]
    : (room.options ? (() => { try { return JSON.parse(room.options); } catch { return []; } })() : []);

  const total = room.votes?.length || 0;
  const counts: Record<string, number> = {};
  options.forEach(o => { counts[o] = 0; });
  if (room.votes) {
    room.votes.forEach((v: any) => { counts[v.choice] = (counts[v.choice] || 0) + 1; });
  }

  const userVote = user && room.votes ? room.votes.find((v: any) => v.isCurrentUser) : null;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto p-6 pt-12">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-primary/10 rounded-full px-4 py-1.5 mb-4">
            <Vote className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">Voting Room</span>
          </div>
          <h1 className="text-3xl font-bold mb-2" data-testid="text-voting-title">{room.title}</h1>
          {room.description && (
            <p className="text-muted-foreground text-lg" data-testid="text-voting-description">{room.description}</p>
          )}
          <p className="text-sm text-muted-foreground mt-2">
            Creata da <span className="font-medium">{room.ownerName}</span>
          </p>
          {room.status !== "active" && (
            <Badge variant="secondary" className="mt-2">Votazione chiusa</Badge>
          )}
        </div>

        {!user ? (
          <Card className="p-8 text-center mb-8">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Registrazione necessaria</h3>
            <p className="text-muted-foreground mb-1">Per esprimere il tuo voto devi avere un account su FoolShare.</p>
            <p className="text-sm text-muted-foreground mb-5">La registrazione è gratuita e richiede meno di un minuto.</p>
            <div className="flex flex-col gap-2.5 max-w-xs mx-auto">
              <Button onClick={() => navigate("/auth?tab=register")} data-testid="button-register-to-vote">
                <UserPlus className="w-4 h-4 mr-2" />
                Crea un account gratuito
              </Button>
              <Button variant="outline" onClick={() => navigate("/auth")} data-testid="button-login-to-vote">
                <LogIn className="w-4 h-4 mr-2" />
                Ho già un account
              </Button>
            </div>
          </Card>
        ) : room.status === "active" ? (
          <Card className="p-6 mb-8">
            <h3 className="text-base font-semibold mb-4">
              {userVote ? "Hai già votato. Puoi cambiare il tuo voto:" : "Esprimi il tuo voto:"}
            </h3>
            <div className="grid gap-3" style={{ gridTemplateColumns: options.length <= 3 ? `repeat(${options.length}, 1fr)` : "repeat(2, 1fr)" }}>
              {options.map((option) => {
                const isSelected = selectedChoice === option;
                const isUserChoice = userVote?.choice === option;
                return (
                  <Button
                    key={option}
                    variant={isSelected ? "default" : isUserChoice ? "secondary" : "outline"}
                    className={`h-14 text-base relative ${isUserChoice && !isSelected ? "border-primary/50 ring-1 ring-primary/30" : ""}`}
                    onClick={() => setSelectedChoice(option)}
                    data-testid={`button-vote-option-${option}`}
                  >
                    {isUserChoice && <CheckCircle2 className="w-4 h-4 mr-2" />}
                    {option}
                  </Button>
                );
              })}
            </div>
            {selectedChoice && (
              <div className="mt-4 flex justify-center">
                <Button
                  size="lg"
                  onClick={() => voteMutation.mutate(selectedChoice)}
                  disabled={voteMutation.isPending}
                  data-testid="button-confirm-vote"
                >
                  {voteMutation.isPending ? "Invio..." : userVote ? "Cambia Voto" : "Conferma Voto"}
                </Button>
              </div>
            )}
          </Card>
        ) : null}

        <div className="mb-6">
          <h3 className="text-base font-semibold mb-3">Risultati ({total} {total === 1 ? "voto" : "voti"})</h3>
          <div className="grid gap-3" style={{ gridTemplateColumns: options.length <= 3 ? `repeat(${options.length}, 1fr)` : "repeat(2, 1fr)" }}>
            {options.map((option) => {
              const count = counts[option] || 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <Card key={option} className="text-center" data-testid={`result-option-${option}`}>
                  <CardContent className="p-4">
                    <div className="text-2xl font-bold">{count}</div>
                    <div className="text-sm font-medium mt-1">{option}</div>
                    <div className="w-full bg-muted rounded-full h-2 mt-2">
                      <div
                        className="bg-primary rounded-full h-2 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{pct}%</div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {room.votes && room.votes.length > 0 && (
          <div>
            <h3 className="text-base font-semibold mb-3">Chi ha votato</h3>
            <Card>
              <CardContent className="p-0">
                <div className="divide-y">
                  {room.votes.map((v: any) => (
                    <div key={v.id} className="flex items-center justify-between p-3 px-4" data-testid={`public-vote-entry-${v.id}`}>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium text-sm">{v.userName}</span>
                      </div>
                      <Badge variant="outline">{v.choice}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="text-center mt-8 pb-8">
          <p className="text-xs text-muted-foreground">
            Powered by <span className="font-semibold">FoolShare</span>
          </p>
        </div>
      </div>
    </div>
  );
}
