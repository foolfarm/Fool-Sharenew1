import { Link } from "wouter";
import { usePageMeta } from "@/hooks/use-page-meta";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TerminiPage() {
  usePageMeta("Termini di Servizio | FoolShare", "Termini e condizioni di utilizzo della piattaforma FoolShare.");

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <Link href="/">
          <Button variant="ghost" size="sm" className="mb-6" data-testid="button-back-home">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Torna alla home
          </Button>
        </Link>

        <h1 className="text-3xl font-bold mb-2" data-testid="text-termini-title">Termini di Servizio</h1>
        <p className="text-sm text-muted-foreground mb-8">Ultimo aggiornamento: 18 marzo 2026</p>

        <div className="prose prose-sm dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="text-xl font-semibold mb-3">1. Premesse e Definizioni</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              I presenti Termini di Servizio (di seguito "Termini") regolano l'accesso e l'utilizzo della piattaforma FoolShare, 
              di proprietà di <strong>Foolfarm S.p.A.</strong>, con sede legale in Via Paolo da Cannobio 2, Milano, P.IVA 11331520962 
              (di seguito "Fornitore"). L'utente che accede o utilizza la piattaforma (di seguito "Utente") accetta integralmente 
              i presenti Termini.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Descrizione del Servizio</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              FoolShare è una piattaforma tecnologica che offre servizi di:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground mt-2">
              <li>Condivisione sicura di documenti con controllo degli accessi e analytics</li>
              <li>Gestione di data room virtuali per processi di due diligence</li>
              <li>Strumenti di fundraising con tracciamento dei soft commitment</li>
              <li>Marketplace anonimo per operazioni di M&A</li>
              <li>Firma elettronica di NDA/MNDA tramite servizi di terze parti</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Natura del Servizio e Limitazioni</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              FoolShare fornisce esclusivamente un servizio tecnologico. <strong>La piattaforma non fornisce consulenza finanziaria, 
              legale o di investimento di alcun tipo.</strong> Le informazioni presenti sulla piattaforma, inclusi i documenti caricati 
              dagli utenti e i dati relativi ai progetti di fundraising, non costituiscono in alcun modo offerta al pubblico, 
              sollecitazione all'investimento o consulenza professionale.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed mt-2">
              FoolShare è un servizio sperimentale fornito in modalità "best effort". Tutti i servizi offerti dalla piattaforma 
              sono erogati senza garanzia di continuità, disponibilità o risultato specifico. L'utilizzo della piattaforma avviene 
              interamente a rischio dell'Utente.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. Registrazione e Account</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Per accedere ai servizi è necessaria la registrazione con dati veritieri e aggiornati. L'Utente è responsabile 
              della riservatezza delle proprie credenziali di accesso e di tutte le attività svolte tramite il proprio account. 
              L'Utente si impegna a notificare immediatamente al Fornitore qualsiasi utilizzo non autorizzato del proprio account.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Obblighi dell'Utente</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">L'Utente si impegna a:</p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
              <li>Utilizzare la piattaforma in conformità con la legge italiana e dell'Unione Europea</li>
              <li>Non caricare contenuti illegali, diffamatori, osceni, o che violino diritti di terzi</li>
              <li>Non utilizzare la piattaforma per attività fraudolente o ingannevoli</li>
              <li>Non tentare di accedere a dati o funzionalità non autorizzate</li>
              <li>Non interferire con il corretto funzionamento della piattaforma</li>
              <li>Garantire la veridicità e l'accuratezza dei dati e documenti caricati</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Proprietà Intellettuale</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              La piattaforma FoolShare, il suo codice sorgente, il design, i loghi e tutti i contenuti originali sono di proprietà 
              esclusiva di Foolfarm S.p.A. e sono protetti dalle leggi sulla proprietà intellettuale. L'Utente mantiene la piena 
              proprietà dei documenti e contenuti caricati sulla piattaforma, concedendo al Fornitore una licenza limitata al solo 
              scopo di erogare il servizio.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. Esonero di Responsabilità</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-2">
              Foolfarm S.p.A., i suoi amministratori, dipendenti e collaboratori sono esonerati da qualsiasi responsabilità 
              diretta o indiretta derivante da:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
              <li>Decisioni di investimento prese dagli utenti sulla base di documenti condivisi tramite la piattaforma</li>
              <li>Perdite finanziarie di qualsiasi natura legate all'utilizzo della piattaforma</li>
              <li>Accuratezza, completezza o veridicità dei contenuti caricati dagli utenti</li>
              <li>Interruzioni del servizio, perdita di dati o malfunzionamenti tecnici</li>
              <li>Utilizzo improprio della piattaforma da parte di terzi</li>
              <li>Danni derivanti da virus, malware o altri elementi dannosi trasmessi attraverso la piattaforma</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">8. Piano Tariffario e Pagamenti</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              FoolShare offre piani tariffari con diverse funzionalità. I dettagli dei piani e dei prezzi sono disponibili nella 
              sezione Prezzi della piattaforma. I pagamenti sono gestiti tramite Stripe Inc. Il Fornitore si riserva il diritto 
              di modificare i prezzi con un preavviso di 30 giorni. Gli abbonamenti si rinnovano automaticamente salvo disdetta 
              dell'Utente prima della scadenza del periodo di fatturazione corrente.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">9. Sospensione e Chiusura dell'Account</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Il Fornitore si riserva il diritto di sospendere o chiudere l'account dell'Utente in caso di violazione dei presenti 
              Termini, utilizzo fraudolento della piattaforma o mancato pagamento. L'Utente può chiudere il proprio account in 
              qualsiasi momento contattando info@foolshare.com. In caso di chiusura, i dati dell'Utente saranno cancellati entro 
              30 giorni, salvo diversi obblighi di conservazione previsti dalla legge.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">10. Legge Applicabile e Foro Competente</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              I presenti Termini sono regolati dalla legge italiana. Per qualsiasi controversia derivante dall'interpretazione 
              o dall'esecuzione dei presenti Termini sarà competente in via esclusiva il Foro di Milano. Per le controversie 
              con consumatori residenti nell'Unione Europea, si applicano le disposizioni del Regolamento (UE) n. 524/2013 
              sulla risoluzione delle controversie online (piattaforma ODR: https://ec.europa.eu/consumers/odr).
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">11. Modifiche ai Termini</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Il Fornitore si riserva il diritto di modificare i presenti Termini in qualsiasi momento. Le modifiche saranno 
              pubblicate su questa pagina e comunicate agli utenti registrati via email. L'utilizzo continuato della piattaforma 
              dopo la comunicazione delle modifiche costituisce accettazione delle stesse.
            </p>
          </section>

          <section className="border-t pt-6 mt-8">
            <p className="text-sm text-muted-foreground">
              Per qualsiasi domanda relativa ai presenti Termini, contattare: <strong>info@foolshare.com</strong>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
