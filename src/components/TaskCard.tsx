import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react'
import { CATEGORY_MAP, DEMO_BRO, DEMO_CLIENT, URGENCY_LABELS } from '../data/seedData'
import type { FeeConfig, TaskItem, UserRole } from '../types'
import { calculateSplitFee, formatEur, formatEurCompact } from '../utils/fees'
import { CategoryIcon, getCategoryAccent } from './CategoryIcon'

interface TaskCardProps {
  task: TaskItem
  role: UserRole
  feeConfig: FeeConfig
  onSelect: (task: TaskItem) => void
}

export function TaskCard({ task, role, feeConfig, onSelect }: TaskCardProps) {
  const category = CATEGORY_MAP[task.category]
  const urgency = URGENCY_LABELS[task.urgency]
  const split = calculateSplitFee(task.fixedPrice, feeConfig)
  const isMine = role === 'client' && task.clientId === DEMO_CLIENT.id
  const alreadyApplied =
    role === 'bro' && task.applications.some((a) => a.bro.id === DEMO_BRO.id)
  const assignedToMe = role === 'bro' && task.assignedBroId === DEMO_BRO.id

  return (
    <article
      onClick={() => onSelect(task)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(task)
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
                {task.status === 'awaiting_release' ? 'In attesa conferma' : 'Assegnato · Escrow'}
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
                Host ricorrente
              </span>
            )}
          </div>

          <span className="text-[11px] font-medium text-[#71717A]">{task.createdAt}</span>
        </div>

        {/* Title & description */}
        <h3 className="mt-3 font-display text-lg font-bold leading-snug text-[#18181B] transition-colors group-hover:text-[#E85D2A]">
          {task.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#52525B]">
          {task.description}
        </p>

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
          {/* Publisher + applications */}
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
                  {task.applications.length === 0
                    ? 'Nessuna candidatura ancora'
                    : task.applications.length === 1
                      ? '1 Bro candidato'
                      : `${task.applications.length} Bro candidati`}
                </p>
              </div>
            </div>
          </div>

          {/* Fixed price & role-tailored 50/50 preview */}
          <div className="flex items-baseline justify-between gap-2 rounded-xl bg-[#FAF8F4] px-3 py-2 sm:block sm:shrink-0 sm:bg-transparent sm:p-0 sm:text-right">
            <div className="flex items-baseline gap-1.5 sm:justify-end">
              <span className="text-[11px] font-medium text-[#71717A]">Prezzo fisso</span>
              <span className="font-mono-num text-xl font-bold text-[#18181B]">
                {formatEurCompact(task.fixedPrice)}
              </span>
            </div>
            {role === 'bro' ? (
              <p className="font-mono-num text-[11px] font-semibold text-[#15803D]">
                Incassi {formatEur(split.broNetPayout)} netti (−{formatEur(split.broFee)})
              </p>
            ) : (
              <p className="font-mono-num text-[11px] font-medium text-[#52525B]">
                Tot. {formatEur(split.clientTotal)} incl. fee 50%
              </p>
            )}
          </div>
        </div>

        {/* Contextual indicator banner */}
        {(isMine || assignedToMe || alreadyApplied) && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-[#FAF8F4] px-3 py-2 text-xs">
            {isMine && task.status === 'open' && (
              <span className="font-semibold text-[#C2410C]">
                Tuo annuncio ·{' '}
                {task.applications.length > 0
                  ? `${task.applications.length} candidature da valutare`
                  : 'In attesa di Bro'}
              </span>
            )}
            {isMine && task.status !== 'open' && (
              <span className="font-semibold text-[#15803D]">
                Tuo annuncio · Apri chat e gestione Escrow
              </span>
            )}
            {assignedToMe && (
              <span className="font-semibold text-[#15803D]">
                Assegnato a te · Pagamento protetto in Escrow
              </span>
            )}
            {!assignedToMe && alreadyApplied && (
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
