import { ShieldCheck, X } from 'lucide-react'

export type LegalDocType = 'terms' | 'privacy' | 'safety'

interface LegalModalProps {
  doc: LegalDocType
  onClose: () => void
}

const CONTENT: Record<LegalDocType, { title: string; subtitle: string; sections: Array<{ h: string; p: string }> }> = {
  terms: {
    title: 'Termini di Servizio BROS',
    subtitle: 'Condizioni di utilizzo del marketplace locale di servizi a prezzo fisso',
    sections: [
      {
        h: '1. Ruolo della piattaforma',
        p: 'BROS opera come intermediario tecnologico che mette in contatto utenti privati/host ("Clienti") e prestatori indipendenti ("Bro") per incarichi locali a prezzo fisso. I Bro operano in autonomia come lavoratori autonomi (Partita IVA) o tramite prestazione occasionale nei limiti di legge.',
      },
      {
        h: '2. Prezzo fisso e commissione equa 50/50',
        p: 'Il prezzo base dell’incarico viene stabilito dal Cliente prima della pubblicazione. La commissione di servizio BROS viene ripartita esattamente al 50% tra Cliente e Bro ed è sempre mostrata in modo trasparente prima della conferma.',
      },
      {
        h: '3. Conferma incarico e cancellazioni',
        p: 'Il Cliente può annullare gratuitamente un annuncio finché è in stato "Aperto". Una volta scelto un Bro e attivato il codice prenotazione BROS, eventuali modifiche di orario devono essere concordate tramite la chat integrata.',
      },
    ],
  },
  privacy: {
    title: 'Informativa Privacy (GDPR)',
    subtitle: 'Trattamento dei dati personali ai sensi del Regolamento UE 2016/679',
    sections: [
      {
        h: '1. Dati raccolti',
        p: 'Raccogliamo esclusivamente i dati necessari al funzionamento del servizio: nome, email, numero WhatsApp/telefono, zona operativa, annunci pubblicati, foto allegate e messaggi di chat tra le parti confermate.',
      },
      {
        h: '2. Protezione del numero di telefono',
        p: 'Il tuo numero WhatsApp non viene mai esposto pubblicamente in bacheca né indicizzato. Viene condiviso esclusivamente con la controparte nel momento in cui confermi un incarico.',
      },
      {
        h: '3. Sicurezza e conservazione',
        p: 'Le password sono protette con crittografia PBKDF2-SHA256 con salt individuale. Puoi richiedere in qualsiasi momento la modifica o la cancellazione del tuo account contattando il supporto BROS.',
      },
    ],
  },
  safety: {
    title: 'Sicurezza & Lavori Abilitati (DM 37/08)',
    subtitle: 'Linee guida per clienti e Bro su interventi domestici sicuri',
    sections: [
      {
        h: '1. Lavori consentiti a tutti i Bro',
        p: 'Montaggio mobili, mensole, pulizie domestiche e turnover case vacanza, giardinaggio e potature leggere, piccola imbiancatura, spostamento arredi, sostituzione rubinetti/sifoni e corpi illuminanti su punti già predisposti.',
      },
      {
        h: '2. Impianti soggetti ad abilitazione (DM 37/08)',
        p: 'Interventi su caldaie, impianti a gas, rifacimento quadri elettrici o certificazioni di conformità possono essere eseguiti esclusivamente da tecnici abilitati con Partita IVA e requisiti di legge.',
      },
      {
        h: '3. Comportamento e recensioni verificate',
        p: 'Solo i lavori effettivamente assegnati e completati su BROS generano una recensione verificata. Segnala subito comportamenti scorretti al team BROS Siracusa.',
      },
    ],
  },
}

export function LegalModal({ doc, onClose }: LegalModalProps) {
  const data = CONTENT[doc]
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#18181B]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-title"
    >
      <div
        className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#E6DFD3] bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-[#FAF8F4] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#15803D]" aria-hidden="true" />
            <div>
              <h2 id="legal-title" className="font-display text-lg font-bold text-[#18181B]">
                {data.title}
              </h2>
              <p className="text-[11px] text-[#52525B]">{data.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi informativa"
            className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-white p-2 text-[#52525B] hover:bg-[#F3EFE7]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {data.sections.map((s) => (
            <div key={s.h} className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4">
              <h3 className="font-display text-sm font-bold text-[#18181B]">{s.h}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">{s.p}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
