import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react'
import { AuthModal } from './components/AuthModal'
import { BusinessModelView } from './components/BusinessModelView'
import { CategoryIcon } from './components/CategoryIcon'
import { MyJobsView } from './components/MyJobsView'
import { Navbar } from './components/Navbar'
import { PostTaskModal, type NewTaskPayload } from './components/PostTaskModal'
import { TaskCard } from './components/TaskCard'
import { TaskDetailModal } from './components/TaskDetailModal'
import { CATEGORIES, CITIES } from './data/catalog'
import { api } from './lib/api'
import type {
  AppTab,
  AuthUser,
  FeeConfig,
  PlatformStats,
  TaskCategory,
  TaskSummary,
  UrgencyLevel,
} from './types'
import { calculateSplitFee, DEFAULT_FEE_CONFIG, formatEur } from './utils/fees'

const EMPTY_STATS: PlatformStats = {
  totalBros: 0,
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

  const [tasks, setTasks] = useState<TaskSummary[]>([])
  const [myTasks, setMyTasks] = useState<TaskSummary[]>([])
  const [loadingTasks, setLoadingTasks] = useState(true)

  const [activeTab, setActiveTab] = useState<AppTab>('bacheca')

  // Filters (Siracusa-first, or all cities)
  const [selectedCategory, setSelectedCategory] = useState<TaskCategory | 'all'>('all')
  const [selectedCity, setSelectedCity] = useState<string>('Tutte le città')
  const [selectedUrgency, setSelectedUrgency] = useState<UrgencyLevel | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showOnlyOpen, setShowOnlyOpen] = useState(false)

  // Modals & UI feedback
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('annuncio')
  })
  const [isPostModalOpen, setIsPostModalOpen] = useState(false)
  const [authModalState, setAuthModalState] = useState<{
    open: boolean
    mode: 'login' | 'register'
    prompt?: string
    afterAuth?: 'post'
  }>({ open: false, mode: 'register' })
  const [toast, setToast] = useState<string | null>(null)

  const triggerToast = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current))
    }, 3600)
  }, [])

  const loadBootstrap = useCallback(async () => {
    try {
      const data = await api.bootstrap()
      setUser(data.user)
      setFeeConfig(data.feeConfig)
      setStats(data.stats)
    } catch {
      // Keep graceful defaults if unreachable
    }
  }, [])

  const loadTasks = useCallback(async () => {
    setLoadingTasks(true)
    try {
      const [boardRes, mineRes] = await Promise.all([
        api.listTasks({
          city: selectedCity,
          category: selectedCategory,
          urgency: selectedUrgency,
          open: showOnlyOpen,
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
  }, [selectedCity, selectedCategory, selectedUrgency, showOnlyOpen, searchQuery, triggerToast])

  useEffect(() => {
    void loadBootstrap()
  }, [loadBootstrap])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTasks()
    }, 120)
    return () => window.clearTimeout(timer)
  }, [loadTasks, user?.id])

  // Keep shareable URL query parameter in sync when opening/closing a task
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
    const split = calculateSplitFee(task.fixedPrice, feeConfig)
    const shareUrl = `${window.location.origin}/?annuncio=${encodeURIComponent(task.id)}`
    const shareText = `Cerco un Bro a ${task.city} (${task.neighborhood}): ${task.title} — Prezzo fisso € ${task.fixedPrice} (netto Bro ${formatEur(split.broNetPayout)}, pagamento protetto 50/50 su BROS). Candidati qui: ${shareUrl}`

    try {
      if (navigator.share) {
        await navigator.share({ title: `BROS · ${task.title}`, text: shareText, url: shareUrl })
        return
      }
      await navigator.clipboard.writeText(shareText)
      triggerToast('Testo + link annuncio copiati! Incollali su WhatsApp o Facebook.')
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener')
    }
  }

  const handleOpenPostModal = () => {
    if (!user) {
      setAuthModalState({
        open: true,
        mode: 'register',
        prompt: 'Crea un account gratuito (o usa l’accesso rapido Siracusa) per pubblicare il tuo annuncio.',
        afterAuth: 'post',
      })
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
    triggerToast('Annuncio pubblicato su BROS! Condividilo su WhatsApp o Facebook.')
  }

  const handleLogout = async () => {
    await api.logout()
    setUser(null)
    setMyTasks([])
    await loadTasks()
    triggerToast('Disconnessione effettuata.')
  }

  const handleSaveGlobalFeeConfig = async (nextConfig: FeeConfig) => {
    const res = await api.updateFeeConfig(nextConfig)
    setFeeConfig(res.feeConfig)
    triggerToast('Tariffa globale 50/50 salvata su Cloudflare D1!')
  }

  const heroExampleSplit = calculateSplitFee(65, feeConfig)

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#18181B]">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        user={user}
        onOpenAuth={() => setAuthModalState({ open: true, mode: 'register' })}
        onLogout={handleLogout}
        onOpenPostModal={handleOpenPostModal}
        myItemsCount={myTasks.length}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'bacheca' && (
          <div className="space-y-6">
            {/* Editorial Siracusa Hero */}
            <section className="bros-grid-bg relative overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-xs sm:p-8">
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1EB] px-3 py-1 text-xs font-bold text-[#C2410C] border border-[#FDBA74]/70">
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      Siracusa & Ortigia · Prezzo fisso zero caos
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#15803D] border border-[#BBF7D0]">
                      <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      Commissione equa 50/50
                    </span>
                  </div>

                  <h1 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-[#18181B] sm:text-5xl">
                    Ti serve una mano a Siracusa?{' '}
                    <span className="text-[#E85D2A]">Fissi il prezzo, scegli il tuo Bro.</span>
                  </h1>

                  <p className="max-w-xl text-sm leading-relaxed text-[#52525B] sm:text-base">
                    Pulizie turnover per case vacanza a Ortigia, montaggio mobili, giardini al mare,
                    piccola idraulica. Addio ai 40 commenti <em>“scrivimi in privato”</em> sui gruppi
                    Facebook: qui vedi subito prezzo, recensioni e fee divisa <strong>50/50</strong>.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleOpenPostModal}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E85D2A] px-5 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#CF4B1B]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Pubblica un lavoretto
                    </button>
                    {!user ? (
                      <button
                        type="button"
                        onClick={() => setAuthModalState({ open: true, mode: 'register' })}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4C9B8] bg-[#FAF8F4] px-4 py-3 text-sm font-bold text-[#18181B] transition-colors hover:border-[#18181B]"
                      >
                        Registrati come Bro o Cliente
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveTab('modello')}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4C9B8] bg-[#FAF8F4] px-4 py-3 text-sm font-bold text-[#18181B] transition-colors hover:border-[#18181B]"
                      >
                        <SlidersHorizontal className="h-4 w-4 text-[#E85D2A]" aria-hidden="true" />
                        Numeri live & Fee 50/50
                      </button>
                    )}
                  </div>
                </div>

                {/* Live 50/50 Example Card */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                        Esempio turnover Ortigia
                      </span>
                      <span className="font-mono-num rounded-full bg-[#18181B] px-2.5 py-0.5 text-[11px] font-bold text-[#FAF8F4]">
                        Annuncio € 65
                      </span>
                    </div>

                    <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-[#E6DFD3]">
                      <div className="w-1/2 bg-[#E85D2A]" />
                      <div className="w-0.5 bg-[#FAF8F4]" />
                      <div className="w-1/2 bg-[#15803D]" />
                    </div>

                    <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-[#E6DFD3] bg-white p-3">
                        <p className="text-[11px] font-semibold text-[#52525B]">Chi pubblica</p>
                        <p className="mt-0.5 font-mono-num text-lg font-extrabold text-[#18181B]">
                          {formatEur(heroExampleSplit.clientTotal)}
                        </p>
                        <p className="font-mono-num text-[11px] font-semibold text-[#C2410C]">
                          + {formatEur(heroExampleSplit.clientFee)} (50%)
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#E6DFD3] bg-white p-3">
                        <p className="text-[11px] font-semibold text-[#52525B]">Bro che lavora</p>
                        <p className="mt-0.5 font-mono-num text-lg font-extrabold text-[#15803D]">
                          {formatEur(heroExampleSplit.broNetPayout)}
                        </p>
                        <p className="font-mono-num text-[11px] font-semibold text-[#15803D]">
                          − {formatEur(heroExampleSplit.broFee)} (50%)
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-[#52525B]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {stats.totalBros} Bro attivi · Escrow protetto
                      </span>
                      <span className="font-mono-num font-bold text-[#18181B]">
                        BROS: {formatEur(heroExampleSplit.platformRevenue)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Category filter strip */}
            <section aria-label="Filtri categoria">
              <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                    selectedCategory === 'all'
                      ? 'border-[#18181B] bg-[#18181B] text-white'
                      : 'border-[#E6DFD3] bg-white text-[#52525B] hover:border-[#D4C9B8] hover:text-[#18181B]'
                  }`}
                >
                  Tutti
                </button>
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                        active
                          ? 'border-[#E85D2A] bg-[#FFF1EB] text-[#C2410C]'
                          : 'border-[#E6DFD3] bg-white text-[#52525B] hover:border-[#D4C9B8] hover:text-[#18181B]'
                      }`}
                    >
                      <CategoryIcon category={cat.id} className="h-3.5 w-3.5" />
                      {cat.shortLabel}
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Search + City + Urgency toolbar */}
            <section className="flex flex-col gap-3 rounded-2xl border border-[#E6DFD3] bg-white p-3.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cerca: Ortigia, IKEA, casa vacanza, Fontane Bianche, siepe..."
                  aria-label="Cerca annunci"
                  className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] py-2.5 pl-10 pr-3 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#E85D2A] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#E85D2A]"
                    aria-hidden="true"
                  />
                  <select
                    aria-label="Filtra per città"
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] py-2.5 pl-8 pr-7 text-xs font-bold text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                  >
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  aria-label="Filtra per urgenza"
                  value={selectedUrgency}
                  onChange={(e) => setSelectedUrgency(e.target.value as UrgencyLevel | 'all')}
                  className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3 py-2.5 text-xs font-bold text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                >
                  <option value="all">Qualsiasi tempistica</option>
                  <option value="oggi">Urgente oggi</option>
                  <option value="entro_48h">Entro 48 ore</option>
                  <option value="weekend">Questo weekend</option>
                  <option value="flessibile">Flessibile</option>
                </select>

                <button
                  type="button"
                  onClick={() => setShowOnlyOpen((v) => !v)}
                  className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                    showOnlyOpen
                      ? 'border-[#15803D] bg-[#ECFDF3] text-[#15803D]'
                      : 'border-[#E6DFD3] bg-[#FAF8F4] text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  Solo aperti
                </button>

                <button
                  type="button"
                  onClick={() => void loadTasks()}
                  aria-label="Aggiorna bacheca"
                  title="Aggiorna bacheca live"
                  className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-2.5 text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loadingTasks ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </section>

            {/* Live status line */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#52525B]">
              <p className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
                {user ? (
                  <span>
                    Connesso come <strong>{user.name}</strong> ({user.city}) · Dati sincronizzati
                    live su Cloudflare D1.
                  </span>
                ) : (
                  <span>
                    Bacheca live su <strong>Cloudflare D1</strong>: clicca un annuncio o accedi per
                    pubblicare e candidarti.
                  </span>
                )}
              </p>
              <span className="font-mono-num font-semibold text-[#18181B]">
                {tasks.length} {tasks.length === 1 ? 'annuncio' : 'annunci'}
              </span>
            </div>

            {/* Tasks Grid */}
            {loadingTasks && tasks.length === 0 ? (
              <div className="flex items-center justify-center gap-2 rounded-3xl border border-[#E6DFD3] bg-white p-14 text-sm text-[#52525B]">
                <Loader2 className="h-5 w-5 animate-spin text-[#E85D2A]" />
                Caricamento bacheca live...
              </div>
            ) : tasks.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D4C9B8] bg-white p-12 text-center">
                <p className="font-display text-lg font-bold text-[#18181B]">
                  Nessun annuncio trovato con questi filtri
                </p>
                <p className="mt-1 text-sm text-[#52525B]">
                  Rimuovi un filtro o pubblica tu il prossimo lavoro su Siracusa.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all')
                    setSelectedCity('Tutte le città')
                    setSelectedUrgency('all')
                    setSearchQuery('')
                    setShowOnlyOpen(false)
                  }}
                  className="mt-4 cursor-pointer rounded-xl bg-[#18181B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#27272A]"
                >
                  Mostra tutti gli annunci
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
            onOpenAuth={() => setAuthModalState({ open: true, mode: 'register' })}
            onGoToBoard={() => setActiveTab('bacheca')}
          />
        )}

        {activeTab === 'modello' && (
          <BusinessModelView
            feeConfig={feeConfig}
            stats={stats}
            user={user}
            onSaveGlobalFeeConfig={handleSaveGlobalFeeConfig}
            onGoToBoard={() => setActiveTab('bacheca')}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-[#E6DFD3] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-[#52525B] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-extrabold text-[#18181B]">BROS</span>
            <span>·</span>
            <span>Siracusa Pilot · Cloudflare Workers + D1 · Mediazione 50/50</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('modello')}
              className="cursor-pointer font-semibold text-[#18181B] hover:text-[#E85D2A]"
            >
              Cruscotto & Fee 50/50
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => setAuthModalState({ open: true, mode: 'login' })}
                className="cursor-pointer font-semibold text-[#52525B] hover:text-[#18181B]"
              >
                Accedi
              </button>
            )}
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
            setAuthModalState({ open: true, mode: 'register', prompt: msg })
          }
          onTaskMutated={(msg) => {
            triggerToast(msg)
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
          defaultCity={user?.city ?? 'Siracusa'}
          defaultZone={user?.neighborhood ?? 'Ortigia'}
          onClose={() => setIsPostModalOpen(false)}
          onCreateTask={handleCreateTask}
        />
      )}

      {/* Auth Modal */}
      {authModalState.open && (
        <AuthModal
          initialMode={authModalState.mode}
          promptMessage={authModalState.prompt}
          onClose={() => setAuthModalState({ open: false, mode: 'register' })}
          onAuthenticated={(authedUser, msg) => {
            setUser(authedUser)
            const shouldOpenPost = authModalState.afterAuth === 'post'
            setAuthModalState({ open: false, mode: 'register' })
            triggerToast(msg)
            void loadBootstrap()
            void loadTasks()
            if (shouldOpenPost) {
              setIsPostModalOpen(true)
            }
          }}
        />
      )}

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
