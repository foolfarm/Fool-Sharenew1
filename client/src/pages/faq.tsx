import { useState, useEffect } from "react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { Link } from "wouter";
import { FoolShareLogo } from "@/components/FoolShareLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  ArrowLeft,
  FileText,
  FolderLock,
  Rocket,
  Handshake,
  Shield,
  CreditCard,
  Monitor,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const sections = [
  {
    id: "documenti",
    title: "Documenti",
    icon: FileText,
    items: [
      {
        q: "Come carico un documento su FoolShare?",
        a: 'Dalla Dashboard, clicca il pulsante "Carica" in alto. Puoi trascinare i file direttamente nell\'area di upload oppure selezionarli dal tuo computer. FoolShare supporta PDF, PPTX, XLSX, DOCX e molti altri formati. I documenti vengono automaticamente convertiti in PDF per una visualizzazione sicura e professionale.',
      },
      {
        q: "Come condivido un documento?",
        a: "Ogni documento caricato riceve automaticamente un link univoco di condivisione. Clicca sull'icona di condivisione accanto al documento nella Dashboard per copiare il link. Puoi anche accedere alle opzioni di condivisione avanzate per personalizzare la visibilita e le protezioni.",
      },
      {
        q: "Quali modalita di visibilita sono disponibili?",
        a: "FoolShare offre quattro livelli di visibilita:\n\n\u2022 Standard: il destinatario deve registrarsi su FoolShare per visualizzare il documento. Garantisce tracciabilita completa.\n\u2022 Pubblica: chiunque abbia il link puo visualizzare il documento senza registrazione.\n\u2022 Privata: il documento e protetto da una password che devi comunicare ai destinatari.\n\u2022 Limitata: solo gli indirizzi email specificati possono accedere al documento. Massimo livello di controllo.",
      },
      {
        q: "Posso impedire il download di un documento?",
        a: "Si, nelle impostazioni del documento puoi disattivare il download, la stampa e la copia del testo. Questo garantisce che il documento possa essere solo visualizzato online, senza possibilita di salvarlo localmente.",
      },
      {
        q: "Come funziona il tracciamento delle visualizzazioni?",
        a: "FoolShare traccia automaticamente ogni visualizzazione dei tuoi documenti. Dalla Dashboard puoi vedere il numero totale di visualizzazioni, le visualizzazioni uniche, e i download per ogni documento. Per i documenti con visibilita Standard o Limitata, puoi anche sapere chi ha visualizzato il documento.",
      },
      {
        q: "Posso richiedere la firma di un NDA prima della visualizzazione?",
        a: "Si, puoi attivare la richiesta di NDA per qualsiasi documento. Hai due opzioni:\n\n\u2022 NDA semplice: il visitatore compila un form con nome, email e numero di telefono e accetta i termini dell'NDA.\n\u2022 NDA con firma digitale: il visitatore firma digitalmente l'NDA attraverso il nostro partner SignatureAPI, garantendo valore legale alla firma.\n\nPuoi personalizzare il testo dell'NDA o caricare il tuo template PDF.",
      },
    ],
  },
  {
    id: "dataroom",
    title: "Data Room e Cartelle",
    icon: FolderLock,
    items: [
      {
        q: "Cos'e una Data Room su FoolShare?",
        a: "Una Data Room e una cartella sicura che contiene piu documenti organizzati. E ideale per due diligence, condivisione di documentazione legale, finanziaria o commerciale con investitori, partner o clienti. La Data Room ha le proprie impostazioni di visibilita, protezione e NDA indipendenti dai singoli documenti.",
      },
      {
        q: "Come creo una Data Room?",
        a: 'Dalla Dashboard, clicca il pulsante "Nuova Cartella". Assegna un nome alla cartella e configura le impostazioni di visibilita e protezione. Puoi scegliere tra Standard, Pubblica, Privata (con password) o Limitata (solo email autorizzate).',
      },
      {
        q: "Come aggiungo documenti a una Data Room?",
        a: "Puoi aggiungere documenti in due modi:\n\n\u2022 Drag & Drop: trascina i documenti dalla lista principale direttamente nella cartella nella Dashboard.\n\u2022 Durante il caricamento: quando carichi un nuovo documento, puoi selezionare la cartella di destinazione.\n\nPuoi anche spostare documenti esistenti tra cartelle in qualsiasi momento.",
      },
      {
        q: "Come condivido una Data Room?",
        a: "Ogni cartella ha un link di condivisione univoco. Clicca sull'icona di condivisione della cartella per copiare il link. Il destinatario vedra tutti i documenti contenuti nella cartella, rispettando le impostazioni di visibilita e protezione che hai configurato.",
      },
      {
        q: "Posso richiedere un NDA per l'intera Data Room?",
        a: "Si, puoi attivare la richiesta di NDA a livello di cartella. In questo modo, chiunque voglia accedere ai documenti nella Data Room dovra prima accettare l'NDA (semplice o con firma digitale). Questo si applica a tutti i documenti contenuti nella cartella.",
      },
      {
        q: "Posso controllare i permessi della Data Room?",
        a: "Si, per ogni Data Room puoi configurare:\n\n\u2022 Permessi di download e stampa\n\u2022 Permessi di copia del testo\n\u2022 Indicizzazione sui motori di ricerca\n\u2022 Richiesta di NDA con o senza firma digitale\n\nQueste impostazioni si applicano a tutti i documenti nella cartella.",
      },
    ],
  },
  {
    id: "progetti",
    title: "Progetti e Fundraising",
    icon: Rocket,
    items: [
      {
        q: "Cos'e un Progetto su FoolShare?",
        a: "Un Progetto (o Project Room) e uno spazio dedicato per presentare la tua startup o iniziativa a potenziali investitori. Include una scheda progetto completa con descrizione, team, KPI, dettagli del round di finanziamento, pitch deck e una pagina pubblica professionale per raccogliere soft commitment dagli investitori.",
      },
      {
        q: "Come creo un nuovo Progetto?",
        a: 'Dalla Dashboard, clicca il pulsante "Project Room". Si aprira l\'editor del progetto dove puoi compilare tutte le informazioni. Il progetto viene salvato come bozza finche non lo attivi.',
      },
      {
        q: "Quali informazioni posso inserire nella scheda del Progetto?",
        a: "La scheda progetto e molto completa e include:\n\n\u2022 Informazioni base: nome, one-liner, descrizione dettagliata, settore, stage, sito web\n\u2022 Problema e Soluzione: descrivi il problema che risolvi e la tua soluzione\n\u2022 Modello di business: spiega come generi ricavi\n\u2022 Mercato: TAM, SAM, SOM e opportunita di mercato\n\u2022 Traction: metriche e risultati raggiunti\n\u2022 Team: aggiungi i membri del team con nome, ruolo e profilo LinkedIn\n\u2022 KPI: inserisci le metriche chiave della tua startup",
      },
      {
        q: "Come configuro il round di finanziamento?",
        a: 'Nella sezione "Funding" del progetto puoi definire:\n\n\u2022 Obiettivo di raccolta: l\'importo che vuoi raccogliere\n\u2022 Strumento: SAFE, Aumento di Capitale, Equity o Convertible Note\n\u2022 Valutazione: pre-money o post-money con il relativo importo\n\u2022 Cap e Sconto: per strumenti SAFE e Convertible Note\n\u2022 Ticket minimo e massimo: l\'investimento minimo e massimo accettato\n\u2022 Use of Funds: come verranno utilizzati i fondi raccolti (con percentuali)\n\u2022 Deadline: la data limite per i commitment',
      },
      {
        q: "Come funzionano i soft commitment degli investitori?",
        a: "Quando condividi il link del tuo progetto, gli investitori possono esprimere il loro interesse compilando un form con nome, email, importo desiderato e una nota opzionale. Possono scegliere se mostrare il loro nome pubblicamente, restare anonimi o visibili solo al founder. Tu puoi monitorare tutti i commitment dalla Dashboard del progetto, con lo stato aggiornato (interessato, soft committed, confermato).",
      },
      {
        q: "Come condivido il progetto con gli investitori?",
        a: "Il progetto ha una pagina pubblica accessibile tramite un link univoco (/p/nome-progetto). Puoi condividere questo link via email, messaggi o social media. La pagina mostra tutte le informazioni del progetto, il countdown alla deadline, il progresso della raccolta e il pulsante per esprimere interesse.",
      },
      {
        q: "Posso collegare documenti al progetto?",
        a: "Si, puoi collegare una Data Room (cartella) al tuo progetto. I documenti nella cartella saranno accessibili agli investitori dalla pagina del progetto. Le impostazioni di NDA e firma della cartella si applicano automaticamente, proteggendo i tuoi documenti riservati.",
      },
      {
        q: "Come funziona la deadline per i commitment?",
        a: "Puoi impostare una data limite per la raccolta dei commitment. La pagina pubblica del progetto mostra un countdown in tempo reale. Dopo la scadenza, gli investitori non potranno piu esprimere interesse tramite il form online.",
      },
      {
        q: "Cos'e un Broker/Procacciatore?",
        a: "FoolShare supporta la gestione di broker o procacciatori d'affari. Puoi creare codici referral personalizzati per ogni broker, che tracceranno automaticamente gli investitori arrivati tramite il loro link. Puoi anche configurare la commissione percentuale per ogni broker.",
      },
      {
        q: "Posso aggiungere collaboratori al progetto?",
        a: "Si, puoi invitare collaboratori al tuo progetto con accesso in sola lettura. I collaboratori possono visualizzare tutte le informazioni del progetto e i commitment, ma non possono modificare nulla.",
      },
      {
        q: "Posso usare le Funding Room da dispositivi mobili?",
        a: "No. Per ragioni di sicurezza e per garantire il corretto funzionamento di tutti i servizi, le Data Room e le Funding Room (Project Room) sono disponibili esclusivamente da browser desktop. L'accesso da smartphone e tablet non e supportato. Ti consigliamo di utilizzare un computer per gestire i tuoi progetti e le operazioni di fundraising.",
        mobileAlert: true,
      },
    ],
  },
  {
    id: "ma",
    title: "Progetti M&A",
    icon: Handshake,
    items: [
      {
        q: "Cos'e un Progetto M&A su FoolShare?",
        a: "Un Progetto M&A (Mergers & Acquisitions) e uno spazio dedicato per vendere la tua startup o azienda in modo professionale e riservato. Puoi pubblicare un annuncio anonimo nel marketplace pubblico, gestire le proposte di acquisto e coordinare la due diligence con potenziali acquirenti, il tutto dalla stessa piattaforma.",
      },
      {
        q: "Come creo un Progetto M&A?",
        a: 'Dalla Dashboard, clicca il pulsante "M&A Project" per creare un nuovo progetto di vendita. Si aprira l\'editor dove puoi compilare tutte le informazioni dell\'azienda e i dettagli della vendita.',
      },
      {
        q: "Quali informazioni devo inserire?",
        a: "Nella tab Overview inserisci le informazioni generali del progetto (nome, descrizione, team, KPI). Nella tab Vendita configuri i dettagli specifici:\n\n\u2022 Prezzo richiesto\n\u2022 Tipo di vendita: Vendita Asset, Vendita Equity, Licenza Tecnologia o Acqui-hire\n\u2022 Quota in vendita (es. 100%, 80%)\n\u2022 Revenue e profitto mensili\n\u2022 Multiplo di revenue\n\u2022 Numero dipendenti e anno di fondazione\n\u2022 Motivo della vendita\n\u2022 Asset inclusi nella vendita\n\u2022 Descrizione anonima: questa appare nel marketplace pubblico senza rivelare il nome della tua azienda",
      },
      {
        q: "Come funziona il marketplace anonimo?",
        a: "Quando pubblichi un Progetto M&A, questo appare nella pagina 'Progetti in Vendita' in forma completamente anonima. I visitatori vedono solo la descrizione anonima, il settore, il prezzo richiesto e la quota in vendita. Il nome dell'azienda non viene mai mostrato nel marketplace pubblico. Solo chi riceve il link diretto al progetto puo vedere i dettagli completi.",
      },
      {
        q: "Come funzionano le proposte di acquisto?",
        a: "Se attivi l'opzione 'Accetta Proposte' nella tab Vendita, i visitatori della pagina del tuo progetto vedranno un pulsante 'Fai una Proposta'. L'acquirente compila un modulo con nome, email, importo offerto e note opzionali. Tu ricevi un'email di notifica e trovi tutte le proposte nella tab Vendita, sotto 'Proposte di Acquisto'.",
      },
      {
        q: "Come gestisco le proposte ricevute?",
        a: "Nella tab Vendita del tuo progetto trovi la sezione 'Proposte di Acquisto' con tutte le offerte ricevute. Per ogni proposta puoi:\n\n\u2022 Accettare: l'acquirente riceve un'email automatica con la conferma e l'invito a contattarti per procedere\n\u2022 Rifiutare: la proposta viene archiviata\n\nPuoi vedere nome, email, importo offerto, data e eventuali note di ogni proposta.",
      },
      {
        q: "Come condivido il mio Progetto M&A?",
        a: "Il progetto ha una pagina pubblica con un link univoco. Puoi copiare il link dalla barra di condivisione in alto nella pagina di modifica, oppure usare il pulsante 'Preview' per visualizzare la pagina come la vedra un potenziale acquirente. Condividi il link via email, messaggi o social media.",
      },
      {
        q: "Posso collegare documenti riservati al progetto?",
        a: "Si, nella tab Documents puoi collegare una Data Room (cartella) contenente documenti riservati come bilanci, contratti, brevetti e altri materiali per la due diligence. Puoi proteggere l'accesso con NDA e firma digitale.",
      },
      {
        q: "Posso usare broker o procacciatori per la vendita?",
        a: "Si, nella tab Procacciatori puoi aggiungere broker con un codice referral personalizzato e una commissione percentuale sul prezzo di vendita. Il sistema traccia automaticamente le proposte arrivate tramite il link del broker e calcola la commissione corrispondente.",
      },
    ],
  },
  {
    id: "sicurezza",
    title: "Sicurezza e Privacy",
    icon: Shield,
    items: [
      {
        q: "Quanto sono sicuri i miei documenti su FoolShare?",
        a: "FoolShare utilizza la tecnologia Fragmentalis per garantire la massima sicurezza dei tuoi dati. I documenti sono archiviati su cloud sicuro con crittografia, i link di condivisione sono univoci e non prevedibili, e puoi aggiungere ulteriori livelli di protezione come password, email autorizzate e NDA con firma digitale.",
      },
      {
        q: "FoolShare accede ai miei documenti?",
        a: "No, FoolShare non accede, non utilizza e non condivide in alcun modo i contenuti dei tuoi documenti. La piattaforma si limita a fornire il servizio di archiviazione e condivisione sicura. I tuoi documenti rimangono di tua esclusiva proprieta.",
      },
      {
        q: "FoolShare rispetta il GDPR?",
        a: "Si, FoolShare rispetta pienamente il Regolamento (UE) 2016/679 (GDPR) e la normativa italiana vigente in materia di protezione dei dati personali. Puoi richiedere in qualsiasi momento l'accesso, la rettifica o la cancellazione dei tuoi dati personali.",
      },
      {
        q: "Come funziona la firma digitale dell'NDA?",
        a: "La firma digitale dell'NDA avviene attraverso il nostro partner SignatureAPI, che garantisce il valore legale della firma elettronica. Il firmatario riceve l'NDA, lo firma digitalmente e il sistema registra la firma con data, ora e indirizzo IP per una completa tracciabilita.",
      },
    ],
  },
  {
    id: "account",
    title: "Account e Abbonamenti",
    icon: CreditCard,
    items: [
      {
        q: "Quali piani offre FoolShare?",
        a: "FoolShare offre due piani principali:\n\n\u2022 Free: tutte le funzionalita con 10 MB di storage.\n\u2022 Premium (49 EUR/mese): 100 MB di storage, documenti illimitati, analytics avanzate, Project Room e Fundraising OS.\n\nPer chi ha bisogno di piu spazio, sono disponibili add-on storage:\n\u2022 Storage Plus (99 EUR/mese): 250 MB di storage.\n\u2022 Storage Business (199 EUR/mese): 1 GB di storage.\n\nIl piano Premium include 7 giorni di prova gratuita senza carta di credito.",
      },
      {
        q: "Come funziona la prova gratuita?",
        a: "Puoi provare FoolShare gratuitamente per 7 giorni con accesso a tutte le funzionalita. Non e richiesta alcuna carta di credito. Al termine del periodo di prova, puoi scegliere il piano piu adatto alle tue esigenze o continuare con il piano Free.",
      },
      {
        q: "Come posso cancellare il mio abbonamento?",
        a: "Puoi cancellare il tuo abbonamento in qualsiasi momento dalle Impostazioni del tuo account. L'abbonamento restera attivo fino alla scadenza del periodo gia pagato.",
      },
      {
        q: 'Come contatto il supporto?',
        a: 'Puoi contattarci tramite la pagina "Contattaci" o scrivendo direttamente a info@foolshare.com. Il nostro team risponde entro 24 ore lavorative.',
      },
    ],
  },
];

