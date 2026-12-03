import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  MapPin,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react'
import { BusinessModelView } from './components/BusinessModelView'
import { CategoryIcon } from './components/CategoryIcon'
import { MyJobsView } from './components/MyJobsView'
import { Navbar } from './components/Navbar'
import { PostTaskModal, type NewTaskPayload } from './components/PostTaskModal'
import { TaskCard } from './components/TaskCard'
import { TaskDetailModal } from './components/TaskDetailModal'
import {
  CATEGORIES,
  CITIES,
  DEMO_BRO,
  DEMO_CLIENT,
  INITIAL_TASKS,
  OTHER_BROS,
} from './data/seedData'
import type { AppTab, FeeConfig, TaskCategory, TaskItem, UrgencyLevel, UserRole } from './types'
import { calculateSplitFee, DEFAULT_FEE_CONFIG, formatEur } from './utils/fees'

const STORAGE_KEY_TASKS = 'bros_mvp_tasks_v1'
const STORAGE_KEY_FEES = 'bros_mvp_fees_v1'

function loadStoredTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TASKS)
    if (!raw) return INITIAL_TASKS
    const parsed = JSON.parse(raw) as TaskItem[]
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_TASKS
  } catch {
    return INITIAL_TASKS
  }
}

function loadStoredFees(): FeeConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_FEES)
    if (!raw) return DEFAULT_FEE_CONFIG
    return JSON.parse(raw) as FeeConfig
  } catch {
    return DEFAULT_FEE_CONFIG
  }
}

