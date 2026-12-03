import { Briefcase, CheckCircle2, Plus, ShieldCheck, Star, Users, Wallet } from 'lucide-react'
import { DEMO_BRO, DEMO_CLIENT } from '../data/seedData'
import type { FeeConfig, TaskItem, UserRole } from '../types'
import { calculateSplitFee, formatEur } from '../utils/fees'
import { TaskCard } from './TaskCard'

interface MyJobsViewProps {
  tasks: TaskItem[]
  role: UserRole
  feeConfig: FeeConfig
  onSelectTask: (task: TaskItem) => void
  onOpenPostModal: () => void
  onGoToBoard: () => void
}

export function MyJobsView({
  tasks,
  role,
  feeConfig,
  onSelectTask,
  onOpenPostModal,
  onGoToBoard,
}: MyJobsViewProps) {
  if (role === 'client') {
    const myTasks = tasks.filter((t) => t.clientId === DEMO_CLIENT.id)
    const openCount = myTasks.filter((t) => t.status === 'open').length
    const totalApplicants = myTasks
      .filter((t) => t.status === 'open')
      .reduce((acc, t) => acc + t.applications.length, 0)
    const escrowAmount = myTasks
      .filter((t) => t.status === 'assigned' || t.status === 'awaiting_release')
      .reduce((acc, t) => acc + calculateSplitFee(t.fixedPrice, feeConfig).clientTotal, 0)
    const completedCount = myTasks.filter((t) => t.status === 'completed').length

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#E85D2A]">
              Area Cliente · {DEMO_CLIENT.name}
            </p>
            <h1 className="font-display text-2xl font-extrabold text-[#18181B] sm:text-3xl">
              I tuoi annunci e pagamenti in Escrow
            </h1>
          </div>
          <button
            type="button"
            onClick={onOpenPostModal}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E85D2A] px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#CF4B1B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuovo annuncio
          </button>
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
              <span>Annunci aperti</span>
              <Briefcase className="h-4 w-4 text-[#E85D2A]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#18181B]">{openCount}</p>
          </div>
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
              <span>Candidature ricevute</span>
              <Users className="h-4 w-4 text-[#18181B]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#18181B]">
              {totalApplicants}
            </p>
          </div>
          <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3]/60 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#15803D]">
              <span>Protetti in Escrow</span>
              <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#14532D]">
              {formatEur(escrowAmount)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
              <span>Completati</span>
              <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#18181B]">
              {completedCount}
            </p>
          </div>
        </div>

        {myTasks.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D4C9B8] bg-white p-10 text-center">
            <p className="font-display text-lg font-bold text-[#18181B]">
              Non hai ancora pubblicato annunci
            </p>
            <p className="mt-1 text-sm text-[#52525B]">
              Pubblica il tuo primo lavoretto a prezzo fisso e ricevi subito candidature.
            </p>
            <button
              type="button"
              onClick={onOpenPostModal}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#E85D2A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#CF4B1B]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Pubblica annuncio
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {myTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                role={role}
                feeConfig={feeConfig}
                onSelect={onSelectTask}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  // BRO MODE VIEW
  const myBroTasks = tasks.filter(
    (t) =>
      t.assignedBroId === DEMO_BRO.id || t.applications.some((a) => a.bro.id === DEMO_BRO.id),
  )
  const confirmedNet = myBroTasks
    .filter((t) => t.assignedBroId === DEMO_BRO.id && t.status === 'completed')
    .reduce((acc, t) => acc + calculateSplitFee(t.fixedPrice, feeConfig).broNetPayout, 0)
  const pendingEscrowNet = myBroTasks
    .filter(
      (t) =>
        t.assignedBroId === DEMO_BRO.id &&
        (t.status === 'assigned' || t.status === 'awaiting_release'),
    )
    .reduce((acc, t) => acc + calculateSplitFee(t.fixedPrice, feeConfig).broNetPayout, 0)
  const pendingApps = myBroTasks.filter(
    (t) => t.status === 'open' && t.applications.some((a) => a.bro.id === DEMO_BRO.id),
  ).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
            Area Bro · {DEMO_BRO.name} ({DEMO_BRO.city})
          </p>
          <h1 className="font-display text-2xl font-extrabold text-[#18181B] sm:text-3xl">
            I tuoi lavori, candidature e incassi netti
          </h1>
        </div>
        <button
          type="button"
          onClick={onGoToBoard}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#18181B] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#27272A]"
        >
          Trova nuovi lavori in bacheca
        </button>
      </div>

      {/* Bro KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3]/70 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#15803D]">
            <span>In Escrow per te</span>
            <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#14532D]">
            {formatEur(pendingEscrowNet)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
            <span>Incassati (demo)</span>
            <Wallet className="h-4 w-4 text-[#18181B]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#18181B]">
            {formatEur(confirmedNet)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
            <span>Candidature in attesa</span>
            <Briefcase className="h-4 w-4 text-[#E85D2A]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#18181B]">
            {pendingApps}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
            <span>Rating profilo</span>
            <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#18181B]">
            {DEMO_BRO.rating.toFixed(1)} · {DEMO_BRO.completedJobs}
          </p>
        </div>
      </div>

      {myBroTasks.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#D4C9B8] bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-[#18181B]">
            Nessuna candidatura attiva al momento
          </p>
          <p className="mt-1 text-sm text-[#52525B]">
            Esplora la bacheca e candidati ai lavoretti a prezzo fisso nella tua città.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {myBroTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              role={role}
              feeConfig={feeConfig}
              onSelect={onSelectTask}
            />
          ))}
        </div>
      )}
    </div>
  )
}
