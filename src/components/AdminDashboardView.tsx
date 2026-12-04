import { useCallback, useEffect, useState } from 'react'
import {
  BadgeCheck,
  Coins,
  Database,
  Loader2,
  Save,
  Shield,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react'
import { api } from '../lib/api'
import type { AdminTaskRow, AdminUserRow, FeeConfig, FeeMode, PlatformStats } from '../types'
import { calculateSplitFee, DEFAULT_FEE_CONFIG, formatEur, formatEurCompact } from '../utils/fees'
import { SplitFeeTicket } from './SplitFeeTicket'

interface AdminDashboardViewProps {
  feeConfig: FeeConfig
  stats: PlatformStats
  onSaveGlobalFeeConfig: (config: FeeConfig) => Promise<void>
  onDataChanged: (msg: string) => void
}

export function AdminDashboardView({
  feeConfig,
  stats,
  onSaveGlobalFeeConfig,
  onDataChanged,
}: AdminDashboardViewProps) {
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [tasks, setTasks] = useState<AdminTaskRow[]>([])
  const [loading, setLoading] = useState(true)
  const [section, setSection] = useState<'users' | 'tasks' | 'fees'>('users')

  // Fee editor + simulator
  const [draftConfig, setDraftConfig] = useState<FeeConfig>(feeConfig)
  const [savingFee, setSavingFee] = useState(false)
  const [monthlyJobs, setMonthlyJobs] = useState(450)
  const [avgTicket, setAvgTicket] = useState(65)

  const loadAdmin = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getAdminOverview()
      setUsers(res.users)
      setTasks(res.tasks)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAdmin()
  }, [loadAdmin])

  const toggleVerify = async (u: AdminUserRow) => {
    await api.setUserVerified(u.id, !u.verified)
    await loadAdmin()
    onDataChanged(
      !u.verified
        ? `Badge verificato assegnato a ${u.name}.`
        : `Verifica rimossa da ${u.name}.`,
    )
  }

  const removeTask = async (t: AdminTaskRow) => {
    if (!window.confirm(`Rimuovere l’annuncio "${t.title}"?`)) return
    await api.deleteTask(t.id)
    await loadAdmin()
    onDataChanged('Annuncio rimosso dalla bacheca.')
  }

  const saveFees = async () => {
    setSavingFee(true)
    try {
      await onSaveGlobalFeeConfig(draftConfig)
    } finally {
      setSavingFee(false)
    }
  }

  const avgSplit = calculateSplitFee(avgTicket, draftConfig)
  const monthlyRevenue = monthlyJobs * avgSplit.platformRevenue
  const annualRevenue = monthlyRevenue * 12

  return (
    <div className="space-y-6">
      {/* Admin Header + Live D1 KPIs */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-[#18181B] p-6 text-[#FAF8F4] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Area Admin Riservata · Cloudflare D1
            </span>
            <h1 className="mt-2.5 font-display text-2xl font-extrabold sm:text-3xl">
              Pannello di controllo BROS Siracusa
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 font-mono-num text-xs text-[#D4D4D8]">
            <Database className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
            Database connesso
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] text-[#A1A1AA]">Utenti totali</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-white">
              {stats.totalUsers}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] text-[#A1A1AA]">Bro registrati</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-[#4ADE80]">
              {stats.totalBros}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] text-[#A1A1AA]">Annunci aperti</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-white">
              {stats.openTasks} / {stats.totalTasks}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] text-[#A1A1AA]">GMV confermato</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-white">
              {formatEurCompact(stats.gmvEur)}
            </p>
          </div>
          <div className="col-span-2 rounded-2xl border border-[#E85D2A]/40 bg-[#E85D2A]/15 p-3.5 sm:col-span-1">
            <p className="text-[11px] text-[#FDBA74]">Fee BROS maturate</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-[#FDE68A]">
              {formatEur(stats.revenueEur)}
            </p>
          </div>
        </div>
      </section>

      {/* Admin sub-tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'users' as const, label: `Utenti & Verifica Bro (${users.length})` },
          { id: 'tasks' as const, label: `Moderazione Annunci (${tasks.length})` },
          { id: 'fees' as const, label: 'Commissioni 50/50 & Simulatore' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
              section === tab.id
                ? 'border-[#18181B] bg-[#18181B] text-white'
                : 'border-[#E6DFD3] bg-white text-[#52525B] hover:border-[#18181B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* SECTION 1: USERS & BRO VERIFICATION */}
      {section === 'users' && (
        <section className="rounded-3xl border border-[#E6DFD3] bg-white p-5 overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-8 text-xs text-[#52525B]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Caricamento utenti...
            </div>
          ) : (
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD3] text-[#52525B]">
                  <th className="py-2.5 pr-4 font-bold">Utente</th>
                  <th className="py-2.5 px-3 font-bold">Contatti</th>
                  <th className="py-2.5 px-3 font-bold">Ruolo / Zona</th>
                  <th className="py-2.5 px-3 font-bold">Fiscale</th>
                  <th className="py-2.5 px-3 font-bold">Lavori / Rating</th>
                  <th className="py-2.5 pl-3 text-right font-bold">Stato verifica</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#FAF8F4]">
                    <td className="py-3 pr-4">
                      <p className="font-bold text-[#18181B]">
                        {u.name} {u.isAdmin && <span className="text-[#E85D2A]">(Admin)</span>}
                      </p>
                      <p className="text-[11px] text-[#71717A]">{u.specialty || '—'}</p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="text-[#18181B]">{u.email}</p>
                      <p className="font-mono-num text-[11px] text-[#52525B]">{u.phone || '—'}</p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold capitalize">{u.role}</p>
                      <p className="text-[11px] text-[#52525B]">
                        {u.city} · {u.neighborhood}
                      </p>
                    </td>
                    <td className="py-3 px-3 uppercase font-mono-num text-[11px]">{u.fiscalType}</td>
                    <td className="py-3 px-3 font-mono-num">
                      {u.completedJobs} · {u.rating.toFixed(1)}★
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => void toggleVerify(u)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                          u.verified
                            ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D] hover:bg-red-50 hover:text-red-700 hover:border-red-200'
                            : 'border-[#D4C9B8] bg-[#FAF8F4] text-[#18181B] hover:border-[#15803D] hover:text-[#15803D]'
                        }`}
                      >
                        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {u.verified ? 'Verificato' : 'Verifica ora'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* SECTION 2: TASK MODERATION */}
      {section === 'tasks' && (
        <section className="rounded-3xl border border-[#E6DFD3] bg-white p-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD3] text-[#52525B]">
                <th className="py-2.5 pr-4 font-bold">Annuncio</th>
                <th className="py-2.5 px-3 font-bold">Cliente</th>
                <th className="py-2.5 px-3 font-bold">Zona</th>
                <th className="py-2.5 px-3 font-bold">Prezzo</th>
                <th className="py-2.5 px-3 font-bold">Stato / Escrow</th>
                <th className="py-2.5 pl-3 text-right font-bold">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EAE0]">
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-[#FAF8F4]">
                  <td className="py-3 pr-4">
                    <p className="font-bold text-[#18181B]">{t.title}</p>
                    <p className="text-[11px] text-[#71717A]">{t.createdAt}</p>
                  </td>
                  <td className="py-3 px-3">{t.clientName}</td>
                  <td className="py-3 px-3">
                    {t.city} · {t.neighborhood}
                  </td>
                  <td className="py-3 px-3 font-mono-num font-bold">
                    {formatEurCompact(t.fixedPrice)}
                  </td>
                  <td className="py-3 px-3">
                    <span className="rounded-md bg-[#F3EFE7] px-2 py-0.5 font-mono-num text-[11px] font-bold">
                      {t.status}
                    </span>
                    {t.escrowRef && (
                      <span className="ml-1.5 font-mono-num text-[11px] text-[#15803D]">
                        {t.escrowRef}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => void removeTask(t)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-bold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Rimuovi
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* SECTION 3: GLOBAL FEE CONFIG + REVENUE SIMULATOR */}
      {section === 'fees' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#18181B]">
                  Tariffa globale 50/50 su Cloudflare D1
                </h2>
                <button
                  type="button"
                  onClick={() => setDraftConfig(DEFAULT_FEE_CONFIG)}
                  className="cursor-pointer rounded-lg border border-[#E6DFD3] px-3 py-1 text-xs font-semibold text-[#52525B]"
                >
                  Default (12% · € 4)
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'hybrid', label: 'Ibrida (% + min)' },
                    { id: 'percentage', label: 'Solo %' },
                    { id: 'fixed', label: 'Solo fissa' },
                  ] as Array<{ id: FeeMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraftConfig((p) => ({ ...p, mode: opt.id }))}
                    className={`cursor-pointer rounded-xl border py-2.5 text-xs font-bold ${
                      draftConfig.mode === opt.id
                        ? 'border-[#E85D2A] bg-[#FFF1EB] text-[#C2410C]'
                        : 'border-[#E6DFD3] bg-[#FAF8F4] text-[#52525B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {draftConfig.mode !== 'fixed' && (
                <div>
                  <div className="flex justify-between text-xs font-bold">
                    <span>Commissione totale</span>
                    <span className="font-mono-num text-[#E85D2A]">
                      {draftConfig.totalPercent}% ({draftConfig.totalPercent / 2}% +{' '}
                      {draftConfig.totalPercent / 2}%)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={20}
                    step={1}
                    value={draftConfig.totalPercent}
                    onChange={(e) =>
                      setDraftConfig((p) => ({ ...p, totalPercent: Number(e.target.value) }))
                    }
                    className="mt-2 w-full accent-[#E85D2A]"
                  />
                </div>
              )}

              {draftConfig.mode !== 'percentage' && (
                <div>
                  <div className="flex justify-between text-xs font-bold">
                    <span>
                      {draftConfig.mode === 'fixed' ? 'Fee fissa totale' : 'Fee minima totale'}
                    </span>
                    <span className="font-mono-num">{formatEur(draftConfig.fixedTotalEur)}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={16}
                    step={1}
                    value={draftConfig.fixedTotalEur}
                    onChange={(e) =>
                      setDraftConfig((p) => ({ ...p, fixedTotalEur: Number(e.target.value) }))
                    }
                    className="mt-2 w-full accent-[#18181B]"
                  />
                </div>
              )}

              <button
                type="button"
                disabled={savingFee}
                onClick={saveFees}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#18181B] py-3 text-xs font-bold text-white hover:bg-[#27272A] disabled:opacity-60"
              >
                {savingFee ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                Salva tariffa globale su Cloudflare D1
              </button>
            </div>

            <div className="lg:col-span-5">
              <SplitFeeTicket basePrice={avgTicket} feeConfig={draftConfig} />
            </div>
          </div>

          {/* Internal Revenue Projection */}
          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6">
            <h3 className="font-display text-lg font-bold text-[#18181B]">
              Simulatore interno proiezione ricavi (Siracusa & espansione)
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-5">
                <div>
                  <div className="flex justify-between text-xs font-bold">
                    <span>Lavori chiusi / mese</span>
                    <span className="font-mono-num">{monthlyJobs}</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={3000}
                    step={50}
                    value={monthlyJobs}
                    onChange={(e) => setMonthlyJobs(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[#E85D2A]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-bold">
                    <span>Ticket medio (€)</span>
                    <span className="font-mono-num">{formatEurCompact(avgTicket)}</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={200}
                    step={5}
                    value={avgTicket}
                    onChange={(e) => setAvgTicket(Number(e.target.value))}
                    className="mt-1.5 w-full accent-[#18181B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-7">
                <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4">
                  <p className="flex items-center justify-between text-xs text-[#52525B]">
                    GMV / mese <Users className="h-3.5 w-3.5" />
                  </p>
                  <p className="mt-2 font-mono-num text-xl font-extrabold">
                    {formatEurCompact(monthlyJobs * avgTicket)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#FDBA74] bg-[#FFF1EB] p-4">
                  <p className="flex items-center justify-between text-xs text-[#C2410C]">
                    Ricavo / mese <TrendingUp className="h-3.5 w-3.5" />
                  </p>
                  <p className="mt-2 font-mono-num text-xl font-extrabold text-[#C2410C]">
                    {formatEurCompact(monthlyRevenue)}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#18181B] p-4 text-white">
                  <p className="flex items-center justify-between text-xs text-[#D4D4D8]">
                    Ricavo / anno <Coins className="h-3.5 w-3.5 text-[#FDE68A]" />
                  </p>
                  <p className="mt-2 font-mono-num text-xl font-extrabold text-[#FDE68A]">
                    {formatEurCompact(annualRevenue)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