export default function App() {
  const [tasks, setTasks] = useState<TaskItem[]>(loadStoredTasks)
  const [feeConfig, setFeeConfig] = useState<FeeConfig>(loadStoredFees)
  const [role, setRole] = useState<UserRole>('client')
  const [activeTab, setActiveTab] = useState<AppTab>('bacheca')

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<TaskCategory | 'all'>('all')
  const [selectedCity, setSelectedCity] = useState<string>('Tutte le città')
  const [selectedUrgency, setSelectedUrgency] = useState<UrgencyLevel | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showOnlyOpen, setShowOnlyOpen] = useState(false)

  // Modals & toast
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [isPostModalOpen, setIsPostModalOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TASKS, JSON.stringify(tasks))
    } catch {
      // Ignore storage quota errors
    }
  }, [tasks])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FEES, JSON.stringify(feeConfig))
    } catch {
      // Ignore storage quota errors
    }
  }, [feeConfig])

  const triggerToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current))
    }, 3600)
  }

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (selectedCategory !== 'all' && task.category !== selectedCategory) return false
      if (selectedCity !== 'Tutte le città' && task.city !== selectedCity) return false
      if (selectedUrgency !== 'all' && task.urgency !== selectedUrgency) return false
      if (showOnlyOpen && task.status !== 'open') return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const match =
          task.title.toLowerCase().includes(q) ||
          task.description.toLowerCase().includes(q) ||
          task.neighborhood.toLowerCase().includes(q) ||
          task.city.toLowerCase().includes(q)
        if (!match) return false
      }
      return true
    })
  }, [tasks, selectedCategory, selectedCity, selectedUrgency, showOnlyOpen, searchQuery])

  const myItemsCount = useMemo(() => {
    if (role === 'client') {
      return tasks.filter((t) => t.clientId === DEMO_CLIENT.id).length
    }
    return tasks.filter(
      (t) =>
        t.assignedBroId === DEMO_BRO.id || t.applications.some((a) => a.bro.id === DEMO_BRO.id),
    ).length
  }, [tasks, role])

  const heroExampleSplit = calculateSplitFee(80, feeConfig)

  // ======================== HANDLERS ========================

  const handleCreateTask = (payload: NewTaskPayload) => {
    const newId = `task-${Date.now()}`
    const demoBro =
      payload.category === 'casa_vacanza' || payload.category === 'pulizie_casa'
        ? OTHER_BROS[0]
        : payload.category === 'giardinaggio'
          ? OTHER_BROS[2]
          : OTHER_BROS[1]

    const newTask: TaskItem = {
      id: newId,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      city: payload.city,
      neighborhood: payload.neighborhood,
      fixedPrice: payload.fixedPrice,
      estimatedHours: payload.estimatedHours,
      urgency: payload.urgency,
      preferredSlot: payload.preferredSlot,
      toolsProvided: payload.toolsProvided,
      isRecurringHost: payload.isRecurringHost,
      status: 'open',
      clientId: DEMO_CLIENT.id,
      clientName: DEMO_CLIENT.name,
      clientInitials: DEMO_CLIENT.initials,
      clientVerified: true,
      createdAt: 'Adesso',
      applications: payload.autoDemoApplicant
        ? [
            {
              id: `app-${Date.now()}`,
              bro: demoBro,
              message: `Ciao Marco! Sono disponibile nella fascia "${payload.preferredSlot}" al prezzo fisso di € ${payload.fixedPrice}. Tutto pronto!`,
              availabilitySlot: payload.preferredSlot,
              createdAt: 'Appena arrivata',
              status: 'pending',
            },
          ]
        : [],
      messages: [],
    }

    setTasks((prev) => [newTask, ...prev])
    setIsPostModalOpen(false)
    setRole('client')
    setActiveTab('bacheca')
    setSelectedTaskId(newId)
    triggerToast('Annuncio pubblicato in bacheca! Puoi già valutare le candidature.')
  }

  const handleApplyAsBro = (taskId: string, message: string, slot: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task
        if (task.applications.some((a) => a.bro.id === DEMO_BRO.id)) return task
        return {
          ...task,
          applications: [
            {
              id: `app-${Date.now()}`,
              bro: DEMO_BRO,
              message,
              availabilitySlot: slot,
              createdAt: 'Adesso',
              status: 'pending',
            },
            ...task.applications,
          ],
        }
      }),
    )
    triggerToast('Candidatura inviata al prezzo fisso! In attesa di conferma del cliente.')
  }

  const handleSimulateApplicant = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task
        const existingIds = new Set(task.applications.map((a) => a.bro.id))
        const pool = [...OTHER_BROS, DEMO_BRO]
        const nextBro = pool.find((b) => !existingIds.has(b.id))
        if (!nextBro) return task

        return {
          ...task,
          applications: [
            ...task.applications,
            {
              id: `app-${Date.now()}`,
              bro: nextBro,
              message: `Ciao! Sono in zona ${task.city} e confermo la disponibilità per "${task.preferredSlot}" al prezzo fisso indicato.`,
              availabilitySlot: task.preferredSlot,
              createdAt: 'Adesso',
              status: 'pending',
            },
          ],
        }
      }),
    )
    triggerToast('Nuova candidatura Bro ricevuta!')
  }

  const handleAcceptBro = (taskId: string, broId: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task
        const chosen = task.applications.find((a) => a.bro.id === broId)
        if (!chosen) return task
        const split = calculateSplitFee(task.fixedPrice, feeConfig)
        return {
          ...task,
          status: 'assigned',
          assignedBroId: broId,
          applications: task.applications.map((a) => ({
            ...a,
            status: a.bro.id === broId ? 'accepted' : 'rejected',
          })),
          messages: [
            ...task.messages,
            {
              id: `msg-${Date.now()}`,
              senderRole: 'client',
              senderName: task.clientName,
              text: `Perfetto ${chosen.bro.name.split(' ')[0]}, ti ho confermato! Ho bloccato ${formatEur(
                split.clientTotal,
              )} in Escrow su BROS.`,
              timestamp: 'Adesso',
            },
          ],
        }
      }),
    )
    triggerToast('Bro confermato! Fondi protetti in Escrow e chat diretta sbloccata.')
  }

  const handleSendMessage = (taskId: string, text: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task
        return {
          ...task,
          messages: [
            ...task.messages,
            {
              id: `msg-${Date.now()}`,
              senderRole: role,
              senderName: role === 'client' ? task.clientName : DEMO_BRO.name,
              text,
              timestamp: 'Adesso',
            },
          ],
        }
      }),
    )
  }

  const handleMarkBroDone = (taskId: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task
        return {
          ...task,
          status: 'awaiting_release',
          messages: [
            ...task.messages,
            {
              id: `msg-${Date.now()}`,
              senderRole: 'bro',
              senderName: DEMO_BRO.name,
              text: 'Lavoro completato! Quando hai controllato tutto puoi sbloccare il pagamento dall’Escrow.',
              timestamp: 'Adesso',
            },
          ],
        }
      }),
    )
    triggerToast('Lavoro segnato come completato! Il cliente può ora sbloccare l’Escrow.')
  }

  const handleReleasePayment = (taskId: string, rating: number, comment: string) => {
    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== taskId) return task
        return {
          ...task,
          status: 'completed',
          review: {
            rating,
            comment: comment.trim() || 'Ottimo lavoro, consigliatissimo!',
            createdAt: 'Adesso',
          },
        }
      }),
    )
    triggerToast('Pagamento sbloccato al Bro e mediazione 50/50 registrata!')
  }

  const handleResetDemo = () => {
    setTasks(INITIAL_TASKS)
    setFeeConfig(DEFAULT_FEE_CONFIG)
    setSelectedCategory('all')
    setSelectedCity('Tutte le città')
    setSelectedUrgency('all')
    setSearchQuery('')
    setShowOnlyOpen(false)
    setSelectedTaskId(null)
    triggerToast('Demo ripristinata allo stato iniziale.')
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#18181B]">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        role={role}
        onRoleChange={(next) => {
          setRole(next)
          triggerToast(
            next === 'client'
              ? `Modalità Cliente attiva (${DEMO_CLIENT.name})`
              : `Modalità Bro attiva (${DEMO_BRO.name})`,
          )
        }}
        onOpenPostModal={() => setIsPostModalOpen(true)}
        myItemsCount={myItemsCount}
        onResetDemo={handleResetDemo}
      />

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'bacheca' && (
          <div className="space-y-6">
            {/* Editorial Warm Hero */}
            <section className="bros-grid-bg relative overflow-hidden rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-xs sm:p-8">
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF1EB] px-3 py-1 text-xs font-bold text-[#C2410C] border border-[#FDBA74]/70">
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      Prezzo fisso stile Deliveroo · Bacheca stile Subito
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
                    Montaggio mobili, idraulica, giardinaggio, pulizie di casa o turnover per case
                    vacanza. Pubblichi l’annuncio con il compenso che decidi tu, ricevi candidature
                    verificate e la fee BROS si divide sempre <strong>50/50</strong>.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsPostModalOpen(true)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E85D2A] px-5 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#CF4B1B]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Pubblica un lavoretto
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('modello')}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#D4C9B8] bg-[#FAF8F4] px-4 py-3 text-sm font-bold text-[#18181B] transition-colors hover:border-[#18181B]"
                    >
                      <SlidersHorizontal className="h-4 w-4 text-[#E85D2A]" aria-hidden="true" />
                      Simula ricavi & Fee 50/50
                    </button>
                  </div>
                </div>

                {/* Right Signature Anchor Card: Live 50/50 Example */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#52525B]">
                        Esempio reale su BROS
                      </span>
                      <span className="font-mono-num rounded-full bg-[#18181B] px-2.5 py-0.5 text-[11px] font-bold text-[#FAF8F4]">
                        Annuncio € 80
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
                          + {formatEur(heroExampleSplit.clientFee)} (50% fee)
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#E6DFD3] bg-white p-3">
                        <p className="text-[11px] font-semibold text-[#52525B]">Bro che lavora</p>
                        <p className="mt-0.5 font-mono-num text-lg font-extrabold text-[#15803D]">
                          {formatEur(heroExampleSplit.broNetPayout)}
                        </p>
                        <p className="font-mono-num text-[11px] font-semibold text-[#15803D]">
                          − {formatEur(heroExampleSplit.broFee)} (50% fee)
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-[#52525B]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Escrow protetto
                      </span>
                      <span className="font-mono-num font-bold text-[#18181B]">
                        BROS guadagna {formatEur(heroExampleSplit.platformRevenue)}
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
                  Tutti ({tasks.length})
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
                  placeholder="Cerca: IKEA, rubinetto, casa vacanza, siepe, Navigli..."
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
              </div>
            </section>

            {/* Active demo role hint bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#52525B]">
              <p className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
                {role === 'client' ? (
                  <span>
                    Stai navigando come <strong>{DEMO_CLIENT.name} (Cliente)</strong>: clicca un
                    tuo annuncio per scegliere un Bro e testare l’Escrow, o pubblica un nuovo
                    lavoro.
                  </span>
                ) : (
                  <span>
                    Stai navigando come <strong>{DEMO_BRO.name} (Bro verificato)</strong>: apri
                    qualsiasi annuncio aperto per candidarti in 1 click al prezzo fisso.
                  </span>
                )}
              </p>
              <span className="font-mono-num font-semibold text-[#18181B]">
                {filteredTasks.length}{' '}
                {filteredTasks.length === 1 ? 'annuncio trovato' : 'annunci trovati'}
              </span>
            </div>

            {/* Tasks Grid */}
            {filteredTasks.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D4C9B8] bg-white p-12 text-center">
                <p className="font-display text-lg font-bold text-[#18181B]">
                  Nessun annuncio corrisponde ai filtri
                </p>
                <p className="mt-1 text-sm text-[#52525B]">
                  Prova a rimuovere un filtro o pubblica tu il primo annuncio in questa zona.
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
                {filteredTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    role={role}
                    feeConfig={feeConfig}
                    onSelect={(item) => setSelectedTaskId(item.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'miei_lavori' && (
          <MyJobsView
            tasks={tasks}
            role={role}
            feeConfig={feeConfig}
            onSelectTask={(item) => setSelectedTaskId(item.id)}
            onOpenPostModal={() => setIsPostModalOpen(true)}
            onGoToBoard={() => setActiveTab('bacheca')}
          />
        )}

        {activeTab === 'modello' && (
          <BusinessModelView
            feeConfig={feeConfig}
            onUpdateFeeConfig={setFeeConfig}
            onGoToBoard={() => setActiveTab('bacheca')}
          />
        )}
      </main>

      {/* Clean Footer */}
      <footer className="mt-12 border-t border-[#E6DFD3] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-[#52525B] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-extrabold text-[#18181B]">BROS</span>
            <span>·</span>
            <span>Prototipo interattivo MVP · Prezzo fisso & Mediazione 50/50</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('modello')}
              className="cursor-pointer font-semibold text-[#18181B] hover:text-[#E85D2A]"
            >
              Simulatore Business 50/50
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="cursor-pointer font-semibold text-[#52525B] hover:text-[#18181B]"
            >
              Ripristina dati demo
            </button>
          </div>
        </div>
      </footer>

      {/* Task Detail Modal */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          role={role}
          feeConfig={feeConfig}
          onClose={() => setSelectedTaskId(null)}
          onApplyAsBro={handleApplyAsBro}
          onAcceptBro={handleAcceptBro}
          onSimulateApplicant={handleSimulateApplicant}
          onSendMessage={handleSendMessage}
          onMarkBroDone={handleMarkBroDone}
          onReleasePayment={handleReleasePayment}
          onSwitchRole={(nextRole) => {
            setRole(nextRole)
            triggerToast(
              nextRole === 'client' ? 'Passato a modalità Cliente' : 'Passato a modalità Bro',
            )
          }}
        />
      )}

      {/* Post Task Modal */}
      {isPostModalOpen && (
        <PostTaskModal
          feeConfig={feeConfig}
          onClose={() => setIsPostModalOpen(false)}
          onCreateTask={handleCreateTask}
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
