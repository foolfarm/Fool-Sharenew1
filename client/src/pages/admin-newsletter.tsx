import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, Send, Eye, TestTube, Loader2, Mail, AlertTriangle } from "lucide-react";
import { Link, useLocation } from "wouter";

const DEFAULT_SUBJECT = "FoolShare Newsletter - Il Fundraising OS per la tua startup";

const DEFAULT_HTML_BODY = `<h1 style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 24px; font-weight: 700; color: #18181b; margin: 0 0 20px 0; line-height: 1.3;">Il Fundraising OS di FoolShare</h1>

<p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; color: #52525b; line-height: 1.7; margin: 0 0 20px 0;">
  Ciao! Siamo entusiasti di presentarti le <strong style="color: #18181b;">nuove funzionalit\u00e0 di FoolShare</strong> pensate per rivoluzionare il modo in cui le startup raccolgono capitali.
</p>

<h2 style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 18px; font-weight: 700; color: #18181b; margin: 0 0 12px 0;">Project Room: Il tuo Fundraising OS</h2>

<p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; color: #52525b; line-height: 1.7; margin: 0 0 16px 0;">
  Con le <strong style="color: #18181b;">Project Room</strong> puoi gestire l'intero processo di fundraising in un unico posto:
</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 20px;">
  <tr><td style="padding: 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; color: #52525b; line-height: 1.5;">&#10003; <strong style="color: #18181b;">Landing page professionale</strong> per presentare il tuo progetto agli investitori</td></tr>
  <tr><td style="padding: 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; color: #52525b; line-height: 1.5;">&#10003; <strong style="color: #18181b;">Pitch deck integrato</strong> con visualizzazione slide-by-slide</td></tr>
  <tr><td style="padding: 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; color: #52525b; line-height: 1.5;">&#10003; <strong style="color: #18181b;">Raccolta soft commitment</strong> con tracking degli investitori</td></tr>
  <tr><td style="padding: 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; color: #52525b; line-height: 1.5;">&#10003; <strong style="color: #18181b;">Data Room sicura</strong> con NDA e firma elettronica</td></tr>
  <tr><td style="padding: 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; color: #52525b; line-height: 1.5;">&#10003; <strong style="color: #18181b;">Analytics avanzati</strong> su chi visualizza i tuoi documenti</td></tr>
  <tr><td style="padding: 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; color: #52525b; line-height: 1.5;">&#10003; <strong style="color: #18181b;">Countdown e deadline</strong> per creare urgenza nel round</td></tr>
  <tr><td style="padding: 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; color: #52525b; line-height: 1.5;">&#10003; <strong style="color: #18181b;">Procacciatori e referral</strong> per tracciare chi porta investitori</td></tr>
</table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
  <tr>
    <td style="border-top: 1px solid #e4e4e7; padding-top: 24px;">
      <h2 style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 18px; font-weight: 700; color: #18181b; margin: 0 0 16px 0;">Nuovi Prezzi dal 15 Febbraio</h2>
    </td>
  </tr>
</table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 12px;">
  <tr>
    <td style="background-color: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; padding: 20px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="vertical-align: middle;">
            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 700; color: #18181b; margin: 0;">Free</p>
            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: #52525b; margin: 4px 0 0 0;">Condivisione base, fino a 5 documenti</p>
          </td>
          <td style="text-align: right; vertical-align: middle;">
            <span style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 700; color: #18181b;">Gratis</span>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 12px;">
  <tr>
    <td style="background-color: #18181b; border-radius: 10px; padding: 20px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="vertical-align: middle;">
            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 700; color: #ffffff; margin: 0;">Premium</p>
            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: #a1a1aa; margin: 4px 0 0 0;">Documenti illimitati, analytics avanzati, NDA, firma elettronica</p>
          </td>
          <td style="text-align: right; vertical-align: middle; white-space: nowrap;">
            <span style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 20px; font-weight: 700; color: #ffffff;">\u20AC49</span>
            <span style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: #a1a1aa;">/mese</span>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 24px;">
  <tr>
    <td style="background: linear-gradient(135deg, #18181b 0%, #3f3f46 100%); border-radius: 10px; padding: 20px; border: 2px solid #52525b;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="vertical-align: middle;">
            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 16px; font-weight: 700; color: #ffffff; margin: 0;">Project Room</p>
            <p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: #a1a1aa; margin: 4px 0 0 0;">Tutto Premium + Fundraising OS, Data Room, Soft Commitment Tracking</p>
          </td>
          <td style="text-align: right; vertical-align: middle; white-space: nowrap;">
            <span style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 20px; font-weight: 700; color: #ffffff;">\u20AC99</span>
            <span style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; color: #a1a1aa;">/mese</span>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
  <tr>
    <td align="center" style="padding-bottom: 20px;">
      <table role="presentation" cellpadding="0" cellspacing="0">
        <tr>
          <td style="background-color: #18181b; border-radius: 10px;">
            <a href="https://72be0327-88e6-48a0-9afb-c57f2476a1b8-00-38i5gquo3fzjk.janeway.replit.dev/" target="_blank" style="display: inline-block; padding: 14px 40px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; font-weight: 600; color: #ffffff; text-decoration: none;">Scopri FoolShare &rarr;</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>

<p style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; color: #52525b; line-height: 1.6; margin: 0; text-align: center;">
  Hai domande? Rispondi a questa email o scrivici a <a href="mailto:info@foolfarm.com" style="color: #18181b; font-weight: 600;">info@foolfarm.com</a>
</p>`;