export default function FaqPage() {
  usePageMeta(
    "FAQ | FoolShare",
    "Domande frequenti su FoolShare: documenti, data room, fundraising, sicurezza e abbonamenti."
  );

  const [activeSection, setActiveSection] = useState("documenti");

  useEffect(() => {
    const handleScroll = () => {
      const offsets = sections.map((s) => {
        const el = document.getElementById(`faq-${s.id}`);
        if (!el) return { id: s.id, top: Infinity };
        return { id: s.id, top: el.getBoundingClientRect().top };
      });
      const current = offsets.reduce((closest, item) => {
        if (item.top <= 120 && item.top > closest.top) return item;
        return closest;
      }, { id: sections[0].id, top: -Infinity });
      setActiveSection(current.id);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToFaqSection = (id: string) => {
    const el = document.getElementById(`faq-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b">
        <div className="max-w-6xl mx-auto px-6">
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
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12 space-y-3">
            <h1
              className="text-3xl sm:text-4xl font-bold tracking-tight"
              data-testid="text-faq-title"
            >
              Domande Frequenti
            </h1>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Trova le risposte alle domande piu comuni su FoolShare, dalle
              funzionalita di base alle opzioni avanzate.
            </p>
          </div>

          <div className="flex gap-10">
            <aside className="hidden lg:block w-56 shrink-0">
              <div className="sticky top-24 space-y-1">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Indice
                </p>
                {sections.map((section) => {
                  const Icon = section.icon;
                  const isActive = activeSection === section.id;
                  return (
                    <button
                      key={section.id}
                      onClick={() => scrollToFaqSection(section.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-left transition-colors ${
                        isActive
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground"
                      }`}
                      data-testid={`toc-link-${section.id}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {section.title}
                    </button>
                  );
                })}
              </div>
            </aside>

            <div className="flex-1 min-w-0">
              {sections.map((section) => {
                const Icon = section.icon;
                return (
                  <div
                    key={section.id}
                    id={`faq-${section.id}`}
                    className="mb-12 scroll-mt-24"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div
                        className="w-10 h-10 rounded-md flex items-center justify-center shrink-0"
                        style={{
                          background: "hsl(var(--primary) / 0.1)",
                        }}
                      >
                        <Icon
                          className="w-5 h-5"
                          style={{ color: "hsl(var(--primary))" }}
                        />
                      </div>
                      <h2
                        className="text-xl font-semibold tracking-tight"
                        data-testid={`text-section-${section.id}`}
                      >
                        {section.title}
                      </h2>
                    </div>
                    <Accordion type="single" collapsible className="w-full">
                      {section.items.map((item, idx) => (
                        <AccordionItem
                          key={idx}
                          value={`${section.id}-${idx}`}
                        >
                          <AccordionTrigger
                            className="text-left text-sm font-medium"
                            data-testid={`faq-trigger-${section.id}-${idx}`}
                          >
                            {item.q}
                          </AccordionTrigger>
                          <AccordionContent>
                            {(item as any).mobileAlert ? (
                              <Alert className="border-orange-500/30 bg-orange-500/5" data-testid={`faq-content-${section.id}-${idx}`}>
                                <Monitor className="h-4 w-4 text-orange-500" />
                                <AlertDescription className="text-muted-foreground leading-relaxed whitespace-pre-line">
                                  {item.a}
                                </AlertDescription>
                              </Alert>
                            ) : (
                              <p
                                className="text-muted-foreground leading-relaxed whitespace-pre-line"
                                data-testid={`faq-content-${section.id}-${idx}`}
                              >
                                {item.a}
                              </p>
                            )}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <footer className="border-t py-8 px-6">
        <div className="max-w-6xl mx-auto text-center">
          <p className="text-sm text-muted-foreground">
            Non hai trovato la risposta che cercavi?{" "}
            <Link
              href="/contattaci"
              className="text-primary font-medium"
              data-testid="link-contattaci-footer"
            >
              Contattaci
            </Link>
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            © {new Date().getFullYear()} FoolShare. Tutti i diritti riservati.
          </p>
        </div>
      </footer>
    </div>
  );
}
