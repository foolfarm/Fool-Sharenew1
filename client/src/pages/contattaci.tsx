import { useState } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Send, CheckCircle2, Mail, Info, AlertTriangle } from "lucide-react";

export default function ContattaciPage() {
  usePageMeta("Contattaci | FoolShare", "Contattaci per richieste di informazioni o per segnalare un problema.");

  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    company: "",
    email: "",
    phone: "",
    reason: "" as "info" | "problema" | "",
    message: "",
    privacy: false,
  });

  const contactMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/contact", {
        fullName: formData.fullName,
        company: formData.company,
        email: formData.email,
        phone: formData.phone || undefined,
        message: formData.message,
        privacy: formData.privacy,
        source: "contattaci",
        reason: formData.reason || "info",
      });
    },
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: () => {
      toast({
        title: "Errore",
        description: "Si è verificato un errore nell'invio del messaggio. Riprova più tardi.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.company || !formData.email || !formData.message || !formData.privacy || !formData.reason) {
      toast({
        title: "Campi obbligatori",
        description: "Compila tutti i campi obbligatori prima di inviare.",
        variant: "destructive",
      });
      return;
    }
    contactMutation.mutate();
  };

  const updateField = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background">
        <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
          <div className="max-w-4xl mx-auto px-6">
            <div className="flex items-center justify-between h-16 gap-4">
              <FoolShareLogo size="md" linkTo="/" />
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <Link href="/">
                  <Button variant="ghost" size="sm" data-testid="button-back-home">
                    <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                    Home
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </nav>

        <div className="pt-32 pb-20 px-6">
          <div className="max-w-lg mx-auto text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight" data-testid="text-success-title">
              Messaggio inviato
            </h1>
            <p className="text-muted-foreground leading-relaxed">
              Grazie per averci contattato. Ti risponderemo il prima possibile all'indirizzo <strong className="text-foreground">{formData.email}</strong>.
            </p>
            <Link href="/">
              <Button data-testid="button-back-home-success">
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                Torna alla home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
        <div className="max-w-4xl mx-auto px-6">
          <div className="flex items-center justify-between h-16 gap-4">
            <FoolShareLogo size="md" linkTo="/" />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link href="/">
                <Button variant="ghost" size="sm" data-testid="button-back-home-nav">
                  <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                  Home
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="pt-32 pb-20 px-6">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10 space-y-3">
            <h1 className="text-3xl font-bold tracking-tight" data-testid="text-page-title">
              Contattaci
            </h1>
            <p className="text-muted-foreground max-w-md mx-auto">
              Hai bisogno di informazioni o vuoi segnalare un problema? Compila il modulo e ti risponderemo al più presto.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <Card className="p-5 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto">
                <Info className="w-5 h-5 text-blue-500" />
              </div>
              <h3 className="font-semibold text-sm">Richiesta Informazioni</h3>
              <p className="text-xs text-muted-foreground">Domande su funzionalità, piani e integrazioni</p>
            </Card>
            <Card className="p-5 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              </div>
              <h3 className="font-semibold text-sm">Segnala un Problema</h3>
              <p className="text-xs text-muted-foreground">Bug, errori o malfunzionamenti della piattaforma</p>
            </Card>
            <Card className="p-5 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
                <Mail className="w-5 h-5 text-emerald-500" />
              </div>
              <h3 className="font-semibold text-sm">Email Diretta</h3>
              <p className="text-xs text-muted-foreground">info@foolfarm.com</p>
            </Card>
          </div>

          <Card className="p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <Label htmlFor="reason" className="text-sm font-medium mb-1.5 block">
                  Motivo del contatto <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={formData.reason}
                  onValueChange={(val) => updateField("reason", val)}
                >
                  <SelectTrigger data-testid="select-reason">
                    <SelectValue placeholder="Seleziona un motivo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="info" data-testid="option-info">Richiesta Informazioni</SelectItem>
                    <SelectItem value="problema" data-testid="option-problema">Segnala un Problema</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fullName" className="text-sm font-medium mb-1.5 block">
                    Nome e Cognome <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => updateField("fullName", e.target.value)}
                    placeholder="Mario Rossi"
                    data-testid="input-fullname"
                  />
                </div>
                <div>
                  <Label htmlFor="company" className="text-sm font-medium mb-1.5 block">
                    Azienda <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="company"
                    value={formData.company}
                    onChange={(e) => updateField("company", e.target.value)}
                    placeholder="La tua azienda"
                    data-testid="input-company"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email" className="text-sm font-medium mb-1.5 block">
                    Email <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="mario@azienda.com"
                    data-testid="input-email"
                  />
                </div>
                <div>
                  <Label htmlFor="phone" className="text-sm font-medium mb-1.5 block">
                    Telefono <span className="text-muted-foreground text-xs">(opzionale)</span>
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    placeholder="+39 123 456 7890"
                    data-testid="input-phone"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="message" className="text-sm font-medium mb-1.5 block">
                  Messaggio <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e) => updateField("message", e.target.value)}
                  placeholder="Descrivi la tua richiesta o il problema riscontrato..."
                  rows={5}
                  data-testid="textarea-message"
                />
              </div>

              <div className="flex items-start gap-2">
                <Checkbox
                  id="privacy"
                  checked={formData.privacy}
                  onCheckedChange={(checked) => updateField("privacy", !!checked)}
                  data-testid="checkbox-privacy"
                />
                <Label htmlFor="privacy" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
                  Acconsento al trattamento dei dati personali ai sensi del GDPR per la gestione della presente richiesta. <span className="text-destructive">*</span>
                </Label>
              </div>

              <Separator />

              <Button
                type="submit"
                className="w-full"
                disabled={contactMutation.isPending}
                data-testid="button-submit-contact"
              >
                {contactMutation.isPending ? (
                  "Invio in corso..."
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Invia messaggio
                  </>
                )}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      <footer className="border-t py-8 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} FoolShare. Tutti i diritti riservati.
          </p>
        </div>
      </footer>
    </div>
  );
}
