import { useState } from 'react'
import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react'
import { CATEGORY_MAP, DEMO_BRO, DEMO_CLIENT, URGENCY_LABELS } from '../data/seedData'
import type { FeeConfig, TaskItem, UserRole } from '../types'
import { calculateSplitFee, formatEur, formatEurCompact } from '../utils/fees'
import { CategoryIcon, getCategoryAccent } from './CategoryIcon'
import { SplitFeeTicket } from './SplitFeeTicket'

interface TaskDetailModalProps {
  task: TaskItem
  role: UserRole
  feeConfig: FeeConfig
  onClose: () => void
  onApplyAsBro: (taskId: string, message: string, slot: string) => void
  onAcceptBro: (taskId: string, broId: string) => void
  onSimulateApplicant: (taskId: string) => void
  onSendMessage: (taskId: string, text: string) => void
  onMarkBroDone: (taskId: string) => void
  onReleasePayment: (taskId: string, rating: number, comment: string) => void
  onSwitchRole: (role: UserRole) => void
}

export function TaskDetailModal({
  task,
  role,
  feeConfig,
  onClose,
  onApplyAsBro,
  onAcceptBro,
  onSimulateApplicant,
  onSendMessage,
  onMarkBroDone,
  onReleasePayment,
  onSwitchRole,
}: TaskDetailModalProps) {
  const [applyNote, setApplyNote] = useState(
    'Ciao! Confermo la mia disponibilità al prezzo fisso indicato, porto tutta l’attrezzatura necessaria.',
  )
  const [applySlot, setApplySlot] = useState(task.preferredSlot)
  const [chatInput, setChatInput] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState(
    'Puntuale, preciso e super disponibile. Lavoro perfetto!',
  )

  const category = CATEGORY_MAP[task.category]
  const urgency = URGENCY_LABELS[task.urgency]
  const split = calculateSplitFee(task.fixedPrice, feeConfig)

  const isMyClientTask = task.clientId === DEMO_CLIENT.id
  const broHasApplied = task.applications.some((a) => a.bro.id === DEMO_BRO.id)
  const assignedApplication = task.applications.find((a) => a.bro.id === task.assignedBroId)
  const isAssignedToDemoBro = task.assignedBroId === DEMO_BRO.id

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!applyNote.trim()) return
    onApplyAsBro(task.id, applyNote.trim(), applySlot.trim() || task.preferredSlot)
  }

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim()) return
    onSendMessage(task.id, chatInput.trim())
    setChatInput('')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#18181B]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-[#E6DFD3] bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky modal header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E6DFD3] bg-[#FAF8F4] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${getCategoryAccent(
                  task.category,
                )}`}
              >
                <CategoryIcon category={task.category} className="h-3.5 w-3.5" />
                {category.label}
              </span>
              <span
                className={`inline-flex items-center rounded-lg border px-2 py-1 text-[11px] font-semibold ${urgency.tone}`}
              >
                {urgency.label}
              </span>
              {task.isRecurringHost && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-2 py-1 text-[11px] font-semibold text-[#92400E]">
                  <KeyRound className="h-3 w-3" aria-hidden="true" />
                  Casa vacanza / Host
                </span>
              )}
            </div>
            <h2
              id="task-modal-title"
              className="mt-2 font-display text-xl font-bold leading-tight text-[#18181B] sm:text-2xl"
            >
              {task.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi dettaglio annuncio"
            className="shrink-0 cursor-pointer rounded-xl border border-[#E6DFD3] bg-white p-2 text-[#52525B] transition-colors hover:bg-[#F3EFE7] hover:text-[#18181B]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Key facts bar */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-3">
              <p className="text-[11px] font-medium text-[#52525B]">Zona</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-[#18181B]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E85D2A]" aria-hidden="true" />
                {task.city}, {task.neighborhood}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-3">
              <p className="text-[11px] font-medium text-[#52525B]">Quando</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-[#18181B]">
                <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#52525B]" aria-hidden="true" />
                {task.preferredSlot}
              </p>
            </div>
            <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-3">
              <p className="text-[11px] font-medium text-[#52525B]">Durata stimata</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-[#18181B]">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#52525B]" aria-hidden="true" />~
                {task.estimatedHours} ore
              </p>
            </div>
            <div className="rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-3">
              <p className="text-[11px] font-medium text-[#52525B]">Attrezzatura</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-[#18181B]">
                <Wrench className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                {task.toolsProvided ? 'Già in casa' : 'La porta il Bro'}
              </p>
            </div>
          </div>

          {/* Description + Publisher */}
          <div className="rounded-2xl border border-[#E6DFD3] bg-white p-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F0EAE0]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#18181B] text-xs font-bold text-[#FAF8F4]">
                  {task.clientInitials}
                </span>
                <div>
                  <p className="flex items-center gap-1 text-sm font-bold text-[#18181B]">
                    {isMyClientTask ? `${task.clientName} (Tu)` : task.clientName}
                    {task.clientVerified && (
                      <BadgeCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                    )}
                  </p>
                  <p className="text-xs text-[#52525B]">
                    Pubblicato {task.createdAt} · Identità e metodo di pagamento verificati
                  </p>
                </div>
              </div>
              <span className="font-mono-num rounded-xl bg-[#FAF8F4] px-3 py-1.5 text-base font-bold text-[#18181B] border border-[#E6DFD3]">
                {formatEurCompact(task.fixedPrice)}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#27272A]">{task.description}</p>
          </div>

          {/* Signature 50/50 Split Fee Receipt */}
          <SplitFeeTicket
            basePrice={task.fixedPrice}
            feeConfig={feeConfig}
            activeRole={role}
          />

          {/* ======================== WORKFLOW SECTION ======================== */}

          {/* CASE 1: TASK OPEN */}
          {task.status === 'open' && (
            <>
              {/* BRO VIEW: Apply at fixed price */}
              {role === 'bro' && (
                <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3]/60 p-5">
                  {broHasApplied ? (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
                        <div>
                          <p className="font-display text-base font-bold text-[#18181B]">
                            Candidatura inviata al prezzo fisso di {formatEur(task.fixedPrice)}!
                          </p>
                          <p className="text-xs text-[#52525B]">
                            Appena {task.clientName} ti conferma, riceverai notifica e il pagamento
                            di {formatEur(split.broNetPayout)} netti verrà bloccato in Escrow.
                          </p>
                        </div>
                      </div>
                      {isMyClientTask && (
                        <button
                          type="button"
                          onClick={() => onSwitchRole('client')}
                          className="shrink-0 cursor-pointer rounded-xl bg-[#18181B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#27272A]"
                        >
                          Passa a Cliente per accettarti →
                        </button>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleApplySubmit} className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#18181B]">
                          Candidati come Bro ({DEMO_BRO.name})
                        </h3>
                        <span className="font-mono-num rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#15803D] border border-[#BBF7D0]">
                          Incasso netto: {formatEur(split.broNetPayout)}
                        </span>
                      </div>
                      <p className="text-xs text-[#52525B]">
                        Su BROS il prezzo è fisso e deciso da chi pubblica: nessuna gara al ribasso.
                        Conferma solo la fascia oraria e presentati brevemente.
                      </p>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-1">
                          <label
                            htmlFor="apply-slot"
                            className="block text-xs font-semibold text-[#18181B] mb-1"
                          >
                            Orario confermato
                          </label>
                          <input
                            id="apply-slot"
                            type="text"
                            value={applySlot}
                            onChange={(e) => setApplySlot(e.target.value)}
                            className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="apply-note"
                            className="block text-xs font-semibold text-[#18181B] mb-1"
                          >
                            Messaggio per {task.clientName}
                          </label>
                          <input
                            id="apply-note"
                            type="text"
                            value={applyNote}
                            onChange={(e) => setApplyNote(e.target.value)}
                            className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#166534]"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Invia candidatura al prezzo fisso ({formatEur(split.broNetPayout)} netti)
                      </button>
                    </form>
                  )}
                </div>
              )}

              {/* CLIENT VIEW: Review & Accept applicants */}
              {role === 'client' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#18181B]">
                      Bro candidati ({task.applications.length})
                    </h3>
                    {isMyClientTask ? (
                      <button
                        type="button"
                        onClick={() => onSimulateApplicant(task.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6DFD3] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#18181B] transition-colors hover:border-[#E85D2A] hover:text-[#E85D2A]"
                      >
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Simula nuova candidatura Bro
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSwitchRole('bro')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#ECFDF3] px-3 py-1.5 text-xs font-semibold text-[#15803D] hover:bg-[#DCFCE7]"
                      >
                        Passa in modalità Bro per candidarti →
                      </button>
                    )}
                  </div>

                  {task.applications.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#D4C9B8] bg-[#FAF8F4] p-6 text-center">
                      <p className="text-sm font-semibold text-[#18181B]">
                        Nessuna candidatura ricevuta ancora
                      </p>
                      <p className="mt-1 text-xs text-[#52525B]">
                        {isMyClientTask
                          ? 'I Bro nella zona stanno ricevendo la notifica push. Clicca "Simula nuova candidatura Bro" qui sopra per testare subito la scelta!'
                          : 'Questo annuncio è di un altro cliente. Passa in modalità Bro per candidarti in un click.'}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {task.applications.map((app) => (
                        <div
                          key={app.id}
                          className="rounded-2xl border border-[#E6DFD3] bg-white p-4 transition-colors hover:border-[#D4C9B8]"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex items-start gap-3">
                              <span
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                                style={{ backgroundColor: app.bro.avatarBg }}
                              >
                                {app.bro.initials}
                              </span>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-display text-base font-bold text-[#18181B]">
                                    {app.bro.name}
                                  </span>
                                  {app.bro.verified && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                                      <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                                      Identità verificata
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309]">
                                    <Star
                                      className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]"
                                      aria-hidden="true"
                                    />
                                    {app.bro.rating.toFixed(1)} ({app.bro.completedJobs} lavori)
                                  </span>
                                </div>
                                <p className="text-xs text-[#52525B]">
                                  {app.bro.specialty} · {app.bro.responseTime}
                                </p>
                                <p className="mt-2 rounded-xl bg-[#FAF8F4] px-3 py-2 text-sm text-[#27272A]">
                                  “{app.message}”
                                </p>
                                <p className="mt-1.5 text-[11px] font-medium text-[#52525B]">
                                  Disponibilità confermata: <strong>{app.availabilitySlot}</strong>{' '}
                                  · {app.createdAt}
                                </p>
                              </div>
                            </div>

                            {isMyClientTask && (
                              <button
                                type="button"
                                onClick={() => onAcceptBro(task.id, app.bro.id)}
                                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E85D2A] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#CF4B1B]"
                              >
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                Scegli & Blocca {formatEur(split.clientTotal)}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* CASE 2: ASSIGNED OR AWAITING RELEASE (ESCROW + LIVE CHAT) */}
          {(task.status === 'assigned' || task.status === 'awaiting_release') && (
            <div className="space-y-4">
              {/* Escrow status card */}
              <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white">
                      <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-display text-base font-bold text-[#14532D]">
                        {task.status === 'awaiting_release'
                          ? 'Lavoro segnalato come completato — pronto per lo sblocco'
                          : `Fondi protetti in Escrow BROS (${formatEur(split.clientTotal)})`}
                      </p>
                      <p className="text-xs text-[#166534]">
                        Bro assegnato:{' '}
                        <strong>{assignedApplication?.bro.name ?? 'Bro verificato'}</strong> ·
                        Incasso netto pronto allo sblocco:{' '}
                        <strong className="font-mono-num">{formatEur(split.broNetPayout)}</strong>{' '}
                        (Fee 50/50: {formatEur(split.clientFee)} + {formatEur(split.broFee)})
                      </p>
                    </div>
                  </div>

                  {role === 'bro' && isAssignedToDemoBro && task.status === 'assigned' && (
                    <button
                      type="button"
                      onClick={() => onMarkBroDone(task.id)}
                      className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#166534]"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Segna lavoro terminato
                    </button>
                  )}
                </div>
              </div>

              {/* Direct Chat */}
              <div className="rounded-2xl border border-[#E6DFD3] bg-white overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-[#FAF8F4] px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#18181B]">
                    <MessageSquare className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
                    Chat diretta protetta (citofono, dettagli, foto)
                  </span>
                  <span className="text-[11px] text-[#52525B]">
                    Scrivi come: <strong>{role === 'client' ? 'Cliente' : 'Bro'}</strong>
                  </span>
                </div>

                <div className="max-h-48 space-y-2.5 overflow-y-auto p-4 bg-[#FAF8F4]/40">
                  {task.messages.length === 0 ? (
                    <p className="text-center text-xs text-[#71717A] py-3">
                      Invia un messaggio per coordinare orario esatto, citofono o accesso.
                    </p>
                  ) : (
                    task.messages.map((msg) => {
                      const isSelf = msg.senderRole === role
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                              isSelf
                                ? 'bg-[#18181B] text-white rounded-br-sm'
                                : 'bg-white border border-[#E6DFD3] text-[#18181B] rounded-bl-sm'
                            }`}
                          >
                            <p>{msg.text}</p>
                          </div>
                          <span className="mt-1 text-[10px] text-[#71717A]">
                            {msg.senderName} · {msg.timestamp}
                          </span>
                        </div>
                      )
                    })
                  )}
                </div>

                <form
                  onSubmit={handleChatSubmit}
                  className="flex items-center gap-2 border-t border-[#E6DFD3] bg-white p-3"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Scrivi un messaggio (es. citofono, orario arrivo...)"
                    className="flex-1 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#18181B] placeholder:text-[#71717A] focus:border-[#E85D2A] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Invia messaggio"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#18181B] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#27272A]"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Invia
                  </button>
                </form>
              </div>

              {/* Client Release Payment & Review Box */}
              {(role === 'client' || task.status === 'awaiting_release') && (
                <div className="rounded-2xl border border-[#FDBA74] bg-[#FFF1EB]/60 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-[#18181B]">
                      Conferma completamento & Sblocca pagamento Escrow
                    </h4>
                    <Sparkles className="h-4 w-4 text-[#E85D2A]" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-[#52525B]">
                    Confermando il lavoro, BROS trasferisce immediatamente{' '}
                    <strong className="font-mono-num text-[#15803D]">
                      {formatEur(split.broNetPayout)}
                    </strong>{' '}
                    al Bro e registra la mediazione 50/50 di{' '}
                    <strong className="font-mono-num text-[#18181B]">
                      {formatEur(split.platformRevenue)}
                    </strong>
                    .
                  </p>

                  {/* Star rating */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-[#18181B] mr-1">Valutazione:</span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`${star} stelle`}
                        className="cursor-pointer p-0.5"
                      >
                        <Star
                          className={`h-5 w-5 transition-colors ${
                            star <= reviewRating
                              ? 'fill-[#F59E0B] text-[#F59E0B]'
                              : 'text-[#D4C9B8]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Lascia una recensione breve..."
                    className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => onReleasePayment(task.id, reviewRating, reviewComment)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E85D2A] px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#CF4B1B]"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Conferma lavoro & Sblocca {formatEur(split.broNetPayout)} al Bro
                  </button>
                </div>
              )}
            </div>
          )}

          {/* CASE 3: COMPLETED */}
          {task.status === 'completed' && (
            <div className="rounded-2xl border border-[#D4C9B8] bg-[#FAF8F4] p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#15803D]" />
                <div className="flex-1">
                  <h3 className="font-display text-lg font-bold text-[#18181B]">
                    Lavoro completato e pagamento sbloccato!
                  </h3>
                  <p className="mt-1 text-xs text-[#52525B]">
                    Il Bro{' '}
                    <strong>{assignedApplication?.bro.name ?? 'verificato'}</strong> ha ricevuto{' '}
                    <strong className="font-mono-num text-[#15803D]">
                      {formatEur(split.broNetPayout)}
                    </strong>{' '}
                    netti. Mediazione BROS registrata:{' '}
                    <strong className="font-mono-num text-[#18181B]">
                      {formatEur(split.platformRevenue)}
                    </strong>{' '}
                    ({formatEur(split.clientFee)} Cliente + {formatEur(split.broFee)} Bro).
                  </p>
                  {task.review && (
                    <div className="mt-3 rounded-xl border border-[#E6DFD3] bg-white p-3">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: task.review.rating }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]"
                            aria-hidden="true"
                          />
                        ))}
                        <span className="ml-1.5 text-xs font-semibold text-[#52525B]">
                          Recensione verificata · {task.review.createdAt}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#18181B]">“{task.review.comment}”</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
