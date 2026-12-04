import { Camera, CheckCircle2, MapPin, Share2, ShieldCheck } from 'lucide-react'
import { CATEGORY_MAP } from '../data/catalog'
import type { AuthUser, FeeConfig, TaskSummary } from '../types'
import { formatEurCompact } from '../utils/fees'
import { CategoryIcon, getCategoryAccent } from './CategoryIcon'

interface TaskCardProps {
  task: TaskSummary
  user: AuthUser | null
  feeConfig?: FeeConfig
  onSelect: (taskId: string) => void
  onShare: (task: TaskSummary) => void
}

export function TaskCard({ task, user, onSelect, onShare }: TaskCardProps) {
  const category = CATEGORY_MAP[task.category]
  const isMine = Boolean(user && task.clientId === user.id)
  const assignedToMe = Boolean(user && task.assignedBroId === user.id)

  return (
    <article
      onClick={() => onSelect(task.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(task.id)
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`${task.title}, ${formatEurCompact(task.fixedPrice)}, ${task.neighborhood}`}
      className="group flex cursor-pointer gap-3.5 rounded-2xl border border-[#E6DFD3] bg-white p-3.5 transition-all duration-150 hover:border-[#D4C9B8] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D2A] sm:gap-4 sm:p-4"
    >
      {/* Left compact photo or clean category tile (Subito.it style) */}
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] sm:h-28 sm:w-28">
        {task.coverPhoto ? (
          <>
            <img
              src={task.coverPhoto}
              alt={task.title}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
              loading="lazy"
            />
            {task.photosCount > 1 && (
              <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-md bg-[#18181B]/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                <Camera className="h-2.5 w-2.5" aria-hidden="true" />
                {task.photosCount}
              </span>
            )}
          </>
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center gap-1.5 px-2 text-center border-0 ${getCategoryAccent(
              task.category,
            )}`}
          >
            <CategoryIcon category={task.category} className="h-6 w-6" />
            <span className="text-[10px] font-bold leading-tight">{category.shortLabel}</span>
          </div>
        )}
      </div>

      {/* Right clean content */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          {/* Top line: Title + Share */}
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 font-display text-base font-bold leading-snug text-[#18181B] transition-colors group-hover:text-[#E85D2A] sm:text-[17px]">
              {task.title}
            </h3>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onShare(task)
              }}
              title="Condividi annuncio"
              aria-label={`Condividi ${task.title}`}
              className="shrink-0 cursor-pointer rounded-lg p-1.5 text-[#71717A] transition-colors hover:bg-[#FAF8F4] hover:text-[#E85D2A]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Location + single status/urgency tag */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#52525B]">
            <span className="inline-flex items-center gap-1 font-medium text-[#3F3F46]">
              <MapPin className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
              {task.neighborhood}, {task.city}
            </span>

            {task.status === 'open' && task.urgency === 'oggi' && (
              <span className="rounded-md bg-[#FFF1EB] px-1.5 py-0.5 text-[11px] font-bold text-[#C2410C]">
                Oggi
              </span>
            )}
            {(task.status === 'assigned' || task.status === 'awaiting_release') && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#ECFDF3] px-1.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Assegnato
              </span>
            )}
            {task.status === 'completed' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F3EFE7] px-1.5 py-0.5 text-[11px] font-bold text-[#3F3F46]">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Completato
              </span>
            )}
          </div>
        </div>

        {/* Bottom row: Big Price + quiet meta */}
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-num text-xl font-extrabold text-[#18181B]">
              {formatEurCompact(task.fixedPrice)}
            </span>
            {(isMine || assignedToMe || task.viewerHasApplied) && (
              <span className="text-[11px] font-bold text-[#E85D2A]">
                {isMine ? 'Tuo' : assignedToMe ? 'Tuo lavoro' : 'Candidato'}
              </span>
            )}
          </div>

          <span className="truncate text-[11px] font-medium text-[#71717A]">
            {task.createdAt}
            {task.applicationsCount > 0 &&
              ` · ${task.applicationsCount} ${task.applicationsCount === 1 ? 'richiesta' : 'richieste'}`}
          </span>
        </div>
      </div>
    </article>
  )
}
