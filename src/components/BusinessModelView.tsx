import { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Scale,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { FeeConfig, FeeMode } from '../types'
import { calculateSplitFee, DEFAULT_FEE_CONFIG, formatEur, formatEurCompact } from '../utils/fees'
import { SplitFeeTicket } from './SplitFeeTicket'

interface BusinessModelViewProps {
  feeConfig: FeeConfig
  onUpdateFeeConfig: (config: FeeConfig) => void
  onGoToBoard: () => void
}

const SAMPLE_TIERS = [
  { label: 'Micro-aiuto (es. spostare divano)', price: 30 },
  { label: 'Turnover casa vacanza (bilocale)', price: 65 },
  { label: 'Montaggio armadio IKEA / Idraulica', price: 90 },
  { label: 'Giardinaggio / Imbiancatura stanza', price: 150 },
]

export function BusinessModelView({
  feeConfig,
  onUpdateFeeConfig,
  onGoToBoard,
}: BusinessModelViewProps) {
  const [samplePrice, setSamplePrice] = useState(80)
  const [monthlyJobs, setMonthlyJobs] = useState(600)
  const [avgTicket, setAvgTicket] = useState(75)

  const sampleSplit = calculateSplitFee(samplePrice, feeConfig)
  const avgSplit = calculateSplitFee(avgTicket, feeConfig)
  const monthlyGmv = monthlyJobs * avgTicket
  const monthlyRevenue = monthlyJobs * avgSplit.platformRevenue
  const annualRevenue = monthlyRevenue * 12

  const setMode = (mode: FeeMode) => {
    onUpdateFeeConfig({ ...feeConfig, mode })
  }

  return (
    <div className="space-y-8">
      {/* Pitch banner for the co-founder */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-[#18181B] p-6 text-[#FAF8F4] sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              Vista Strategica & Unit Economics
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              Modello di mediazione 50/50: nessuno paga tutto da solo.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#D4D4D8] sm:text-base">
              Ispirato alla trasparenza di Airbnb, BROS divide la commissione in parti uguali tra
              chi pubblica l’annuncio a prezzo fisso e il Bro che svolge il lavoro. Le modifiche
              che imposti qui sotto aggiornano in tempo reale tutta la bacheca.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToBoard}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[#FAF8F4] px-4 py-3 text-sm font-bold text-[#18181B] transition-colors hover:bg-[#F3EFE7]"
          >
            Torna alla bacheca live
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Live Fee Configurator + Live Preview Ticket */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#18181B]">
                Configura la struttura commissionale (live)
              </h2>
              <p className="text-xs text-[#52525B]">
                Scegli tra modello ibrido (consigliato), percentuale pura o fee fissa pura.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateFeeConfig(DEFAULT_FEE_CONFIG)}
              className="cursor-pointer rounded-lg border border-[#E6DFD3] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#52525B] hover:text-[#18181B]"
            >
              Ripristina default (12% · min € 4)
            </button>
          </div>

          {/* Mode tabs */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {[
              {
                id: 'hybrid' as FeeMode,
                title: 'Ibrida (% + minimo)',
                desc: 'Percentuale equa con protezione sui micro-lavori',
              },
              {
                id: 'percentage' as FeeMode,
                title: 'Percentuale pura',
                desc: 'Proporzionale al valore del lavoro',
              },
              {
                id: 'fixed' as FeeMode,
                title: 'Fee fissa pura',
                desc: 'Importo fisso diviso 50/50 su ogni ordine',
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`cursor-pointer rounded-2xl border p-3.5 text-left transition-all ${
                  feeConfig.mode === opt.id
                    ? 'border-[#E85D2A] bg-[#FFF1EB] shadow-xs'
                    : 'border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#D4C9B8]'
                }`}
              >
                <p className="text-xs font-bold text-[#18181B]">{opt.title}</p>
                <p className="mt-1 text-[11px] leading-snug text-[#52525B]">{opt.desc}</p>
              </button>
            ))}
          </div>

          {/* Sliders */}
          <div className="space-y-4 pt-1">
            {feeConfig.mode !== 'fixed' && (
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="total-percent" className="font-semibold text-[#18181B]">
                    Commissione totale piattaforma
                  </label>
                  <span className="font-mono-num font-bold text-[#E85D2A]">
                    {feeConfig.totalPercent}% ({feeConfig.totalPercent / 2}% Cliente +{' '}
                    {feeConfig.totalPercent / 2}% Bro)
                  </span>
                </div>
                <input
                  id="total-percent"
                  type="range"
                  min={4}
                  max={20}
                  step={1}
                  value={feeConfig.totalPercent}
                  onChange={(e) =>
                    onUpdateFeeConfig({ ...feeConfig, totalPercent: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-[#E85D2A] cursor-pointer"
                />
                <div className="flex justify-between font-mono-num text-[11px] text-[#71717A]">
                  <span>4% (2+2%)</span>
                  <span>12% (6+6%)</span>
                  <span>20% (10+10%)</span>
                </div>
              </div>
            )}

            {feeConfig.mode !== 'percentage' && (
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="fixed-eur" className="font-semibold text-[#18181B]">
                    {feeConfig.mode === 'fixed'
                      ? 'Fee fissa totale per transazione'
                      : 'Fee minima totale garantita'}
                  </label>
                  <span className="font-mono-num font-bold text-[#18181B]">
                    {formatEur(feeConfig.fixedTotalEur)} ({formatEur(feeConfig.fixedTotalEur / 2)} +{' '}
                    {formatEur(feeConfig.fixedTotalEur / 2)})
                  </span>
                </div>
                <input
                  id="fixed-eur"
                  type="range"
                  min={2}
                  max={16}
                  step={1}
                  value={feeConfig.fixedTotalEur}
                  onChange={(e) =>
                    onUpdateFeeConfig({ ...feeConfig, fixedTotalEur: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-[#18181B] cursor-pointer"
                />
                <div className="flex justify-between font-mono-num text-[11px] text-[#71717A]">
                  <span>€ 2 (€1+€1)</span>
                  <span>€ 4 (€2+€2)</span>
                  <span>€ 16 (€8+€8)</span>
                </div>
              </div>
            )}

            {/* Test job price */}
            <div className="border-t border-[#F0EAE0] pt-4">
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="sample-price" className="font-semibold text-[#18181B]">
                  Simula su un annuncio da:
                </label>
                <span className="font-mono-num text-base font-bold text-[#18181B]">
                  {formatEurCompact(samplePrice)}
                </span>
              </div>
              <input
                id="sample-price"
                type="range"
                min={20}
                max={250}
                step={5}
                value={samplePrice}
                onChange={(e) => setSamplePrice(Number(e.target.value))}
                className="mt-2 w-full accent-[#15803D] cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Live Ticket + Psychological comparison */}
        <div className="lg:col-span-5 space-y-4">
          <SplitFeeTicket basePrice={samplePrice} feeConfig={feeConfig} />

          {/* Comparison card: 50/50 vs 100% on one side */}
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
              Perché vince il 50/50 rispetto a chi carica tutto su un lato?
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3]/70 p-3">
                <p className="font-bold text-[#14532D]">Modello BROS (50/50)</p>
                <p className="mt-1 text-[#166534]">
                  Cliente: <strong className="font-mono-num">+{formatEur(sampleSplit.clientFee)}</strong>
                </p>
                <p className="text-[#166534]">
                  Bro: <strong className="font-mono-num">−{formatEur(sampleSplit.broFee)}</strong>
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-[#15803D]">
                  Percepito equo → alta conversione e meno disintermediazione.
                </p>
              </div>
              <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-3">
                <p className="font-bold text-[#52525B]">Modello 100% su un lato</p>
                <p className="mt-1 text-[#52525B]">
                  Un lato paga:{' '}
                  <strong className="font-mono-num text-[#B91C1C]">
                    {formatEur(sampleSplit.platformRevenue)}
                  </strong>
                </p>
                <p className="text-[#52525B]">L’altro lato: € 0,00</p>
                <p className="mt-1.5 text-[11px] text-[#71717A]">
                  Frizione doppia: spinge gli utenti a scambiarsi il numero fuori app.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Revenue Projection Simulator */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#18181B]">
              Proiezione ricavi BROS (simulatore di scala)
            </h2>
            <p className="text-xs text-[#52525B]">
              Stima il potenziale mensile e annuale con la configurazione fee attiva.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 font-mono-num text-xs font-bold text-[#15803D]">
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            Take rate effettivo: {((avgSplit.platformRevenue / avgTicket) * 100).toFixed(1)}%
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="monthly-jobs" className="font-semibold text-[#18181B]">
                  Lavori completati al mese
                </label>
                <span className="font-mono-num font-bold text-[#18181B]">
                  {monthlyJobs.toLocaleString('it-IT')} lavori/mese
                </span>
              </div>
              <input
                id="monthly-jobs"
                type="range"
                min={50}
                max={5000}
                step={50}
                value={monthlyJobs}
                onChange={(e) => setMonthlyJobs(Number(e.target.value))}
                className="mt-2 w-full accent-[#E85D2A] cursor-pointer"
              />
              <div className="flex justify-between font-mono-num text-[11px] text-[#71717A]">
                <span>50 (Lancio città)</span>
                <span>1.000 (Crescita)</span>
                <span>5.000 (Multi-città)</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="avg-ticket" className="font-semibold text-[#18181B]">
                  Prezzo medio annuncio
                </label>
                <span className="font-mono-num font-bold text-[#18181B]">
                  {formatEurCompact(avgTicket)}
                </span>
              </div>
              <input
                id="avg-ticket"
                type="range"
                min={30}
                max={200}
                step={5}
                value={avgTicket}
                onChange={(e) => setAvgTicket(Number(e.target.value))}
                className="mt-2 w-full accent-[#18181B] cursor-pointer"
              />
            </div>

            <div className="rounded-2xl bg-[#FAF8F4] p-4 border border-[#E6DFD3] space-y-2 text-xs text-[#52525B]">
              <p className="font-bold text-[#18181B]">Leve di retention incluse nel concept:</p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                Nicchia ad alta frequenza: pulizie turnover per host di case vacanza (2–4x/settimana).
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                Escrow + garanzia danni: motivo concreto per pagare sempre in piattaforma.
              </p>
            </div>
          </div>

          {/* KPI Output cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-7">
            <div className="flex flex-col justify-between rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
                <span>Volume transato (GMV)</span>
                <Users className="h-4 w-4 text-[#71717A]" aria-hidden="true" />
              </div>
              <div className="mt-4">
                <p className="font-mono-num text-2xl font-extrabold text-[#18181B]">
                  {formatEurCompact(monthlyGmv)}
                </p>
                <p className="text-[11px] text-[#52525B]">al mese tra Clienti e Bros</p>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#FDBA74] bg-[#FFF1EB] p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#C2410C]">
                <span>Ricavo BROS / mese</span>
                <TrendingUp className="h-4 w-4 text-[#E85D2A]" aria-hidden="true" />
              </div>
              <div className="mt-4">
                <p className="font-mono-num text-2xl font-extrabold text-[#C2410C]">
                  {formatEurCompact(monthlyRevenue)}
                </p>
                <p className="font-mono-num text-[11px] text-[#9A3412]">
                  {formatEur(avgSplit.platformRevenue)} / lavoro ({formatEur(avgSplit.clientFee)} +{' '}
                  {formatEur(avgSplit.broFee)})
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#18181B] bg-[#18181B] p-4 text-white">
              <div className="flex items-center justify-between text-xs font-semibold text-[#D4D4D8]">
                <span>Ricavo BROS / anno</span>
                <Coins className="h-4 w-4 text-[#FDE68A]" aria-hidden="true" />
              </div>
              <div className="mt-4">
                <p className="font-mono-num text-2xl font-extrabold text-[#FDE68A]">
                  {formatEurCompact(annualRevenue)}
                </p>
                <p className="text-[11px] text-[#A1A1AA]">
                  Run-rate annuo da sole commissioni 50/50
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Unit Economics Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD3] text-[#52525B]">
                <th className="py-2.5 pr-4 font-bold">Scenario tipico</th>
                <th className="py-2.5 px-3 font-bold">Prezzo fisso</th>
                <th className="py-2.5 px-3 font-bold">Fee Cliente (50%)</th>
                <th className="py-2.5 px-3 font-bold">Totale Cliente</th>
                <th className="py-2.5 px-3 font-bold">Fee Bro (50%)</th>
                <th className="py-2.5 px-3 font-bold">Netto Bro</th>
                <th className="py-2.5 pl-3 text-right font-bold text-[#18181B]">Ricavo BROS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EAE0]">
              {SAMPLE_TIERS.map((tier) => {
                const s = calculateSplitFee(tier.price, feeConfig)
                return (
                  <tr key={tier.label} className="hover:bg-[#FAF8F4]">
                    <td className="py-3 pr-4 font-semibold text-[#18181B]">{tier.label}</td>
                    <td className="font-mono-num py-3 px-3 font-bold text-[#18181B]">
                      {formatEur(s.basePrice)}
                    </td>
                    <td className="font-mono-num py-3 px-3 text-[#C2410C]">
                      + {formatEur(s.clientFee)}
                    </td>
                    <td className="font-mono-num py-3 px-3 font-semibold text-[#18181B]">
                      {formatEur(s.clientTotal)}
                    </td>
                    <td className="font-mono-num py-3 px-3 text-[#15803D]">
                      − {formatEur(s.broFee)}
                    </td>
                    <td className="font-mono-num py-3 px-3 font-bold text-[#15803D]">
                      {formatEur(s.broNetPayout)}
                    </td>
                    <td className="font-mono-num py-3 pl-3 text-right font-extrabold text-[#18181B]">
                      {formatEur(s.platformRevenue)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
