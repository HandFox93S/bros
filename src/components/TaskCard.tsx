import {
  BadgeCheck,
  CalendarClock,
  Camera,
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  Share2,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react'
import { CATEGORY_MAP, URGENCY_LABELS } from '../data/catalog'
import type { AuthUser, FeeConfig, TaskSummary } from '../types'
import { calculateSplitFee, formatEur, formatEurCompact } from '../utils/fees'
import { CategoryIcon, getCategoryAccent } from './CategoryIcon'

interface TaskCardProps {
  task: TaskSummary
  user: AuthUser | null
  feeConfig: FeeConfig
  onSelect: (taskId: string) => void
  onShare: (task: TaskSummary) => void
}

export function TaskCard({ task, user, feeConfig, onSelect, onShare }: TaskCardProps) {
  const category = CATEGORY_MAP[task.category]
  const urgency = URGENCY_LABELS[task.urgency]
  const split = calculateSplitFee(task.fixedPrice, feeConfig)
  const isMine = Boolean(user && task.clientId === user.id)
  const assignedToMe = Boolean(user && task.assignedBroId === user.id)
  const isBroView = user?.role === 'bro'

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
      aria-label={`Apri annuncio ${task.title}, compenso fisso ${formatEurCompact(task.fixedPrice)}`}
      className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-[#E6DFD3] bg-white p-5 transition-all duration-200 hover:border-[#D4C9B8] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D2A]"
    >
      <div>
        {/* Top badges row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${getCategoryAccent(
                task.category,
              )}`}
            >
              <CategoryIcon category={task.category} className="h-3.5 w-3.5" />
              {category.shortLabel}
            </span>

            {task.status === 'open' ? (
              <span
                className={`inline-flex items-center rounded-lg border px-2 py-1 text-[11px] font-semibold ${urgency.tone}`}
              >
                {urgency.label}
              </span>
            ) : task.status === 'assigned' || task.status === 'awaiting_release' ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#BBF7D0] bg-[#ECFDF3] px-2 py-1 text-[11px] font-semibold text-[#15803D]">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                {task.status === 'awaiting_release' ? 'In attesa conferma' : 'Assegnato'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#D4C9B8] bg-[#F3EFE7] px-2 py-1 text-[11px] font-semibold text-[#3F3F46]">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Completato
              </span>
            )}

            {task.isRecurringHost && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-2 py-1 text-[11px] font-semibold text-[#92400E]">
                <KeyRound className="h-3 w-3" aria-hidden="true" />
                Casa vacanza
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-[#71717A]">{task.createdAt}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onShare(task)
              }}
              title="Condividi link annuncio"
              aria-label={`Condividi annuncio ${task.title}`}
              className="cursor-pointer rounded-lg border border-[#E6DFD3] bg-[#FAF8F4] p-1.5 text-[#52525B] transition-colors hover:border-[#E85D2A] hover:text-[#E85D2A]"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Title + optional photo thumbnail */}
        <div className="mt-3 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-lg font-bold leading-snug text-[#18181B] transition-colors group-hover:text-[#E85D2A]">
              {task.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#52525B]">
              {task.description}
            </p>
          </div>
          {task.coverPhoto && (
            <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E6DFD3]">
              <img
                src={task.coverPhoto}
                alt={task.title}
                className="h-full w-full object-cover"
                loading="lazy"
              />
              {task.photosCount > 1 && (
                <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded-md bg-[#18181B]/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  <Camera className="h-2.5 w-2.5" aria-hidden="true" />
                  {task.photosCount}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Metadata pills */}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#52525B]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#18181B]">
            <MapPin className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
            {task.city} · {task.neighborhood}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
            {task.preferredSlot}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
            ~{task.estimatedHours}h
          </span>
          {task.toolsProvided && (
            <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              Attrezzi/prodotti in casa
            </span>
          )}
        </div>
      </div>

      {/* Bottom fixed price + 50/50 split strip */}
      <div className="mt-4 pt-3.5 border-t border-[#F0EAE0]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3EFE7] text-[11px] font-bold text-[#18181B]">
                {task.clientInitials}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1 truncate text-xs font-semibold text-[#18181B]">
                  {isMine ? `${task.clientName} (Tu)` : task.clientName}
                  {task.clientVerified && (
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                  )}
                </p>
                <p className="flex items-center gap-1 text-[11px] text-[#52525B]">
                  <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {task.applicationsCount === 0
                    ? 'Nessuna candidatura ancora'
                    : task.applicationsCount === 1
                      ? '1 Bro candidato'
                      : `${task.applicationsCount} Bro candidati`}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2 rounded-xl bg-[#FAF8F4] px-3 py-2 sm:block sm:shrink-0 sm:bg-transparent sm:p-0 sm:text-right">
            <div className="flex items-baseline gap-1.5 sm:justify-end">
              <span className="text-[11px] font-medium text-[#71717A]">Prezzo fisso</span>
              <span className="font-mono-num text-xl font-bold text-[#18181B]">
                {formatEurCompact(task.fixedPrice)}
              </span>
            </div>
            {isBroView ? (
              <p className="font-mono-num text-[11px] font-semibold text-[#15803D]">
                Incassi {formatEur(split.broNetPayout)} netti
              </p>
            ) : (
              <p className="font-mono-num text-[11px] font-medium text-[#52525B]">
                Tot. {formatEur(split.clientTotal)} · Bro {formatEur(split.broNetPayout)}
              </p>
            )}
          </div>
        </div>

        {(isMine || assignedToMe || task.viewerHasApplied) && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-[#FAF8F4] px-3 py-2 text-xs">
            {isMine && task.status === 'open' && (
              <span className="font-semibold text-[#C2410C]">
                Tuo annuncio ·{' '}
                {task.applicationsCount > 0
                  ? `${task.applicationsCount} candidature da valutare`
                  : 'Condividi il link per ricevere Bro'}
              </span>
            )}
            {isMine && task.status !== 'open' && (
              <span className="font-semibold text-[#15803D]">
                Tuo annuncio · Chat & Rif. {task.escrowRef ?? ''}
              </span>
            )}
            {assignedToMe && (
              <span className="font-semibold text-[#15803D]">
                Assegnato a te · Rif. {task.escrowRef ?? ''}
              </span>
            )}
            {!assignedToMe && task.viewerHasApplied && (
              <span className="font-semibold text-[#18181B]">
                Candidatura inviata al prezzo fisso
              </span>
            )}
            <span className="font-semibold text-[#E85D2A] group-hover:underline">Apri →</span>
          </div>
        )}
      </div>
    </article>
  )
}
