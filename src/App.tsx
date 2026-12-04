import { useCallback, useEffect, useState } from 'react'
import {
  ArrowUpDown,
  CheckCircle2,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Scale,
  Search,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react'
import { AdminDashboardView } from './components/AdminDashboardView'
import { AuthModal } from './components/AuthModal'
import { BrosDirectoryView } from './components/BrosDirectoryView'
import { CategoryIcon } from './components/CategoryIcon'
import { HowItWorksView } from './components/HowItWorksView'
import { LegalModal, type LegalDocType } from './components/LegalModal'
import { MyJobsView } from './components/MyJobsView'
import { Navbar } from './components/Navbar'
import { PostTaskModal, type NewTaskPayload } from './components/PostTaskModal'
import { ProfileView } from './components/ProfileView'
import { TaskCard } from './components/TaskCard'
import { TaskDetailModal } from './components/TaskDetailModal'
import { CATEGORIES, CITIES, SIRACUSA_ZONES } from './data/catalog'
import { api } from './lib/api'
import type {
  AppTab,
  AuthUser,
  FeeConfig,
  PlatformStats,
  TaskCategory,
  TaskSummary,
  UrgencyLevel,
  UserRole,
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
  const [unreadCount, setUnreadCount] = useState(0)

  const [tasks, setTasks] = useState<TaskSummary[]>([])
  const [myTasks, setMyTasks] = useState<TaskSummary[]>([])
  const [loadingTasks, setLoadingTasks] = useState(true)

  const [activeTab, setActiveTab] = useState<AppTab>('bacheca')

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<TaskCategory | 'all'>('all')
  const [selectedCity, setSelectedCity] = useState<string>('Tutte le città')
  const [selectedZone, setSelectedZone] = useState<string>('Tutte le zone')
  const [selectedUrgency, setSelectedUrgency] = useState<UrgencyLevel | 'all'>('all')
  const [sortBy, setSortBy] = useState<string>('newest')
  const [searchQuery, setSearchQuery] = useState('')
  const [showOnlyOpen, setShowOnlyOpen] = useState(false)

  // Modals & UI feedback
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('annuncio')
  })
  const [isPostModalOpen, setIsPostModalOpen] = useState(false)
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null)
  const [authModalState, setAuthModalState] = useState<{
    open: boolean
    mode: 'login' | 'register'
    initialRole?: UserRole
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
      setUnreadCount(data.unreadNotifications ?? 0)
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
          zone: selectedZone,
          category: selectedCategory,
          urgency: selectedUrgency,
          open: showOnlyOpen,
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
  }, [
    selectedCity,
    selectedZone,
    selectedCategory,
    selectedUrgency,
    showOnlyOpen,
    sortBy,
    searchQuery,
    triggerToast,
  ])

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
    const split = calculateSplitFee(task.fixedPrice, feeConfig)
    const shareUrl = `${window.location.origin}/?annuncio=${encodeURIComponent(task.id)}`
    const shareText = `Cerco un Bro a ${task.city} (${task.neighborhood}): ${task.title} — Prezzo fisso € ${task.fixedPrice} (netto Bro ${formatEur(split.broNetPayout)}, pagamento protetto 50/50 su BROS). Candidati qui: ${shareUrl}`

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
        mode: 'register',
        initialRole: 'client',
        prompt: 'Crea un profilo gratuito in 20 secondi per pubblicare il tuo lavoro.',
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
    triggerToast('Tariffa globale 50/50 salvata!')
  }

  const heroExampleSplit = calculateSplitFee(65, feeConfig)

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#18181B]">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        user={user}
        unreadCount={unreadCount}
        onUnreadChange={setUnreadCount}
        onOpenAuth={() => setAuthModalState({ open: true, mode: 'login' })}
        onOpenPostModal={handleOpenPostModal}
        onOpenTaskFromNotification={(taskId) => handleSelectTask(taskId)}
        myItemsCount={myTasks.length}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'bacheca' && (
          <div className="space-y-6">
            {/* Consumer Hero */}
            <section className="bros-grid-bg relative overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-xs sm:p-8">
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1EB] px-3 py-1 text-xs font-bold text-[#C2410C] border border-[#FDBA74]/70">
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      Siracusa, Ortigia & Provincia
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#15803D] border border-[#BBF7D0]">
                      <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                      Commissione equa 50/50
                    </span>
                  </div>

                  <h1 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-[#18181B] sm:text-5xl">
                    Ti serve una mano oggi?{' '}
                    <span className="text-[#E85D2A]">Fissi il prezzo, scegli il tuo Bro.</span>
                  </h1>

                  <p className="max-w-xl text-sm leading-relaxed text-[#52525B] sm:text-base">
                    Pulizie turnover per case vacanza a Ortigia, montaggio mobili, giardinaggio,
                    piccola idraulica e riparazioni. Pubblica con foto e prezzo fisso: zero caos,
                    profili con recensioni e fee divisa <strong>50/50</strong>.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleOpenPostModal}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E85D2A] px-5 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#CF4B1B]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Pubblica un lavoro
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('bros')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4C9B8] bg-[#FAF8F4] px-4 py-3 text-sm font-bold text-[#18181B] transition-colors hover:border-[#18181B]"
                    >
                      <Users className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                      Scopri i Bro ({stats.totalBros})
                    </button>
                  </div>
                </div>

                {/* Consumer 50/50 Transparency Card */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                        Chiarezza 50/50 su ogni lavoro
                      </span>
                      <span className="font-mono-num rounded-full bg-[#18181B] px-2.5 py-0.5 text-[11px] font-bold text-[#FAF8F4]">
                        Es. € 65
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
                          + {formatEur(heroExampleSplit.clientFee)} protezione
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#E6DFD3] bg-white p-3">
                        <p className="text-[11px] font-semibold text-[#52525B]">Bro che lavora</p>
                        <p className="mt-0.5 font-mono-num text-lg font-extrabold text-[#15803D]">
                          {formatEur(heroExampleSplit.broNetPayout)}
                        </p>
                        <p className="font-mono-num text-[11px] font-semibold text-[#15803D]">
                          − {formatEur(heroExampleSplit.broFee)} servizio
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-[#52525B]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        WhatsApp sbloccato solo a conferma
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('come_funziona')}
                        className="cursor-pointer font-bold text-[#E85D2A] hover:underline"
                      >
                        Come funziona →
                      </button>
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
                  Tutte le categorie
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

            {/* Search + City + Siracusa Zone + Urgency + Sort */}
            <section className="flex flex-col gap-3 rounded-2xl border border-[#E6DFD3] bg-white p-3.5">
              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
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
                      onChange={(e) => {
                        setSelectedCity(e.target.value)
                        setSelectedZone('Tutte le zone')
                      }}
                      className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] py-2.5 pl-8 pr-6 text-xs font-bold text-[#18181B]"
                    >
                      {CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  {(selectedCity === 'Siracusa' || selectedCity === 'Tutte le città') && (
                    <select
                      aria-label="Filtra per zona di Siracusa"
                      value={selectedZone}
                      onChange={(e) => setSelectedZone(e.target.value)}
                      className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3 py-2.5 text-xs font-bold text-[#18181B]"
                    >
                      <option value="Tutte le zone">Tutte le zone</option>
                      {SIRACUSA_ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    aria-label="Filtra per urgenza"
                    value={selectedUrgency}
                    onChange={(e) => setSelectedUrgency(e.target.value as UrgencyLevel | 'all')}
                    className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3 py-2.5 text-xs font-bold text-[#18181B]"
                  >
                    <option value="all">Qualsiasi tempistica</option>
                    <option value="oggi">Urgente oggi</option>
                    <option value="entro_48h">Entro 48 ore</option>
                    <option value="weekend">Questo weekend</option>
                    <option value="flessibile">Flessibile</option>
                  </select>

                  <div className="relative">
                    <ArrowUpDown
                      className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#52525B]"
                      aria-hidden="true"
                    />
                    <select
                      aria-label="Ordina annunci"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] py-2.5 pl-8 pr-6 text-xs font-bold text-[#18181B]"
                    >
                      <option value="newest">Più recenti</option>
                      <option value="urgent">Più urgenti</option>
                      <option value="price_desc">Prezzo più alto</option>
                      <option value="price_asc">Prezzo più basso</option>
                    </select>
                  </div>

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
                    title="Aggiorna bacheca"
                    className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-2.5 text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${loadingTasks ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            </section>

            {/* Count line */}
            <div className="flex items-center justify-between px-1 text-xs text-[#52525B]">
              <span>
                {selectedZone !== 'Tutte le zone'
                  ? `Zona selezionata: ${selectedZone}`
                  : selectedCity !== 'Tutte le città'
                    ? `Città: ${selectedCity}`
                    : 'Annunci attivi a Siracusa e provincia'}
              </span>
              <span className="font-mono-num font-semibold text-[#18181B]">
                {tasks.length} {tasks.length === 1 ? 'annuncio' : 'annunci'}
              </span>
            </div>

            {/* Tasks Grid */}
            {loadingTasks && tasks.length === 0 ? (
              <div className="flex items-center justify-center gap-2 rounded-3xl border border-[#E6DFD3] bg-white p-14 text-sm text-[#52525B]">
                <Loader2 className="h-5 w-5 animate-spin text-[#E85D2A]" />
                Caricamento bacheca...
              </div>
            ) : tasks.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D4C9B8] bg-white p-12 text-center">
                <p className="font-display text-lg font-bold text-[#18181B]">
                  Nessun annuncio trovato con questi filtri
                </p>
                <p className="mt-1 text-sm text-[#52525B]">
                  Prova a rimuovere un filtro o pubblica tu il prossimo lavoro nella tua zona.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all')
                    setSelectedCity('Tutte le città')
                    setSelectedZone('Tutte le zone')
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

        {activeTab === 'bros' && (
          <BrosDirectoryView
            user={user}
            onOpenPostModal={handleOpenPostModal}
            onOpenRegisterBro={() =>
              setAuthModalState({
                open: true,
                mode: 'register',
                initialRole: 'bro',
                prompt: 'Crea il tuo profilo Bro gratuito per comparire nella directory di Siracusa.',
              })
            }
          />
        )}

        {activeTab === 'come_funziona' && (
          <HowItWorksView
            feeConfig={feeConfig}
            onOpenPostModal={handleOpenPostModal}
            onOpenRegister={() =>
              setAuthModalState({ open: true, mode: 'register', initialRole: 'bro' })
            }
          />
        )}

        {activeTab === 'miei_lavori' && (
          <MyJobsView
            tasks={myTasks}
            user={user}
            feeConfig={feeConfig}
            onSelectTask={(id) => handleSelectTask(id)}
            onShareTask={handleShareTask}
            onOpenPostModal={handleOpenPostModal}
            onOpenAuth={() => setAuthModalState({ open: true, mode: 'login' })}
            onGoToBoard={() => setActiveTab('bacheca')}
          />
        )}

        {activeTab === 'profilo' && user && (
          <ProfileView
            user={user}
            onUpdated={(updated) => {
              setUser(updated)
              triggerToast('Profilo aggiornato!')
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

      {/* Production Trust Footer */}
      <footer className="mt-12 border-t border-[#E6DFD3] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-7 text-xs text-[#52525B] sm:flex-row sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="font-display text-sm font-extrabold text-[#18181B]">BROS</span>
            <span>·</span>
            <span>Siracusa & Ortigia · Lavoretti a prezzo fisso & mediazione 50/50</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="cursor-pointer font-semibold hover:text-[#18181B]"
            >
              Termini di Servizio
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="cursor-pointer font-semibold hover:text-[#18181B]"
            >
              Privacy (GDPR)
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('safety')}
              className="cursor-pointer font-semibold hover:text-[#18181B]"
            >
              Sicurezza & DM 37/08
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('come_funziona')}
              className="cursor-pointer font-semibold text-[#E85D2A] hover:underline"
            >
              Come funziona
            </button>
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
            setAuthModalState({ open: true, mode: 'register', initialRole: 'bro', prompt: msg })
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
          initialRole={authModalState.initialRole}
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
