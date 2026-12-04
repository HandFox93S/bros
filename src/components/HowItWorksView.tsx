import { useState } from 'react'
import {
  CheckCircle2,
  KeyRound,
  Lock,
  MessageSquare,
  Plus,
  Scale,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import type { FeeConfig } from '../types'
import { formatEurCompact } from '../utils/fees'
import { SplitFeeTicket } from './SplitFeeTicket'

interface HowItWorksViewProps {
  feeConfig: FeeConfig
  onOpenPostModal: () => void
  onOpenRegister: () => void
}

const FAQS = [
  {
    q: 'Perché la commissione è divisa 50/50 tra Cliente e Bro?',
    a: 'Vogliamo un sistema giusto: invece di caricare tutto sul cliente o togliere il 20% al lavoratore, BROS divide la commissione a metà. Entrambi vedono subito ogni centesimo prima di confermare.',
  },
  {
    q: 'Quando viene mostrato il mio numero di telefono / WhatsApp?',
    a: 'Mai pubblicamente in bacheca. Il contatto WhatsApp diretto si sblocca solo tra il cliente e il Bro scelto nel momento in cui l’incarico viene confermato con codice di protezione BROS.',
  },
  {
    q: 'Quali lavori posso pubblicare su BROS?',
    a: 'Montaggio mobili, pulizie domestiche e turnover per case vacanza/B&B, giardinaggio, piccola manutenzione idraulica (rubinetti, sifoni), montaggio plafoniere, imbiancatura e aiuto traslochi. Per impianti a gas, caldaie o quadri elettrici certificati (DM 37/08) occorre sempre un tecnico abilitato.',
  },
  {
    q: 'Come funziona per gli Host di case vacanza a Siracusa e Ortigia?',
    a: 'Puoi spuntare "Casa vacanza / Turnover ricorrente" quando pubblichi: trovi Bro già abituati ai ritmi check-out/check-in, cambio biancheria, foto di controllo finale e con P.IVA per la fattura.',
  },
]

export function HowItWorksView({
  feeConfig,
  onOpenPostModal,
  onOpenRegister,
}: HowItWorksViewProps) {
  const [calcPrice, setCalcPrice] = useState(70)

  return (
    <div className="space-y-8">
      {/* Intro Hero */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-[#18181B] p-6 text-[#FAF8F4] sm:p-10">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            Semplice, trasparente, locale
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Dimentica i 40 commenti “scrivimi in privato”.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#D4D4D8] sm:text-base">
            Su BROS chi ha bisogno di una mano fissa il prezzo fin da subito, chi lavora sa
            esattamente quanto incassa netto e la commissione si divide in parti uguali{' '}
            <strong>50/50</strong>.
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
              Iscriviti come Bro a Siracusa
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
            desc: 'Descrivi il lavoro in 60 secondi, carica fino a 3 foto dal telefono e scegli tu il compenso fisso. Nessuna telefonata a vuoto o preventivi al buio.',
          },
          {
            step: '02',
            icon: UserCheck,
            title: 'Scegli tra i Bro candidati',
            desc: 'I Bro della tua zona si candidano confermando orario e disponibilità. Confronta stelle, lavori già svolti e badge verificato prima di scegliere.',
          },
          {
            step: '03',
            icon: Lock,
            title: 'Lavoro protetto & WhatsApp sbloccato',
            desc: 'Quando confermi il Bro si attiva il codice BROS, si sbloccano chat diretta e WhatsApp e a lavoro terminato lasci la tua recensione verificata.',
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

      {/* Interactive Consumer 50/50 Calculator + Host Ortigia callout */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 lg:col-span-7 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#18181B]">
              Calcola subito la tua tariffa trasparente 50/50
            </h2>
            <p className="text-xs text-[#52525B]">
              Muovi il cursore per vedere esattamente quanto paga chi pubblica e quanto incassa chi
              svolge il lavoro.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="consumer-price" className="font-semibold text-[#18181B]">
                Prezzo fisso dell’annuncio
              </label>
              <span className="font-mono-num text-lg font-extrabold text-[#18181B]">
                {formatEurCompact(calcPrice)}
              </span>
            </div>
            <input
              id="consumer-price"
              type="range"
              min={20}
              max={250}
              step={5}
              value={calcPrice}
              onChange={(e) => setCalcPrice(Number(e.target.value))}
              className="mt-2 w-full accent-[#E85D2A] cursor-pointer"
            />
          </div>

          <SplitFeeTicket
            basePrice={calcPrice}
            feeConfig={feeConfig}
            showPlatformTake={false}
          />
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#FDE68A] bg-[#FEF3C7]/45 p-6 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-3 py-1 text-xs font-bold text-[#92400E]">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Speciale Host & Case Vacanza · Ortigia e Siracusa
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold text-[#18181B]">
              Gestisci B&B o case vacanza?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
              Tra check-out alle 10:30 e check-in alle 15:00 non puoi rischiare imprevisti. Su BROS
              trovi Bro locali affidabili per turnover pulizie, piccole riparazioni rapide e cura
              dei giardini delle ville al mare.
            </p>
            <ul className="mt-4 space-y-2 text-xs font-semibold text-[#18181B]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                Prezzo fisso chiaro prima di ogni turnover
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                Profili con P.IVA e recensioni verificate
              </li>
              <li className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                Chat salvata + WhatsApp sbloccato alla conferma
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={onOpenPostModal}
            className="mt-6 w-full cursor-pointer rounded-xl bg-[#18181B] py-3 text-sm font-bold text-white hover:bg-[#27272A]"
          >
            Pubblica il tuo primo turnover
          </button>
        </div>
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
