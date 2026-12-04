import { useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Database,
  Loader2,
  Save,
  Scale,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { AuthUser, FeeConfig, FeeMode, PlatformStats } from '../types'
import { calculateSplitFee, DEFAULT_FEE_CONFIG, formatEur, formatEurCompact } from '../utils/fees'
import { SplitFeeTicket } from './SplitFeeTicket'

interface BusinessModelViewProps {
  feeConfig: FeeConfig
  stats: PlatformStats
  user: AuthUser | null
  onSaveGlobalFeeConfig: (config: FeeConfig) => Promise<void>
  onGoToBoard: () => void
}

const SAMPLE_TIERS = [
  { label: 'Micro-aiuto (es. spostare divano)', price: 30 },
  { label: 'Turnover casa vacanza Ortigia (bilocale)', price: 65 },
  { label: 'Montaggio armadio IKEA / Piccola idraulica', price: 90 },
  { label: 'Giardinaggio villetta mare / Imbiancatura', price: 150 },
]

export function BusinessModelView({
  feeConfig,
  stats,
  user,
  onSaveGlobalFeeConfig,
  onGoToBoard,
}: BusinessModelViewProps) {
  const [draftConfig, setDraftConfig] = useState<FeeConfig>(feeConfig)
  const [saving, setSaving] = useState(false)
  const [samplePrice, setSamplePrice] = useState(65)
  const [monthlyJobs, setMonthlyJobs] = useState(450)
  const [avgTicket, setAvgTicket] = useState(65)

  const sampleSplit = calculateSplitFee(samplePrice, draftConfig)
  const avgSplit = calculateSplitFee(avgTicket, draftConfig)
  const monthlyGmv = monthlyJobs * avgTicket
  const monthlyRevenue = monthlyJobs * avgSplit.platformRevenue
  const annualRevenue = monthlyRevenue * 12

  const hasChanges =
    draftConfig.mode !== feeConfig.mode ||
    draftConfig.totalPercent !== feeConfig.totalPercent ||
    draftConfig.fixedTotalEur !== feeConfig.fixedTotalEur

  const setMode = (mode: FeeMode) => {
    setDraftConfig((prev) => ({ ...prev, mode }))
  }

  const handlePersist = async () => {
    setSaving(true)
    try {
      await onSaveGlobalFeeConfig(draftConfig)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Live D1 Platform Telemetry Banner */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-[#18181B] p-6 text-[#FAF8F4] sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Dati Reali Cloudflare D1 · Lancio Siracusa
            </span>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              Trasparenza 50/50 & Cruscotto Live BROS
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#D4D4D8] sm:text-base">
              I numeri qui sotto arrivano in tempo reale dal database Cloudflare D1 della
              piattaforma. Più sotto trovi il simulatore per testare tariffe e proiezioni su
              Siracusa.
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

        {/* Real DB KPIs */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-medium text-[#A1A1AA]">Utenti registrati</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-white">
              {stats.totalUsers}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-medium text-[#A1A1AA]">Bro disponibili</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-[#4ADE80]">
              {stats.totalBros}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-medium text-[#A1A1AA]">Annunci aperti</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-white">
              {stats.openTasks} / {stats.totalTasks}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] font-medium text-[#A1A1AA]">GMV in Escrow/Chiuso</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-white">
              {formatEurCompact(stats.gmvEur)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E85D2A]/40 bg-[#E85D2A]/15 p-3.5 col-span-2 sm:col-span-1">
            <p className="text-[11px] font-medium text-[#FDBA74]">Fee BROS maturate</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-[#FDE68A]">
              {formatEur(stats.revenueEur)}
            </p>
          </div>
        </div>
      </section>

      {/* Live Fee Configurator + Live Preview Ticket */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#18181B]">
                Simula & configura la fee 50/50
              </h2>
              <p className="text-xs text-[#52525B]">
                Scegli tra modello ibrido (consigliato), percentuale pura o fee fissa pura.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDraftConfig(DEFAULT_FEE_CONFIG)}
              className="cursor-pointer rounded-lg border border-[#E6DFD3] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#52525B] hover:text-[#18181B]"
            >
              Default (12% · min € 4)
            </button>
          </div>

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
                  draftConfig.mode === opt.id
                    ? 'border-[#E85D2A] bg-[#FFF1EB] shadow-xs'
                    : 'border-[#E6DFD3] bg-[#FAF8F4] hover:border-[#D4C9B8]'
                }`}
              >
                <p className="text-xs font-bold text-[#18181B]">{opt.title}</p>
                <p className="mt-1 text-[11px] leading-snug text-[#52525B]">{opt.desc}</p>
              </button>
            ))}
          </div>

          <div className="space-y-4 pt-1">
            {draftConfig.mode !== 'fixed' && (
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="total-percent" className="font-semibold text-[#18181B]">
                    Commissione totale piattaforma
                  </label>
                  <span className="font-mono-num font-bold text-[#E85D2A]">
                    {draftConfig.totalPercent}% ({draftConfig.totalPercent / 2}% Cliente +{' '}
                    {draftConfig.totalPercent / 2}% Bro)
                  </span>
                </div>
                <input
                  id="total-percent"
                  type="range"
                  min={4}
                  max={20}
                  step={1}
                  value={draftConfig.totalPercent}
                  onChange={(e) =>
                    setDraftConfig((prev) => ({ ...prev, totalPercent: Number(e.target.value) }))
                  }
                  className="mt-2 w-full accent-[#E85D2A] cursor-pointer"
                />
              </div>
            )}

            {draftConfig.mode !== 'percentage' && (
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="fixed-eur" className="font-semibold text-[#18181B]">
                    {draftConfig.mode === 'fixed'
                      ? 'Fee fissa totale per transazione'
                      : 'Fee minima totale garantita'}
                  </label>
                  <span className="font-mono-num font-bold text-[#18181B]">
                    {formatEur(draftConfig.fixedTotalEur)} (
                    {formatEur(draftConfig.fixedTotalEur / 2)} +{' '}
                    {formatEur(draftConfig.fixedTotalEur / 2)})
                  </span>
                </div>
                <input
                  id="fixed-eur"
                  type="range"
                  min={2}
                  max={16}
                  step={1}
                  value={draftConfig.fixedTotalEur}
                  onChange={(e) =>
                    setDraftConfig((prev) => ({ ...prev, fixedTotalEur: Number(e.target.value) }))
                  }
                  className="mt-2 w-full accent-[#18181B] cursor-pointer"
                />
              </div>
            )}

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

            {user?.isAdmin && hasChanges && (
              <button
                type="button"
                disabled={saving}
                onClick={handlePersist}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 py-3 text-xs font-bold text-white hover:bg-[#27272A] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                Salva questa fee come tariffa globale su Cloudflare D1
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <SplitFeeTicket basePrice={samplePrice} feeConfig={draftConfig} />

          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#52525B]">
              <Scale className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
              BROS 50/50 vs modello 100% su un lato
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF3]/70 p-3">
                <p className="font-bold text-[#14532D]">Modello BROS (50/50)</p>
                <p className="mt-1 text-[#166534]">
                  Cliente:{' '}
                  <strong className="font-mono-num">+{formatEur(sampleSplit.clientFee)}</strong>
                </p>
                <p className="text-[#166534]">
                  Bro: <strong className="font-mono-num">−{formatEur(sampleSplit.broFee)}</strong>
                </p>
              </div>
              <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-3">
                <p className="font-bold text-[#52525B]">100% su un solo lato</p>
                <p className="mt-1 text-[#52525B]">
                  Un lato paga:{' '}
                  <strong className="font-mono-num text-[#B91C1C]">
                    {formatEur(sampleSplit.platformRevenue)}
                  </strong>
                </p>
                <p className="text-[#52525B]">L’altro: € 0,00</p>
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
              Proiezione ricavi Siracusa & scala regionale
            </h2>
            <p className="text-xs text-[#52525B]">
              Default impostato sul Mid Case di Siracusa (450 lavori chiusi/mese · € 65 medi).
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 font-mono-num text-xs font-bold text-[#15803D]">
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            Take rate: {((avgSplit.platformRevenue / avgTicket) * 100).toFixed(1)}%
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="monthly-jobs" className="font-semibold text-[#18181B]">
                  Lavori chiusi al mese
                </label>
                <span className="font-mono-num font-bold text-[#18181B]">
                  {monthlyJobs.toLocaleString('it-IT')} / mese
                </span>
              </div>
              <input
                id="monthly-jobs"
                type="range"
                min={50}
                max={3000}
                step={50}
                value={monthlyJobs}
                onChange={(e) => setMonthlyJobs(Number(e.target.value))}
                className="mt-2 w-full accent-[#E85D2A] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="avg-ticket" className="font-semibold text-[#18181B]">
                  Ticket medio annuncio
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
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                Infrastruttura Cloudflare Workers + D1: € 0 – € 5/mese anche a 1.000 annunci/mese.
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                Contatti WhatsApp sbloccati solo dopo conferma Escrow per frenare disintermediazione.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-7">
            <div className="flex flex-col justify-between rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4">
              <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
                <span>GMV mensile</span>
                <Users className="h-4 w-4 text-[#71717A]" aria-hidden="true" />
              </div>
              <div className="mt-4">
                <p className="font-mono-num text-2xl font-extrabold text-[#18181B]">
                  {formatEurCompact(monthlyGmv)}
                </p>
                <p className="text-[11px] text-[#52525B]">transato locale/mese</p>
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
                  {formatEur(avgSplit.platformRevenue)} / lavoro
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
                <p className="text-[11px] text-[#A1A1AA]">run-rate lordo 50/50</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD3] text-[#52525B]">
                <th className="py-2.5 pr-4 font-bold">Scenario Siracusa</th>
                <th className="py-2.5 px-3 font-bold">Prezzo fisso</th>
                <th className="py-2.5 px-3 font-bold">Fee Cliente</th>
                <th className="py-2.5 px-3 font-bold">Totale Cliente</th>
                <th className="py-2.5 px-3 font-bold">Fee Bro</th>
                <th className="py-2.5 px-3 font-bold">Netto Bro</th>
                <th className="py-2.5 pl-3 text-right font-bold text-[#18181B]">Ricavo BROS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EAE0]">
              {SAMPLE_TIERS.map((tier) => {
                const s = calculateSplitFee(tier.price, draftConfig)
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
