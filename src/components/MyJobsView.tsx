import { Briefcase, CheckCircle2, LogIn, Plus, ShieldCheck, Star, Wallet } from 'lucide-react'
import type { AuthUser, FeeConfig, TaskSummary } from '../types'
import { calculateSplitFee, formatEur } from '../utils/fees'
import { TaskCard } from './TaskCard'

interface MyJobsViewProps {
  tasks: TaskSummary[]
  user: AuthUser | null
  feeConfig: FeeConfig
  onSelectTask: (taskId: string) => void
  onShareTask: (task: TaskSummary) => void
  onOpenPostModal: () => void
  onOpenAuth: () => void
  onGoToBoard: () => void
}

export function MyJobsView({
  tasks,
  user,
  feeConfig,
  onSelectTask,
  onShareTask,
  onOpenPostModal,
  onOpenAuth,
  onGoToBoard,
}: MyJobsViewProps) {
  if (!user) {
    return (
      <div className="rounded-3xl border border-dashed border-[#D4C9B8] bg-white p-10 text-center">
        <p className="font-display text-xl font-bold text-[#18181B]">
          Accedi per vedere i tuoi annunci, candidature e chat
        </p>
        <p className="mt-1.5 text-sm text-[#52525B]">
          Crea un profilo gratuito in 20 secondi oppure prova gli account pilota di Siracusa.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E85D2A] px-5 py-3 text-sm font-bold text-white hover:bg-[#CF4B1B]"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Accedi o registrati
        </button>
      </div>
    )
  }

  const publishedByMe = tasks.filter((t) => t.clientId === user.id)
  const workingAsBro = tasks.filter(
    (t) => t.assignedBroId === user.id || (t.viewerHasApplied && t.clientId !== user.id),
  )

  const clientEscrow = publishedByMe
    .filter((t) => t.status === 'assigned' || t.status === 'awaiting_release')
    .reduce((acc, t) => acc + calculateSplitFee(t.fixedPrice, feeConfig).clientTotal, 0)

  const broPendingNet = workingAsBro
    .filter(
      (t) =>
        t.assignedBroId === user.id &&
        (t.status === 'assigned' || t.status === 'awaiting_release'),
    )
    .reduce((acc, t) => acc + calculateSplitFee(t.fixedPrice, feeConfig).broNetPayout, 0)

  const completedTotal = tasks.filter(
    (t) => (t.clientId === user.id || t.assignedBroId === user.id) && t.status === 'completed',
  ).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#E85D2A]">
            Area Personale · {user.name} ({user.city})
          </p>
          <h1 className="font-display text-2xl font-extrabold text-[#18181B] sm:text-3xl">
            I tuoi annunci, candidature e lavori in Escrow
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onGoToBoard}
            className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-[#D4C9B8] bg-white px-4 py-2.5 text-sm font-bold text-[#18181B] hover:border-[#18181B]"
          >
            Esplora bacheca
          </button>
          <button
            type="button"
            onClick={onOpenPostModal}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E85D2A] px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#CF4B1B]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuovo annuncio
          </button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
            <span>Annunci pubblicati</span>
            <Briefcase className="h-4 w-4 text-[#E85D2A]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#18181B]">
            {publishedByMe.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3]/60 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#15803D]">
            <span>Escrow attivo</span>
            <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#14532D]">
            {formatEur(clientEscrow + broPendingNet)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
            <span>Lavori completati</span>
            <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#18181B]">
            {completedTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52525B]">
            <span>Rating profilo</span>
            <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono-num text-2xl font-extrabold text-[#18181B]">
            {user.rating.toFixed(1)} · {user.completedJobs}
          </p>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#D4C9B8] bg-white p-10 text-center">
          <Wallet className="mx-auto h-7 w-7 text-[#71717A]" aria-hidden="true" />
          <p className="mt-2 font-display text-lg font-bold text-[#18181B]">
            Nessuna attività ancora
          </p>
          <p className="mt-1 text-sm text-[#52525B]">
            Pubblica un annuncio a prezzo fisso oppure candidati ai lavori aperti su Siracusa.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              user={user}
              feeConfig={feeConfig}
              onSelect={onSelectTask}
              onShare={onShareTask}
            />
          ))}
        </div>
      )}
    </div>
  )
}
