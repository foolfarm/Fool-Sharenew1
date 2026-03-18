import { Link } from "wouter";
import { usePageMeta } from "@/hooks/use-page-meta";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PrivacyPage() {
  usePageMeta("Privacy Policy | FoolShare", "Informativa sulla privacy e trattamento dei dati personali ai sensi del GDPR.");

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link href="/">
          <Button variant="ghost" size="sm" className="mb-6" data-testid="button-back-home">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Torna alla home
          </Button>
        </Link>

        <h1 className="text-3xl font-bold mb-2" data-testid="text-privacy-title">Informativa sulla Privacy</h1>
        <p className="text-sm text-muted-foreground mb-8">Ultimo aggiornamento: 18 marzo 2026</p>

        <div className="prose prose-sm dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="text-xl font-semibold mb-3">1. Titolare del Trattamento</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Il titolare del trattamento dei dati personali è <strong>Foolfarm S.p.A.</strong>, con sede legale in Via Paolo da Cannobio 2, Milano, 
              P.IVA 11331520962, email: info@foolshare.com (di seguito "FoolShare" o "Titolare").
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Base Giuridica e Finalità del Trattamento</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              I dati personali degli utenti vengono trattati per le seguenti finalità e basi giuridiche:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
              <li><strong>Esecuzione del contratto (Art. 6.1.b GDPR):</strong> registrazione e gestione dell'account, erogazione dei servizi della piattaforma, gestione delle data room e condivisione dei documenti.</li>
              <li><strong>Consenso (Art. 6.1.a GDPR):</strong> invio di comunicazioni di marketing, newsletter e aggiornamenti sul servizio. Il consenso può essere revocato in qualsiasi momento.</li>
              <li><strong>Legittimo interesse (Art. 6.1.f GDPR):</strong> analisi statistiche aggregate per il miglioramento del servizio, prevenzione di frodi e sicurezza della piattaforma.</li>
              <li><strong>Obbligo legale (Art. 6.1.c GDPR):</strong> adempimento di obblighi fiscali, contabili e normativi.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Dati Raccolti</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              FoolShare raccoglie le seguenti categorie di dati personali:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
              <li><strong>Dati di registrazione:</strong> nome, cognome, indirizzo email, password (crittografata).</li>
              <li><strong>Dati aziendali:</strong> ragione sociale, partita IVA, indirizzo, PEC (facoltativi).</li>
              <li><strong>Dati di utilizzo:</strong> log di accesso, indirizzo IP, tipo di browser, pagine visitate, documenti visualizzati.</li>
              <li><strong>Documenti caricati:</strong> file caricati dall'utente sulla piattaforma per la condivisione.</li>
              <li><strong>Dati di pagamento:</strong> gestiti interamente da Stripe Inc., in qualità di responsabile del trattamento. FoolShare non conserva dati di carte di credito.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. Modalità di Trattamento e Conservazione</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              I dati personali sono trattati con strumenti automatizzati e sono protetti da misure di sicurezza tecniche e organizzative 
              adeguate ai sensi dell'Art. 32 GDPR, inclusa la crittografia dei dati in transito (TLS/SSL) e a riposo. 
              I dati sono conservati per il tempo strettamente necessario al raggiungimento delle finalità per cui sono stati raccolti, 
              e comunque non oltre 5 anni dalla cessazione del rapporto contrattuale, salvo diversi obblighi di legge.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Condivisione e Trasferimento dei Dati</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              I dati personali possono essere comunicati a:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
              <li><strong>Fornitori di servizi:</strong> hosting (Google Cloud Platform), elaborazione pagamenti (Stripe), invio email (SendGrid), firma elettronica (SignatureAPI). Tutti i fornitori operano come responsabili del trattamento ai sensi dell'Art. 28 GDPR.</li>
              <li><strong>Autorità competenti:</strong> quando richiesto dalla legge.</li>
            </ul>
            <p className="text-sm text-muted-foreground leading-relaxed mt-2">
              Il trasferimento di dati verso paesi extra-UE avviene esclusivamente sulla base di decisioni di adeguatezza della 
              Commissione Europea o di clausole contrattuali standard (Art. 46 GDPR).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Cookie e Tecnologie di Tracciamento</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              FoolShare utilizza le seguenti tipologie di cookie:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
              <li><strong>Cookie tecnici (necessari):</strong> essenziali per il funzionamento della piattaforma, la gestione della sessione e l'autenticazione. Non richiedono consenso.</li>
              <li><strong>Cookie analitici:</strong> utilizzati per analisi statistiche aggregate sull'utilizzo della piattaforma. Richiedono il consenso dell'utente.</li>
            </ul>
            <p className="text-sm text-muted-foreground leading-relaxed mt-2">
              L'utente può gestire le proprie preferenze sui cookie tramite il banner di consenso mostrato al primo accesso 
              o attraverso le impostazioni del proprio browser.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. Diritti dell'Interessato</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              Ai sensi degli Artt. 15-22 del GDPR, l'utente ha diritto di:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
              <li><strong>Accesso (Art. 15):</strong> ottenere conferma dell'esistenza di un trattamento e accedere ai propri dati.</li>
              <li><strong>Rettifica (Art. 16):</strong> ottenere la correzione di dati inesatti o l'integrazione di dati incompleti.</li>
              <li><strong>Cancellazione (Art. 17):</strong> ottenere la cancellazione dei propri dati ("diritto all'oblio").</li>
              <li><strong>Limitazione (Art. 18):</strong> ottenere la limitazione del trattamento in determinati casi.</li>
              <li><strong>Portabilità (Art. 20):</strong> ricevere i propri dati in un formato strutturato e leggibile da dispositivo automatico.</li>
              <li><strong>Opposizione (Art. 21):</strong> opporsi al trattamento per motivi legittimi.</li>
              <li><strong>Revoca del consenso (Art. 7):</strong> revocare il consenso prestato in qualsiasi momento, senza pregiudicare la liceità del trattamento precedente.</li>
            </ul>
            <p className="text-sm text-muted-foreground leading-relaxed mt-2">
              Per esercitare i propri diritti, l'utente può inviare una richiesta a <strong>info@foolshare.com</strong>. 
              L'utente ha inoltre il diritto di proporre reclamo all'Autorità Garante per la Protezione dei Dati Personali 
              (www.garanteprivacy.it).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">8. Modifiche all'Informativa</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Il Titolare si riserva il diritto di modificare la presente informativa in qualsiasi momento. 
              Le modifiche saranno pubblicate su questa pagina con indicazione della data di ultimo aggiornamento. 
              L'utilizzo continuato della piattaforma dopo la pubblicazione delle modifiche costituisce accettazione delle stesse.
            </p>
          </section>

          <section className="border-t pt-6 mt-8">
            <p className="text-sm text-muted-foreground">
              Per qualsiasi domanda relativa al trattamento dei dati personali, contattare: <strong>info@foolshare.com</strong>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
