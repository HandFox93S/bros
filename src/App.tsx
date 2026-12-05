import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUpDown,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  User,
  UserCheck,
  Wrench,
} from 'lucide-react'
import { AdminDashboardView } from './components/AdminDashboardView'
import { AuthModal, type AuthModalInitialView } from './components/AuthModal'
import { CategoryIcon } from './components/CategoryIcon'
import { LegalModal, type LegalDocType } from './components/LegalModal'
import { MyJobsView } from './components/MyJobsView'
import { Navbar } from './components/Navbar'
import { PostTaskModal, type NewTaskPayload } from './components/PostTaskModal'
import { ProfileView } from './components/ProfileView'
import { TaskCard } from './components/TaskCard'
import { TaskDetailModal } from './components/TaskDetailModal'
import { CATEGORIES } from './data/catalog'
import { api } from './lib/api'
import type {
  AppTab,
  AuthUser,
  BroDirectoryItem,
  FeeConfig,
  PlatformStats,
  TaskCategory,
  TaskSummary,
  UrgencyLevel,
} from './types'
import { DEFAULT_FEE_CONFIG } from './utils/fees'

const EMPTY_STATS: PlatformStats = {
  totalBros: 0,
  pendingBros: 0,
  totalClients: 0,
  totalUsers: 0,
  totalTasks: 0,
  openTasks: 0,
  matchedTasks: 0,
  gmvEur: 0,
  revenueEur: 0,
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [feeConfig, setFeeConfig] = useState<FeeConfig>(DEFAULT_FEE_CONFIG)
  const [stats, setStats] = useState<PlatformStats>(EMPTY_STATS)
  const [unreadCount, setUnreadCount] = useState(0)

  const [tasks, setTasks] = useState<TaskSummary[]>([])
  const [myTasks, setMyTasks] = useState<TaskSummary[]>([])
  const [featuredBros, setFeaturedBros] = useState<BroDirectoryItem[]>([])
  const [loadingTasks, setLoadingTasks] = useState(true)

  const [activeTab, setActiveTab] = useState<AppTab>('bacheca')

  // Siracusa-only filters
  const [selectedCategory, setSelectedCategory] = useState<TaskCategory | 'all'>('all')
  const [selectedUrgency, setSelectedUrgency] = useState<UrgencyLevel | 'all'>('all')
  const [sortBy, setSortBy] = useState<string>('newest')
  const [searchQuery, setSearchQuery] = useState('')

  // Modals & UI feedback
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('annuncio')
  })
  const [isPostModalOpen, setIsPostModalOpen] = useState(false)
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null)
  const [authModalState, setAuthModalState] = useState<{
    open: boolean
    view: AuthModalInitialView
    prompt?: string
    afterAuth?: 'post'
  }>({ open: false, view: 'choose' })
  const [toast, setToast] = useState<string | null>(null)

  const triggerToast = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current))
    }, 3600)
  }, [])

  const loadBootstrap = useCallback(async () => {
    try {
      const [data, brosRes] = await Promise.all([api.bootstrap(), api.listBros()])
      setUser(data.user)
      setFeeConfig(data.feeConfig)
      setStats(data.stats)
      setUnreadCount(data.unreadNotifications ?? 0)
      setFeaturedBros(brosRes.bros)
    } catch {
      // Keep graceful defaults if unreachable
    }
  }, [])

  const loadTasks = useCallback(async () => {
    setLoadingTasks(true)
    try {
      const [boardRes, mineRes] = await Promise.all([
        api.listTasks({
          category: selectedCategory,
          urgency: selectedUrgency,
          sort: sortBy,
          q: searchQuery,
        }),
        api.listTasks({ mine: true }),
      ])
      setTasks(boardRes.tasks)
      setMyTasks(mineRes.tasks)
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : 'Errore nel caricamento annunci.')
    } finally {
      setLoadingTasks(false)
    }
  }, [selectedCategory, selectedUrgency, sortBy, searchQuery, triggerToast])

  useEffect(() => {
    void loadBootstrap()
  }, [loadBootstrap])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTasks()
    }, 120)
    return () => window.clearTimeout(timer)
  }, [loadTasks, user?.id])

  const handleSelectTask = (taskId: string | null) => {
    setSelectedTaskId(taskId)
    const url = new URL(window.location.href)
    if (taskId) {
      url.searchParams.set('annuncio', taskId)
    } else {
      url.searchParams.delete('annuncio')
    }
    window.history.replaceState({}, '', url.toString())
  }

  const handleShareTask = async (task: TaskSummary) => {
    const shareUrl = `${window.location.origin}/?annuncio=${encodeURIComponent(task.id)}`
    const shareText = `Cerco un Bro a Siracusa (${task.neighborhood}): ${task.title} — Compenso fisso € ${task.fixedPrice}. Candidati su BROS: ${shareUrl}`

    try {
      if (navigator.share) {
        await navigator.share({ title: `BROS · ${task.title}`, text: shareText, url: shareUrl })
        return
      }
      await navigator.clipboard.writeText(shareText)
      triggerToast('Link + messaggio copiati! Ora puoi incollarli su WhatsApp o Facebook.')
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener')
    }
  }

  const handleOpenPostModal = () => {
    if (!user) {
      setAuthModalState({
        open: true,
        view: 'register_client',
        prompt: 'Crea il tuo account Cliente in 20 secondi per pubblicare il tuo annuncio.',
        afterAuth: 'post',
      })
      return
    }
    if (user.role === 'bro' && !user.isAdmin) {
      triggerToast('Sei connesso come Bro: per pubblicare lavori usa un account Cliente.')
      return
    }
    setIsPostModalOpen(true)
  }

  const handleCreateTask = async (payload: NewTaskPayload) => {
    const res = await api.createTask(payload)
    setIsPostModalOpen(false)
    setActiveTab('bacheca')
    await Promise.all([loadTasks(), loadBootstrap()])
    handleSelectTask(res.taskId)
    triggerToast('Annuncio pubblicato! Condividilo su WhatsApp o Facebook per ricevere candidature.')
  }

  const handleLogout = async () => {
    await api.logout()
    setUser(null)
    setMyTasks([])
    setUnreadCount(0)
    if (activeTab === 'profilo' || activeTab === 'admin' || activeTab === 'miei_lavori') {
      setActiveTab('bacheca')
    }
    await loadTasks()
    triggerToast('Disconnessione effettuata.')
  }

  const handleSaveGlobalFeeConfig = async (nextConfig: FeeConfig) => {
    const res = await api.updateFeeConfig(nextConfig)
    setFeeConfig(res.feeConfig)
    triggerToast('Tariffa globale salvata!')
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#18181B]">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        user={user}
        unreadCount={unreadCount}
        pendingBrosCount={stats.pendingBros}
        onUnreadChange={setUnreadCount}
        onOpenPostModal={handleOpenPostModal}
        onOpenTaskFromNotification={(taskId) => handleSelectTask(taskId)}
        myItemsCount={myTasks.length}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {activeTab === 'bacheca' && (
          <div className="space-y-6">
            {/* Compact Hero with Primary "Pubblica" CTA */}
            {(!user || user.role !== 'bro' || user.isAdmin) && (
              <section className="bros-grid-bg flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#E6DFD3] bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
                <div className="max-w-xl">
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-3xl">
                    Ti serve una mano a <span className="text-[#E85D2A]">Siracusa</span>?
                  </h1>
                  <p className="mt-1 text-sm text-[#52525B]">
                    Montaggio mobili, pulizie casa vacanza, giardinaggio e riparazioni: pubblica la
                    tua richiesta e scegli un Bro verificato.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOpenPostModal}
                  className="inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E85D2A] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#CF4B1B] sm:w-auto"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Pubblica un annuncio
                </button>
              </section>
            )}

            {/* Bacheca Search & Filters */}
            <section className="rounded-2xl border border-[#E6DFD3] bg-white p-4 shadow-xs sm:p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <h2 className="font-display text-xl font-extrabold tracking-tight text-[#18181B]">
                  Annunci a Siracusa
                </h2>

                <div className="relative flex-1 lg:max-w-xl">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cosa cerchi? Es. Ortigia, pulizie, IKEA, giardino..."
                    aria-label="Cerca annunci"
                    className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] py-2.5 pl-10 pr-3 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#E85D2A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Symmetrical Category Grid (3x3 on mobile/tablet, single 9-col row on desktop) */}
              <div className="mt-4 space-y-3 border-t border-[#F0EAE0] pt-4">
                <div className="grid grid-cols-3 gap-2 lg:grid-cols-9">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-all ${
                      selectedCategory === 'all'
                        ? 'border-[#18181B] bg-[#18181B] text-white shadow-xs'
                        : 'border-[#E6DFD3] bg-[#FAF8F4] text-[#52525B] hover:border-[#D4C9B8] hover:text-[#18181B]'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="text-[11px] font-bold leading-tight">Tutti</span>
                  </button>
                  {CATEGORIES.map((cat) => {
                    const active = selectedCategory === cat.id
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-all ${
                          active
                            ? 'border-[#E85D2A] bg-[#FFF1EB] text-[#C2410C] shadow-xs'
                            : 'border-[#E6DFD3] bg-[#FAF8F4] text-[#52525B] hover:border-[#D4C9B8] hover:text-[#18181B]'
                        }`}
                      >
                        <CategoryIcon category={cat.id} className="h-4 w-4 shrink-0" />
                        <span className="truncate max-w-full text-[11px] font-bold leading-tight">
                          {cat.shortLabel}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#F0EAE0] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Clock
                        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]"
                        aria-hidden="true"
                      />
                      <select
                        aria-label="Filtra per tempistica"
                        value={selectedUrgency}
                        onChange={(e) => setSelectedUrgency(e.target.value as UrgencyLevel | 'all')}
                        className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] py-1.5 pl-8 pr-3 text-xs font-semibold text-[#18181B] transition-colors hover:border-[#D4C9B8]"
                      >
                        <option value="all">Quando: tutti</option>
                        <option value="oggi">Oggi</option>
                        <option value="entro_48h">Entro 48 ore</option>
                        <option value="weekend">Weekend</option>
                        <option value="flessibile">Flessibile</option>
                      </select>
                    </div>

                    <div className="relative">
                      <ArrowUpDown
                        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]"
                        aria-hidden="true"
                      />
                      <select
                        aria-label="Ordina annunci"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] py-1.5 pl-8 pr-3 text-xs font-semibold text-[#18181B] transition-colors hover:border-[#D4C9B8]"
                      >
                        <option value="newest">Più recenti</option>
                        <option value="urgent">Più urgenti</option>
                        <option value="price_desc">Prezzo decrescente</option>
                        <option value="price_asc">Prezzo crescente</option>
                      </select>
                    </div>

                    {(selectedCategory !== 'all' ||
                      selectedUrgency !== 'all' ||
                      searchQuery.trim() !== '') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('all')
                          setSelectedUrgency('all')
                          setSearchQuery('')
                        }}
                        className="cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#E85D2A] transition-colors hover:bg-[#FFF1EB]"
                      >
                        Azzera filtri
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#52525B]">
                    <span className="font-mono-num font-semibold text-[#18181B]">
                      {tasks.length} {tasks.length === 1 ? 'annuncio aperto' : 'annunci aperti'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void loadTasks()}
                      aria-label="Aggiorna bacheca"
                      className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-1.5 text-[#52525B] transition-colors hover:border-[#D4C9B8] hover:text-[#18181B]"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${loadingTasks ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Open Tasks Grid */}
            {loadingTasks && tasks.length === 0 ? (
              <div className="flex items-center justify-center gap-2 rounded-3xl border border-[#E6DFD3] bg-white p-14 text-sm text-[#52525B]">
                <Loader2 className="h-5 w-5 animate-spin text-[#E85D2A]" />
                Caricamento bacheca...
              </div>
            ) : tasks.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D4C9B8] bg-white p-12 text-center">
                <p className="font-display text-lg font-bold text-[#18181B]">
                  Nessun annuncio aperto trovato
                </p>
                <p className="mt-1 text-sm text-[#52525B]">
                  Prova a rimuovere un filtro o pubblica tu il prossimo lavoro su Siracusa.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all')
                    setSelectedUrgency('all')
                    setSearchQuery('')
                  }}
                  className="mt-4 cursor-pointer rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#27272A]"
                >
                  Mostra tutti gli annunci
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    user={user}
                    feeConfig={feeConfig}
                    onSelect={(id) => handleSelectTask(id)}
                    onShare={handleShareTask}
                  />
                ))}
              </div>
            )}

            {/* Home Section 2: Come funziona (inline in bacheca!) */}
            <section className="pt-2 space-y-3.5">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#18181B]">
                  Come funziona BROS
                </h2>
                <p className="text-xs text-[#52525B]">
                  Tre passaggi chiari, senza perdere tempo tra commenti e telefonate a vuoto.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {[
                  {
                    step: '01',
                    icon: Plus,
                    title: 'Pubblica a prezzo fisso',
                    desc: 'Descrivi il lavoro, carica fino a 3 foto e scegli il compenso. Solo annunci reali e chiari su Siracusa.',
                  },
                  {
                    step: '02',
                    icon: UserCheck,
                    title: 'Scegli un Bro verificato',
                    desc: 'Bro e aziende/installatori verificati con Carta d’Identità si candidano con orario confermato.',
                  },
                  {
                    step: '03',
                    icon: Lock,
                    title: 'Conferma e coordina in chat',
                    desc: 'Alla conferma inviamo notifica via email e si sblocca la chat diretta. A lavoro finito lasci la tua recensione.',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-[#E6DFD3] bg-white p-4 sm:p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1EB] text-[#E85D2A]">
                        <item.icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-mono-num text-lg font-extrabold text-[#E6DFD3]">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-[#18181B]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#52525B]">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Home Section 3: I nostri Bro verificati (Persona & Azienda) */}
            {featuredBros.length > 0 && (
              <section className="pt-2 space-y-3.5">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-[#18181B]">
                    I nostri Bro
                  </h2>
                  <p className="text-xs text-[#52525B]">
                    Bro e aziende locali verificate con Carta d’Identità.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {featuredBros.map((bro) => (
                    <article
                      key={bro.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E6DFD3] bg-white p-4"
                    >
                      <div>
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white"
                            style={{ backgroundColor: bro.avatarBg }}
                          >
                            {bro.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="flex items-center gap-1 truncate font-display text-sm font-bold text-[#18181B]">
                              {bro.name}
                              {bro.verified && (
                                <BadgeCheck
                                  className="h-3.5 w-3.5 shrink-0 text-[#15803D]"
                                  aria-hidden="true"
                                />
                              )}
                            </p>
                            <p className="truncate text-[11px] font-semibold text-[#E85D2A]">
                              {bro.specialty}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              bro.broType === 'azienda'
                                ? 'bg-[#FFF1EB] text-[#C2410C]'
                                : 'bg-[#F3EFE7] text-[#3F3F46]'
                            }`}
                          >
                            {bro.broType === 'azienda' ? (
                              <>
                                <Building2 className="h-3 w-3" aria-hidden="true" />
                                Azienda / Installatore
                              </>
                            ) : (
                              <>
                                <User className="h-3 w-3" aria-hidden="true" />
                                Bro
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-[#F0EAE0] pt-2.5 text-[11px] text-[#52525B]">
                        <span className="font-medium">
                          {bro.completedJobs}{' '}
                          {bro.completedJobs === 1 ? 'lavoro svolto' : 'lavori svolti'}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-bold text-[#18181B]">
                          <Star
                            className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]"
                            aria-hidden="true"
                          />
                          {bro.rating.toFixed(1)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === 'miei_lavori' && (
          <MyJobsView
            tasks={myTasks}
            user={user}
            feeConfig={feeConfig}
            onSelectTask={(id) => handleSelectTask(id)}
            onShareTask={handleShareTask}
            onOpenPostModal={handleOpenPostModal}
            onOpenAuth={() => setAuthModalState({ open: true, view: 'login' })}
            onGoToBoard={() => setActiveTab('bacheca')}
          />
        )}

        {activeTab === 'profilo' && user && (
          <ProfileView
            user={user}
            onUpdated={(updated, msg) => {
              setUser(updated)
              triggerToast(msg)
              void loadBootstrap()
            }}
            onLogout={handleLogout}
          />
        )}

        {activeTab === 'admin' && user?.isAdmin && (
          <AdminDashboardView
            feeConfig={feeConfig}
            stats={stats}
            onSaveGlobalFeeConfig={handleSaveGlobalFeeConfig}
            onDataChanged={(msg) => {
              triggerToast(msg)
              void loadBootstrap()
              void loadTasks()
            }}
          />
        )}
      </main>

      {/* Rich Multi-Column Footer with Diventa un Bro Banner */}
      <footer className="mt-16 border-t border-[#27272A] bg-[#18181B] text-[#FAF8F4]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* Top Banner: Diventa un Bro */}
          <div className="flex flex-col items-start justify-between gap-5 border-b border-white/10 py-8 sm:flex-row sm:items-center sm:py-10">
            <div className="max-w-xl space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D2A]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FDBA74]">
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                Bro & Aziende installatrici
              </span>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Vuoi lavorare su Siracusa? Diventa un Bro.
              </h2>
              <p className="text-xs leading-relaxed text-[#A1A1AA] sm:text-sm">
                Verifica il tuo profilo con Carta d’Identità, ricevi i nuovi annunci direttamente
                via email e scegli solo i lavori che preferisci.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                user && user.role === 'bro'
                  ? setActiveTab('profilo')
                  : setAuthModalState({
                      open: true,
                      view: 'register_bro',
                      prompt:
                        'Scegli se registrarti come Bro o Azienda / Installatore e carica la tua Carta d’Identità.',
                    })
              }
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-[#E85D2A] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#CF4B1B]"
            >
              {user && user.role === 'bro' ? 'Vai al tuo profilo Bro' : 'Diventa un Bro'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* 4-Column Main Footer Grid */}
          <div className="grid grid-cols-1 gap-8 py-10 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand column */}
            <div className="space-y-3.5 lg:col-span-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E85D2A]">
                  <svg viewBox="0 0 64 64" className="h-6 w-6" fill="none" aria-hidden="true">
                    <path
                      d="M18 19h15.5c5.8 0 9.5 3 9.5 7.4 0 3.1-1.9 5.3-4.8 6.2 3.8.9 6.3 3.6 6.3 7.5 0 5.3-4.3 8.9-10.8 8.9H18V19zm9 11.4h5.6c2.2 0 3.5-1.1 3.5-2.8 0-1.8-1.3-2.8-3.5-2.8H27v5.6zm0 12.8h6.4c2.6 0 4.1-1.2 4.1-3.2 0-2-1.5-3.2-4.1-3.2H27v6.4z"
                      fill="#FAF8F4"
                    />
                    <circle cx="48" cy="18" r="5" fill="#FDE68A" />
                  </svg>
                </span>
                <span className="font-display text-xl font-extrabold tracking-tight text-white">
                  BROS
                </span>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-[#A1A1AA]">
                La bacheca locale di Siracusa per trovare una mano affidabile in casa, in giardino
                o nella tua casa vacanza con persone e aziende verificate.
              </p>
              <div className="space-y-1.5 pt-1 text-xs text-[#D4D4D8]">
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
                  Siracusa, Sicilia
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
                  supporto@brossiracusa.it
                </p>
              </div>
            </div>

            {/* Services column */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Servizi a Siracusa
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-[#A1A1AA]">
                {CATEGORIES.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('bacheca')
                        setSelectedCategory(cat.id)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      className="cursor-pointer transition-colors hover:text-white"
                    >
                      {cat.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Zones column */}
            <div className="lg:col-span-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Zone coperte
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-[#A1A1AA]">
                {['Ortigia', 'Borgata', 'Neapolis', 'Fontane Bianche', 'Arenella', 'Tiche'].map(
                  (zone) => (
                    <li key={zone}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('bacheca')
                          setSearchQuery(zone)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        className="cursor-pointer transition-colors hover:text-white"
                      >
                        {zone}
                      </button>
                    </li>
                  ),
                )}
              </ul>
            </div>

            {/* Platform & Legal column */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Piattaforma & Tutela
              </h3>
              <ul className="mt-3 space-y-2 text-xs text-[#A1A1AA]">
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      user
                        ? setActiveTab('profilo')
                        : setAuthModalState({ open: true, view: 'login' })
                    }
                    className="cursor-pointer font-semibold text-white hover:text-[#FDBA74]"
                  >
                    {user ? 'Il mio profilo' : 'Accedi al tuo account'}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={handleOpenPostModal}
                    className="cursor-pointer transition-colors hover:text-white"
                  >
                    Pubblica un annuncio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      user && user.role === 'bro'
                        ? setActiveTab('profilo')
                        : setAuthModalState({ open: true, view: 'register_bro' })
                    }
                    className="cursor-pointer font-semibold text-[#FDBA74] hover:underline"
                  >
                    Diventa un Bro o Azienda
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalDoc('terms')}
                    className="cursor-pointer transition-colors hover:text-white"
                  >
                    Termini di Servizio
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalDoc('privacy')}
                    className="cursor-pointer transition-colors hover:text-white"
                  >
                    Privacy Policy (GDPR)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalDoc('safety')}
                    className="cursor-pointer transition-colors hover:text-white"
                  >
                    Sicurezza & Lavori Abilitati (DM 37/08)
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 py-5 text-[11px] text-[#A1A1AA] sm:flex-row">
            <p>© {new Date().getFullYear()} BROS · Siracusa. Tutti i diritti riservati.</p>
            <p className="inline-flex items-center gap-1.5 text-[#D4D4D8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
              Bro verificati con Carta d’Identità · Notifiche via Email
            </p>
          </div>
        </div>
      </footer>

      {/* Task Detail Modal */}
      {selectedTaskId && (
        <TaskDetailModal
          taskId={selectedTaskId}
          user={user}
          feeConfig={feeConfig}
          onClose={() => handleSelectTask(null)}
          onRequireAuth={(msg) =>
            setAuthModalState({ open: true, view: 'register_bro', prompt: msg })
          }
          onTaskMutated={(msg) => {
            triggerToast(msg)
            void loadTasks()
            void loadBootstrap()
          }}
          onTaskDeleted={() => {
            handleSelectTask(null)
            triggerToast('Annuncio chiuso e rimosso dalla bacheca.')
            void loadTasks()
            void loadBootstrap()
          }}
          onShareTask={handleShareTask}
        />
      )}

      {/* Post Task Modal */}
      {isPostModalOpen && (
        <PostTaskModal
          feeConfig={feeConfig}
          defaultZone={user?.neighborhood ?? 'Ortigia'}
          onClose={() => setIsPostModalOpen(false)}
          onCreateTask={handleCreateTask}
        />
      )}

      {/* Auth Modal (Distinct Client & Bro journeys) */}
      {authModalState.open && (
        <AuthModal
          initialView={authModalState.view}
          promptMessage={authModalState.prompt}
          onClose={() => setAuthModalState({ open: false, view: 'choose' })}
          onAuthenticated={(authedUser, msg) => {
            setUser(authedUser)
            const shouldOpenPost = authModalState.afterAuth === 'post' && authedUser.role !== 'bro'
            setAuthModalState({ open: false, view: 'choose' })
            triggerToast(msg)
            void loadBootstrap()
            void loadTasks()
            if (shouldOpenPost) {
              setIsPostModalOpen(true)
            } else if (authedUser.role === 'bro' && authedUser.verificationStatus === 'pending') {
              setActiveTab('profilo')
            }
          }}
        />
      )}

      {/* Legal Modal */}
      {legalDoc && <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border border-[#27272A] bg-[#18181B] px-4 py-3 text-xs font-semibold text-[#FAF8F4] shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
