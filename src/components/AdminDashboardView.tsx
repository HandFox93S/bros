import { useCallback, useEffect, useState } from 'react'
import {
  BadgeCheck,
  Ban,
  Building2,
  CheckCircle2,
  Coins,
  CreditCard,
  Database,
  Eye,
  Loader2,
  Save,
  Shield,
  Trash2,
  TrendingUp,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { api } from '../lib/api'
import type {
  AdminBroRow,
  AdminClientRow,
  AdminTaskRow,
  FeeConfig,
  FeeMode,
  PlatformStats,
} from '../types'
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
  const [bros, setBros] = useState<AdminBroRow[]>([])
  const [clients, setClients] = useState<AdminClientRow[]>([])
  const [tasks, setTasks] = useState<AdminTaskRow[]>([])
  const [loading, setLoading] = useState(true)
  const [section, setSection] = useState<'bros' | 'clients' | 'tasks' | 'fees'>('bros')

  // Bro filters & KYC document viewer
  const [broStatusFilter, setBroStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')
  const [broTypeFilter, setBroTypeFilter] = useState<'all' | 'persona' | 'azienda'>('all')
  const [inspectingBro, setInspectingBro] = useState<AdminBroRow | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [actionBusy, setActionBusy] = useState(false)

  // Fee editor + simulator
  const [draftConfig, setDraftConfig] = useState<FeeConfig>(feeConfig)
  const [savingFee, setSavingFee] = useState(false)
  const [monthlyJobs, setMonthlyJobs] = useState(450)
  const [avgTicket, setAvgTicket] = useState(65)

  const loadAdmin = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getAdminOverview()
      setBros(res.bros)
      setClients(res.clients)
      setTasks(res.tasks)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAdmin()
  }, [loadAdmin])

  const handleReviewBro = async (bro: AdminBroRow, decision: 'approved' | 'rejected') => {
    setActionBusy(true)
    try {
      await api.reviewBroKyc(bro.id, decision, decision === 'rejected' ? rejectReason : '')
      setInspectingBro(null)
      setRejectReason('')
      await loadAdmin()
      onDataChanged(
        decision === 'approved'
          ? `Bro ${bro.companyName || bro.name} approvato e attivato!`
          : `Verifica di ${bro.companyName || bro.name} respinta con notifica.`,
      )
    } finally {
      setActionBusy(false)
    }
  }

  const handleToggleAccountStatus = async (
    id: string,
    label: string,
    currentStatus: 'active' | 'suspended',
  ) => {
    const next = currentStatus === 'active' ? 'suspended' : 'active'
    if (
      next === 'suspended' &&
      !window.confirm(`Sospendere l’account di ${label}? Verrà disconnesso subito.`)
    ) {
      return
    }
    setActionBusy(true)
    try {
      await api.setUserStatus(id, next)
      await loadAdmin()
      onDataChanged(
        next === 'suspended' ? `Account ${label} sospeso.` : `Account ${label} riattivato.`,
      )
    } finally {
      setActionBusy(false)
    }
  }

  const removeTask = async (t: AdminTaskRow) => {
    if (!window.confirm(`Rimuovere l’annuncio "${t.title}"?`)) return
    await api.deleteTask(t.id)
    await loadAdmin()
    onDataChanged('Annuncio rimosso.')
  }

  const saveFees = async () => {
    setSavingFee(true)
    try {
      await onSaveGlobalFeeConfig(draftConfig)
    } finally {
      setSavingFee(false)
    }
  }

  const pendingBrosCount = bros.filter((b) => b.verificationStatus === 'pending').length
  const filteredBros = bros.filter((b) => {
    if (broStatusFilter !== 'all' && b.verificationStatus !== broStatusFilter) return false
    if (broTypeFilter !== 'all' && b.broType !== broTypeFilter) return false
    return true
  })

  const avgSplit = calculateSplitFee(avgTicket, draftConfig)
  const monthlyRevenue = monthlyJobs * avgSplit.platformRevenue
  const annualRevenue = monthlyRevenue * 12

  return (
    <div className="space-y-6">
      {/* Admin Header + Live KPIs */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-[#18181B] p-6 text-[#FAF8F4] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Dashboard Admin · Siracusa
            </span>
            <h1 className="mt-2.5 font-display text-2xl font-extrabold sm:text-3xl">
              Controllo Bros, Persone & Annunci
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 font-mono-num text-xs text-[#D4D4D8]">
            <Database className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
            Cloudflare D1 Live
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-[#FDBA74]/40 bg-[#E85D2A]/15 p-3.5">
            <p className="text-[11px] text-[#FDBA74]">Bro da verificare (CI)</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-[#FDE68A]">
              {pendingBrosCount}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] text-[#A1A1AA]">Bro approvati</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-[#4ADE80]">
              {stats.totalBros}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] text-[#A1A1AA]">Persone (Clienti)</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-white">
              {stats.totalClients}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
            <p className="text-[11px] text-[#A1A1AA]">Annunci aperti</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-white">
              {stats.openTasks} / {stats.totalTasks}
            </p>
          </div>
          <div className="col-span-2 rounded-2xl border border-white/10 bg-white/5 p-3.5 sm:col-span-1">
            <p className="text-[11px] text-[#A1A1AA]">Fee maturate</p>
            <p className="mt-1 font-mono-num text-xl font-extrabold text-white">
              {formatEur(stats.revenueEur)}
            </p>
          </div>
        </div>
      </section>

      {/* Admin Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSection('bros')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
            section === 'bros'
              ? 'border-[#18181B] bg-[#18181B] text-white'
              : 'border-[#E6DFD3] bg-white text-[#52525B] hover:border-[#18181B]'
          }`}
        >
          Controllo Bros ({bros.length})
          {pendingBrosCount > 0 && (
            <span className="rounded-full bg-[#E85D2A] px-1.5 py-0.5 font-mono-num text-[10px] text-white">
              {pendingBrosCount} nuovi
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSection('clients')}
          className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
            section === 'clients'
              ? 'border-[#18181B] bg-[#18181B] text-white'
              : 'border-[#E6DFD3] bg-white text-[#52525B] hover:border-[#18181B]'
          }`}
        >
          Persone / Clienti ({clients.length})
        </button>

        <button
          type="button"
          onClick={() => setSection('tasks')}
          className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
            section === 'tasks'
              ? 'border-[#18181B] bg-[#18181B] text-white'
              : 'border-[#E6DFD3] bg-white text-[#52525B] hover:border-[#18181B]'
          }`}
        >
          Annunci ({tasks.length})
        </button>

        <button
          type="button"
          onClick={() => setSection('fees')}
          className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold transition-colors ${
            section === 'fees'
              ? 'border-[#18181B] bg-[#18181B] text-white'
              : 'border-[#E6DFD3] bg-white text-[#52525B] hover:border-[#18181B]'
          }`}
        >
          Commissioni & Simulatore
        </button>
      </div>

      {/* SECTION 1: BROS & KYC ID CARD REVIEW */}
      {section === 'bros' && (
        <section className="space-y-4 rounded-3xl border border-[#E6DFD3] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tutti' },
                  { id: 'pending', label: `In attesa (${pendingBrosCount})` },
                  { id: 'approved', label: 'Approvati' },
                  { id: 'rejected', label: 'Respinti' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setBroStatusFilter(f.id)}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold ${
                    broStatusFilter === f.id
                      ? 'border-[#E85D2A] bg-[#FFF1EB] text-[#C2410C]'
                      : 'border-[#E6DFD3] bg-[#FAF8F4] text-[#52525B]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tutti i tipi' },
                  { id: 'persona', label: 'Persone' },
                  { id: 'azienda', label: 'Aziende' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setBroTypeFilter(t.id)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                    broTypeFilter === t.id
                      ? 'border-[#18181B] bg-[#18181B] text-white'
                      : 'border-[#E6DFD3] bg-[#FAF8F4] text-[#52525B]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 p-8 text-xs text-[#52525B]">
              <Loader2 className="h-4 w-4 animate-spin" />
              Caricamento Bro...
            </div>
          ) : filteredBros.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#71717A]">
              Nessun Bro corrisponde a questo filtro.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DFD3] text-[#52525B]">
                    <th className="py-2.5 pr-3 font-bold">Bro / Tipo</th>
                    <th className="py-2.5 px-3 font-bold">Contatti</th>
                    <th className="py-2.5 px-3 font-bold">P.IVA / Specialità</th>
                    <th className="py-2.5 px-3 font-bold">Verifica CI</th>
                    <th className="py-2.5 pl-3 text-right font-bold">Azioni</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAE0]">
                  {filteredBros.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAF8F4]">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-1.5">
                          {b.broType === 'azienda' ? (
                            <span className="inline-flex items-center gap-1 rounded bg-[#FFF1EB] px-1.5 py-0.5 text-[10px] font-bold text-[#C2410C]">
                              <Building2 className="h-3 w-3" /> Azienda
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-[#F3EFE7] px-1.5 py-0.5 text-[10px] font-bold text-[#3F3F46]">
                              <User className="h-3 w-3" /> Persona
                            </span>
                          )}
                          {b.accountStatus === 'suspended' && (
                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                              Sospeso
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-bold text-[#18181B]">
                          {b.broType === 'azienda' && b.companyName ? b.companyName : b.name}
                        </p>
                        {b.broType === 'azienda' && b.companyName && (
                          <p className="text-[11px] text-[#71717A]">Ref: {b.name}</p>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-[#18181B]">{b.email}</p>
                        <p className="font-mono-num text-[11px] text-[#52525B]">{b.phone || '—'}</p>
                      </td>
                      <td className="py-3 px-3">
                        {b.vatNumber && (
                          <p className="font-mono-num text-[11px] font-bold text-[#18181B]">
                            P.IVA: {b.vatNumber}
                          </p>
                        )}
                        <p className="text-[11px] text-[#52525B]">{b.specialty || '—'}</p>
                      </td>
                      <td className="py-3 px-3">
                        {b.verificationStatus === 'approved' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                            <BadgeCheck className="h-3.5 w-3.5" /> Approvato
                          </span>
                        ) : b.verificationStatus === 'pending' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
                            <CreditCard className="h-3.5 w-3.5" /> In attesa CI
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700">
                            Respinto
                          </span>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectingBro(b)
                              setRejectReason(b.verificationNote || '')
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D4C9B8] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#18181B] hover:border-[#E85D2A]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Controlla CI
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() =>
                              void handleToggleAccountStatus(
                                b.id,
                                b.companyName || b.name,
                                b.accountStatus,
                              )
                            }
                            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
                              b.accountStatus === 'suspended'
                                ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                                : 'border-red-200 bg-red-50 text-red-700'
                            }`}
                          >
                            <Ban className="h-3 w-3" />
                            {b.accountStatus === 'suspended' ? 'Riattiva' : 'Sospendi'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: CLIENTS (PERSONE CHE PUBBLICANO) */}
      {section === 'clients' && (
        <section className="rounded-3xl border border-[#E6DFD3] bg-white p-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD3] text-[#52525B]">
                <th className="py-2.5 pr-4 font-bold">Persona (Cliente)</th>
                <th className="py-2.5 px-3 font-bold">Contatti</th>
                <th className="py-2.5 px-3 font-bold">Zona Siracusa</th>
                <th className="py-2.5 px-3 font-bold">Annunci pubblicati</th>
                <th className="py-2.5 px-3 font-bold">Stato</th>
                <th className="py-2.5 pl-3 text-right font-bold">Azione</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EAE0]">
              {clients.map((cl) => (
                <tr key={cl.id} className="hover:bg-[#FAF8F4]">
                  <td className="py-3 pr-4">
                    <p className="font-bold text-[#18181B]">
                      {cl.name} {cl.isAdmin && <span className="text-[#E85D2A]">(Admin)</span>}
                    </p>
                    <p className="text-[11px] text-[#71717A]">Registrato {cl.createdAt}</p>
                  </td>
                  <td className="py-3 px-3">
                    <p>{cl.email}</p>
                    <p className="font-mono-num text-[11px] text-[#52525B]">{cl.phone || '—'}</p>
                  </td>
                  <td className="py-3 px-3">{cl.neighborhood}</td>
                  <td className="py-3 px-3 font-mono-num font-bold">{cl.tasksPosted}</td>
                  <td className="py-3 px-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        cl.accountStatus === 'suspended'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-[#ECFDF3] text-[#15803D]'
                      }`}
                    >
                      {cl.accountStatus === 'suspended' ? 'Sospeso' : 'Attivo'}
                    </span>
                  </td>
                  <td className="py-3 pl-3 text-right">
                    {!cl.isAdmin && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() =>
                          void handleToggleAccountStatus(cl.id, cl.name, cl.accountStatus)
                        }
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
                          cl.accountStatus === 'suspended'
                            ? 'border-[#BBF7D0] bg-[#ECFDF3] text-[#15803D]'
                            : 'border-red-200 bg-red-50 text-red-700'
                        }`}
                      >
                        <Ban className="h-3 w-3" />
                        {cl.accountStatus === 'suspended' ? 'Riattiva' : 'Sospendi'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* SECTION 3: TASK MODERATION */}
      {section === 'tasks' && (
        <section className="rounded-3xl border border-[#E6DFD3] bg-white p-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD3] text-[#52525B]">
                <th className="py-2.5 pr-4 font-bold">Annuncio</th>
                <th className="py-2.5 px-3 font-bold">Cliente</th>
                <th className="py-2.5 px-3 font-bold">Zona</th>
                <th className="py-2.5 px-3 font-bold">Prezzo</th>
                <th className="py-2.5 px-3 font-bold">Stato</th>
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
                  <td className="py-3 px-3">{t.neighborhood}</td>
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

      {/* SECTION 4: PRIVATE FEE CONFIG & SIMULATOR */}
      {section === 'fees' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6 lg:col-span-7 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[#18181B]">
                  Tariffa interna 50/50 (salvata su D1)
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
                {savingFee ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Salva tariffa globale
              </button>
            </div>

            <div className="lg:col-span-5">
              <SplitFeeTicket basePrice={avgTicket} feeConfig={draftConfig} />
            </div>
          </div>

          <div className="rounded-3xl border border-[#E6DFD3] bg-white p-6">
            <h3 className="font-display text-lg font-bold text-[#18181B]">
              Simulatore interno ricavi Siracusa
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

      {/* KYC ID CARD INSPECTION MODAL */}
      {inspectingBro && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#18181B]/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setInspectingBro(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#E6DFD3] bg-white shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-[#FAF8F4] px-5 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#E85D2A]">
                  Verifica Documenti Bro ({inspectingBro.broType === 'azienda' ? 'Azienda' : 'Persona'})
                </p>
                <h2 className="font-display text-lg font-bold text-[#18181B]">
                  {inspectingBro.broType === 'azienda' && inspectingBro.companyName
                    ? inspectingBro.companyName
                    : inspectingBro.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectingBro(null)}
                className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-white p-2 text-[#52525B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4 text-xs">
                <div>
                  <p className="text-[#71717A]">Referente</p>
                  <p className="font-bold text-[#18181B]">{inspectingBro.name}</p>
                </div>
                <div>
                  <p className="text-[#71717A]">WhatsApp / Email</p>
                  <p className="font-bold text-[#18181B]">{inspectingBro.phone}</p>
                  <p className="text-[#52525B]">{inspectingBro.email}</p>
                </div>
                {inspectingBro.broType === 'azienda' && (
                  <>
                    <div>
                      <p className="text-[#71717A]">Ragione Sociale</p>
                      <p className="font-bold text-[#18181B]">{inspectingBro.companyName}</p>
                    </div>
                    <div>
                      <p className="text-[#71717A]">Partita IVA</p>
                      <p className="font-mono-num font-bold text-[#18181B]">
                        {inspectingBro.vatNumber}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* ID Card Images */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#18181B]">Carta d’Identità caricata</p>
                {inspectingBro.idDocumentFront ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4]">
                      <p className="border-b border-[#E6DFD3] px-3 py-1.5 text-[11px] font-bold text-[#52525B]">
                        Fronte CI
                      </p>
                      <img
                        src={inspectingBro.idDocumentFront}
                        alt="Fronte Carta d'Identità"
                        className="max-h-60 w-full object-contain bg-black/5"
                      />
                    </div>
                    {inspectingBro.idDocumentBack && (
                      <div className="overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4]">
                        <p className="border-b border-[#E6DFD3] px-3 py-1.5 text-[11px] font-bold text-[#52525B]">
                          Retro CI
                        </p>
                        <img
                          src={inspectingBro.idDocumentBack}
                          alt="Retro Carta d'Identità"
                          className="max-h-60 w-full object-contain bg-black/5"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-[#D4C9B8] bg-[#FAF8F4] p-4 text-xs text-[#52525B]">
                    Profilo iniziale verificato direttamente dallo staff (nessun documento caricato
                    via form).
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reject-note"
                  className="block text-xs font-bold text-[#18181B] mb-1"
                >
                  Nota per il Bro (obbligatoria solo se respingi)
                </label>
                <input
                  id="reject-note"
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Es. Foto documento sfocata, carica una foto più nitida..."
                  className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2 text-sm text-[#18181B]"
                />
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleReviewBro(inspectingBro, 'approved')}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#15803D] py-3 text-sm font-bold text-white hover:bg-[#166534] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approva Bro
                </button>
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void handleReviewBro(inspectingBro, 'rejected')}
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-red-50 py-3 text-sm font-bold text-red-700 hover:bg-red-100 disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" />
                  Respingi documento
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