export default function AdminNewsletterPage() {
  const { user: authUser } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [subject, setSubject] = useState(DEFAULT_SUBJECT);
  const [htmlBody, setHtmlBody] = useState(DEFAULT_HTML_BODY);
  const [testEmail, setTestEmail] = useState("");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [sendResult, setSendResult] = useState<{ sent: number; failed: number; total: number } | null>(null);

  if (!authUser) {
    setLocation("/");
    return <div />;
  }

  const sendTestMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/newsletter", { subject, htmlBody, testEmail });
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Test inviato", description: `Email di test inviata a ${testEmail}` });
    },
    onError: () => {
      toast({ title: "Errore", description: "Impossibile inviare l'email di test", variant: "destructive" });
    },
  });

  const sendAllMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/newsletter", { subject, htmlBody });
      return res.json();
    },
    onSuccess: (data) => {
      setShowConfirmDialog(false);
      setSendResult({ sent: data.sent || 0, failed: data.failed || 0, total: data.total || 0 });
      toast({ title: "Newsletter inviata" });
    },
    onError: () => {
      setShowConfirmDialog(false);
      toast({ title: "Errore", description: "Impossibile inviare la newsletter", variant: "destructive" });
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-3">
              <Link href="/admin">
                <Button size="icon" variant="ghost" data-testid="button-back-admin">
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5" />
                <span className="font-medium">Newsletter</span>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {sendResult && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Send className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium" data-testid="text-send-result">
                    Newsletter inviata! {sendResult.sent} email inviate con successo, {sendResult.failed} fallite.
                  </p>
                  <p className="text-sm text-muted-foreground">Totale: {sendResult.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Editor</CardTitle>
              <CardDescription>Componi la newsletter in HTML</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm">Oggetto</Label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Oggetto della newsletter..."
                  data-testid="input-newsletter-subject"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm">Contenuto HTML</Label>
                <Textarea
                  value={htmlBody}
                  onChange={(e) => setHtmlBody(e.target.value)}
                  className="font-mono text-xs"
                  style={{ minHeight: "400px" }}
                  data-testid="textarea-newsletter-body"
                />
              </div>

              <div className="border-t pt-4 space-y-3">
                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-2">
                    <Label className="text-sm">Email di test</Label>
                    <Input
                      type="email"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      placeholder="test@example.com"
                      data-testid="input-test-email"
                    />
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => sendTestMutation.mutate()}
                    disabled={!testEmail || sendTestMutation.isPending}
                    data-testid="button-send-test"
                  >
                    {sendTestMutation.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <TestTube className="w-4 h-4 mr-2" />
                    )}
                    Invia Test
                  </Button>
                </div>

                <Button
                  className="w-full"
                  onClick={() => setShowConfirmDialog(true)}
                  disabled={!subject || !htmlBody}
                  data-testid="button-send-all"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Invia a tutti gli utenti
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Anteprima
              </CardTitle>
              <CardDescription>Come apparir&agrave; l'email</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-white rounded-md p-6 border">
                <div dangerouslySetInnerHTML={{ __html: htmlBody }} className="prose max-w-none" />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Conferma invio
            </DialogTitle>
            <DialogDescription>
              Stai per inviare la newsletter a TUTTI gli utenti registrati. Questa azione non pu&ograve; essere annullata.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowConfirmDialog(false)}
              data-testid="button-cancel-send-all"
            >
              Annulla
            </Button>
            <Button
              size="sm"
              onClick={() => sendAllMutation.mutate()}
              disabled={sendAllMutation.isPending}
              data-testid="button-confirm-send-all"
            >
              {sendAllMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              Invia a tutti
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}