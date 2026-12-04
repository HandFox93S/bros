import {
  CheckCircle2,
  KeyRound,
  Lock,
  MessageSquare,
  Plus,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'

interface HowItWorksViewProps {
  onOpenPostModal: () => void
  onOpenRegister: () => void
}

const FAQS = [
  {
    q: 'Come funziona il prezzo fisso?',
    a: 'Chi pubblica l’annuncio decide subito il compenso del lavoro. I Bro interessati confermano disponibilità e orario senza gare al ribasso o preventivi a sorpresa.',
  },
  {
    q: 'Quando viene mostrato il mio numero di telefono / WhatsApp?',
    a: 'Mai pubblicamente in bacheca. Il contatto WhatsApp diretto si sblocca solo tra il cliente e il Bro scelto nel momento in cui confermi l’incarico.',
  },
  {
    q: 'Quali lavori posso pubblicare su BROS?',
    a: 'Montaggio mobili, pulizie domestiche e turnover per case vacanza/B&B, giardinaggio, piccola manutenzione idraulica (rubinetti, sifoni), montaggio plafoniere, imbiancatura e aiuto traslochi. Per impianti a gas, caldaie o quadri elettrici certificati (DM 37/08) occorre sempre un tecnico abilitato.',
  },
  {
    q: 'Come funziona per gli Host di case vacanza?',
    a: 'Puoi spuntare "Casa vacanza / Turnover ricorrente" quando pubblichi: trovi Bro abituati ai ritmi check-out/check-in, cambio biancheria, foto di controllo finale e con Partita IVA.',
  },
]

export function HowItWorksView({ onOpenPostModal, onOpenRegister }: HowItWorksViewProps) {
  return (
    <div className="space-y-8">
      {/* Intro Hero */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-[#18181B] p-6 text-[#FAF8F4] sm:p-10">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Dimentica i 40 commenti “scrivimi in privato”.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#D4D4D8] sm:text-base">
            Su BROS fissi subito il prezzo del lavoretto, ricevi candidature ordinate con recensioni
            verificate e sblocchi chat e WhatsApp solo con la persona che scegli tu.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenPostModal}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E85D2A] px-5 py-3 text-sm font-bold text-white hover:bg-[#CF4B1B]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Pubblica un lavoro ora
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/20"
            >
              Diventa un Bro
            </button>
          </div>
        </div>
      </section>

      {/* 3 Steps */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          {
            step: '01',
            icon: Plus,
            title: 'Pubblica con foto e prezzo fisso',
            desc: 'Descrivi il lavoro in 60 secondi, carica fino a 3 foto dal telefono e scegli tu il compenso. Nessuna telefonata a vuoto o preventivi al buio.',
          },
          {
            step: '02',
            icon: UserCheck,
            title: 'Scegli tra i Bro candidati',
            desc: 'I Bro disponibili si candidano confermando orario e disponibilità. Confronta stelle, lavori già svolti e profilo verificato prima di scegliere.',
          },
          {
            step: '03',
            icon: Lock,
            title: 'Conferma & WhatsApp sbloccato',
            desc: 'Quando scegli il Bro si attivano la chat protetta e il contatto WhatsApp diretto. A lavoro terminato lasci la tua recensione verificata.',
          },
        ].map((item) => (
          <div key={item.step} className="rounded-3xl border border-[#E6DFD3] bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF1EB] text-[#E85D2A]">
                <item.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="font-mono-num text-2xl font-extrabold text-[#E6DFD3]">
                {item.step}
              </span>
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-[#18181B]">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52525B]">{item.desc}</p>
          </div>
        ))}
      </section>

      {/* Host Case Vacanza Callout */}
      <section className="flex flex-col justify-between gap-6 rounded-3xl border border-[#FDE68A] bg-[#FEF3C7]/45 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-3 py-1 text-xs font-bold text-[#92400E]">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Speciale Host & Case Vacanza
          </span>
          <h2 className="mt-3 font-display text-2xl font-bold text-[#18181B]">
            Gestisci B&B o case vacanza?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
            Tra check-out alle 10:30 e check-in alle 15:00 non puoi rischiare imprevisti. Su BROS
            trovi Bro locali affidabili per turnover pulizie, piccole riparazioni rapide e cura dei
            giardini delle ville al mare.
          </p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-[#18181B]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
              Prezzo fisso chiaro
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
              Profili verificati e P.IVA
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
              Chat & WhatsApp diretto
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPostModal}
          className="shrink-0 cursor-pointer rounded-xl bg-[#18181B] px-5 py-3 text-sm font-bold text-white hover:bg-[#27272A]"
        >
          Pubblica un turnover
        </button>
      </section>

      {/* FAQ */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-[#18181B]">Domande frequenti</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {FAQS.map((item) => (
            <div key={item.q} className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4">
              <h3 className="font-display text-base font-bold text-[#18181B]">{item.q}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
