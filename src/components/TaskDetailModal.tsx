import { useCallback, useEffect, useState } from 'react'
import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Wrench,
  X,
} from 'lucide-react'
import { CATEGORY_MAP, URGENCY_LABELS } from '../data/catalog'
import { api } from '../lib/api'
import type { AuthUser, FeeConfig, TaskDetail } from '../types'
import { calculateSplitFee, formatEur, formatEurCompact } from '../utils/fees'
import { CategoryIcon, getCategoryAccent } from './CategoryIcon'

interface TaskDetailModalProps {
  taskId: string
  user: AuthUser | null
  feeConfig: FeeConfig
  onClose: () => void
  onRequireAuth: (message: string) => void
  onTaskMutated: (toastMessage: string) => void
  onTaskDeleted: () => void
  onShareTask: (task: TaskDetail) => void
}

export function TaskDetailModal({
  taskId,
  user,
  feeConfig,
  onClose,
  onRequireAuth,
  onTaskMutated,
  onTaskDeleted,
  onShareTask,
}: TaskDetailModalProps) {
  const [task, setTask] = useState<TaskDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null)
  const [confirmBroId, setConfirmBroId] = useState<string | null>(null)
  const [acceptedTerms, setAcceptedTerms] = useState(true)

  const [applyNote, setApplyNote] = useState(
    'Ciao! Confermo la mia disponibilità al prezzo fisso indicato, porto tutto il necessario.',
  )
  const [applySlot, setApplySlot] = useState('')
  const [chatInput, setChatInput] = useState('')
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState(
    'Puntuale, preciso e super disponibile. Lavoro perfetto!',
  )

  const loadDetail = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true)
      try {
        const res = await api.getTask(taskId)
        setTask(res.task)
        setApplySlot((prev) => prev || res.task.preferredSlot)
        setError('')
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Impossibile caricare l’annuncio.')
        }
      } finally {
        if (!silent) setLoading(false)
      }
    },
    [taskId],
  )

  useEffect(() => {
    void loadDetail(false)
  }, [loadDetail])

  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadDetail(true)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [loadDetail])

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      onRequireAuth('Registrati o accedi come Bro per candidarti a questo lavoro.')
      return
    }
    if (!applyNote.trim()) return
    setActionLoading(true)
    setError('')
    try {
      await api.applyToTask(taskId, applyNote.trim(), applySlot.trim() || task?.preferredSlot || '')
      await loadDetail(true)
      onTaskMutated('Candidatura inviata al prezzo fisso!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore invio candidatura.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleWithdraw = async () => {
    setActionLoading(true)
    setError('')
    try {
      await api.withdrawApplication(taskId)
      await loadDetail(true)
      onTaskMutated('Candidatura ritirata.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore ritiro candidatura.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteTask = async () => {
    if (!window.confirm('Vuoi davvero chiudere e rimuovere questo annuncio dalla bacheca?')) return
    setActionLoading(true)
    try {
      await api.deleteTask(taskId)
      onTaskDeleted()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore chiusura annuncio.')
      setActionLoading(false)
    }
  }

  const handleConfirmAccept = async () => {
    if (!confirmBroId || !acceptedTerms) return
    setActionLoading(true)
    setError('')
    try {
      const res = await api.acceptBro(taskId, confirmBroId)
      setConfirmBroId(null)
      await loadDetail(true)
      onTaskMutated(`Bro confermato! Prenotazione protetta ${res.escrowRef} attiva.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore conferma Bro.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim()) return
    setActionLoading(true)
    setError('')
    try {
      await api.sendMessage(taskId, chatInput.trim())
      setChatInput('')
      await loadDetail(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore invio messaggio.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleMarkDone = async () => {
    setActionLoading(true)
    setError('')
    try {
      await api.markDone(taskId)
      await loadDetail(true)
      onTaskMutated('Lavoro segnato come completato! Il cliente può ora sbloccare il pagamento.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore aggiornamento stato.')
    } finally {
      setActionLoading(false)
    }
  }

  const handleRelease = async () => {
    setActionLoading(true)
    setError('')
    try {
      await api.releasePayment(taskId, reviewRating, reviewComment)
      await loadDetail(true)
      onTaskMutated('Lavoro completato e recensione pubblicata!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore sblocco pagamento.')
    } finally {
      setActionLoading(false)
    }
  }

  const isClientOwner = Boolean(user && task && task.clientId === user.id)
  const isAssignedBro = Boolean(user && task && task.assignedBroId === user.id)
  const isParticipant = isClientOwner || isAssignedBro
  const assignedApp = task?.applications.find((a) => a.bro.id === task.assignedBroId)
  const confirmingApp = task?.applications.find((a) => a.bro.id === confirmBroId)
  const counterpartPhone = isClientOwner ? assignedApp?.bro.phone : task?.clientPhone
  const counterpartName = isClientOwner ? assignedApp?.bro.name : task?.clientName
  const split = task ? calculateSplitFee(task.fixedPrice, feeConfig) : null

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
        {loading || !task || !split ? (
          <div className="flex flex-col items-center justify-center gap-3 p-14 text-center">
            {error ? (
              <>
                <p className="text-sm font-bold text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-xl bg-[#18181B] px-4 py-2 text-xs font-bold text-white"
                >
                  Chiudi
                </button>
              </>
            ) : (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-[#E85D2A]" />
                <p className="text-xs font-semibold text-[#52525B]">Caricamento annuncio...</p>
              </>
            )}
          </div>
        ) : (
          <>
            {/* Sticky modal header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E6DFD3] bg-[#FAF8F4] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${getCategoryAccent(
                      task.category,
                    )}`}
                  >
                    <CategoryIcon category={task.category} className="h-3.5 w-3.5" />
                    {CATEGORY_MAP[task.category].label}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-lg border px-2 py-1 text-[11px] font-semibold ${URGENCY_LABELS[task.urgency].tone}`}
                  >
                    {URGENCY_LABELS[task.urgency].label}
                  </span>
                  {task.isRecurringHost && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-2 py-1 text-[11px] font-semibold text-[#92400E]">
                      <KeyRound className="h-3 w-3" aria-hidden="true" />
                      Casa vacanza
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

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onShareTask(task)}
                  title="Condividi su WhatsApp o Facebook"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E6DFD3] bg-white px-3 py-2 text-xs font-bold text-[#18181B] transition-colors hover:border-[#E85D2A] hover:text-[#E85D2A]"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Condividi</span>
                </button>
                {isClientOwner && task.status === 'open' && (
                  <button
                    type="button"
                    onClick={handleDeleteTask}
                    disabled={actionLoading}
                    title="Chiudi e rimuovi annuncio"
                    aria-label="Chiudi e rimuovi annuncio"
                    className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-white p-2 text-[#52525B] transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Chiudi dettaglio annuncio"
                  className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-white p-2 text-[#52525B] transition-colors hover:bg-[#F3EFE7] hover:text-[#18181B]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
                >
                  {error}
                </p>
              )}

              {/* Photo gallery */}
              {task.photos.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {task.photos.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxPhoto(src)}
                      className="group relative aspect-4/3 cursor-pointer overflow-hidden rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4]"
                    >
                      <img
                        src={src}
                        alt={`Foto ${idx + 1} di ${task.title}`}
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              )}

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
                    <CalendarClock
                      className="h-3.5 w-3.5 shrink-0 text-[#52525B]"
                      aria-hidden="true"
                    />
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
                        {isClientOwner ? `${task.clientName} (Tu)` : task.clientName}
                        {task.clientVerified && (
                          <BadgeCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                        )}
                      </p>
                      <p className="text-xs text-[#52525B]">
                        Pubblicato {task.createdAt} · Contatto privato fino alla conferma
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num rounded-xl bg-[#FAF8F4] px-3 py-1.5 text-base font-bold text-[#18181B] border border-[#E6DFD3]">
                    {formatEurCompact(task.fixedPrice)}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#27272A]">{task.description}</p>
              </div>

              {/* ======================== CASE 1: TASK OPEN ======================== */}
              {task.status === 'open' && (
                <>
                  {/* Confirm Escrow Checkout Box when Client picks a Bro */}
                  {isClientOwner && confirmingApp && (
                    <div className="rounded-2xl border-2 border-[#E85D2A] bg-[#FFF1EB]/70 p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-[#18181B]">
                          Conferma incarico con {confirmingApp.bro.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setConfirmBroId(null)}
                          className="cursor-pointer text-xs font-semibold text-[#52525B] hover:text-[#18181B]"
                        >
                          Annulla
                        </button>
                      </div>
                      <div className="rounded-xl border border-[#E6DFD3] bg-white p-3.5 text-xs space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-[#52525B]">Compenso fisso concordato</span>
                          <strong className="font-mono-num">{formatEur(split.basePrice)}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#52525B]">Costi di servizio</span>
                          <strong className="font-mono-num">
                            {formatEur(split.clientFee)}
                          </strong>
                        </div>
                        <div className="flex justify-between border-t border-[#F0EAE0] pt-1.5 text-sm font-bold">
                          <span>Totale prenotazione protetta</span>
                          <span className="font-mono-num">{formatEur(split.clientTotal)}</span>
                        </div>
                      </div>
                      <label className="flex cursor-pointer items-start gap-2 text-xs text-[#52525B]">
                        <input
                          type="checkbox"
                          checked={acceptedTerms}
                          onChange={(e) => setAcceptedTerms(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded accent-[#E85D2A]"
                        />
                        <span>
                          Confermo l’incarico a prezzo fisso: si attiveranno subito il codice
                          prenotazione BROS, la chat diretta e lo sblocco del numero WhatsApp.
                        </span>
                      </label>
                      <button
                        type="button"
                        disabled={!acceptedTerms || actionLoading}
                        onClick={handleConfirmAccept}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E85D2A] px-4 py-3 text-sm font-bold text-white hover:bg-[#CF4B1B] disabled:opacity-60"
                      >
                        {actionLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Lock className="h-4 w-4" aria-hidden="true" />
                        )}
                        Conferma Bro & Attiva protezione ({formatEur(split.clientTotal)})
                      </button>
                    </div>
                  )}

                  {/* Non-owner view: Bro Journey with KYC verification gate */}
                  {!isClientOwner && (
                    <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3]/60 p-5">
                      {!user ? (
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-display text-base font-bold text-[#18181B]">
                              Vuoi svolgere questo lavoro?
                            </p>
                            <p className="text-xs text-[#52525B]">
                              Registrati come Bro (Persona o Azienda) con Carta d’Identità per
                              candidarti. Compenso netto:{' '}
                              <strong className="font-mono-num text-[#15803D]">
                                {formatEur(split.broNetPayout)}
                              </strong>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onRequireAuth(
                                'Registrati come Bro e carica la tua Carta d’Identità per candidarti ai lavori.',
                              )
                            }
                            className="shrink-0 cursor-pointer rounded-xl bg-[#15803D] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#166534]"
                          >
                            Diventa un Bro →
                          </button>
                        </div>
                      ) : user.role !== 'bro' && !user.isAdmin ? (
                        <p className="text-xs font-medium text-[#52525B]">
                          Stai navigando con un <strong>account Cliente</strong>. Per candidarti ai
                          lavori in bacheca serve un account Bro verificato con Carta d’Identità.
                        </p>
                      ) : user.verificationStatus !== 'approved' && !user.isAdmin ? (
                        <div>
                          <p className="font-display text-sm font-bold text-[#92400E]">
                            {user.verificationStatus === 'rejected'
                              ? 'Verifica Carta d’Identità da ripetere'
                              : 'Verifica Carta d’Identità in corso'}
                          </p>
                          <p className="mt-1 text-xs text-[#52525B]">
                            {user.verificationStatus === 'rejected'
                              ? 'Vai nel tuo Profilo per ricaricare una foto nitida della Carta d’Identità.'
                              : 'Appena il team BROS approva la tua Carta d’Identità potrai candidarti subito agli annunci.'}
                          </p>
                        </div>
                      ) : task.viewerHasApplied ? (
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
                            <div>
                              <p className="font-display text-base font-bold text-[#18181B]">
                                Candidatura inviata!
                              </p>
                              <p className="text-xs text-[#52525B]">
                                Appena {task.clientName} ti conferma, riceverai notifica e si
                                sbloccheranno chat diretta e WhatsApp (netto{' '}
                                <strong className="font-mono-num text-[#15803D]">
                                  {formatEur(split.broNetPayout)}
                                </strong>
                                ).
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={handleWithdraw}
                            className="shrink-0 cursor-pointer rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2 text-xs font-bold text-[#52525B] hover:border-red-300 hover:text-red-700"
                          >
                            Ritira candidatura
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleApply} className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-display text-base font-bold text-[#18181B]">
                              Candidati come Bro
                            </h3>
                            <span className="font-mono-num rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#15803D] border border-[#BBF7D0]">
                              Compenso netto: {formatEur(split.broNetPayout)}
                            </span>
                          </div>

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
                                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#15803D] focus:outline-none"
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
                                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B] focus:border-[#15803D] focus:outline-none"
                              />
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={actionLoading}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#166534] disabled:opacity-60"
                          >
                            {actionLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            )}
                            Invia candidatura ({formatEur(split.broNetPayout)} netti)
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {/* Applications list */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#18181B]">
                        Bro candidati ({task.applications.length})
                      </h3>
                      {isClientOwner && (
                        <button
                          type="button"
                          onClick={() => onShareTask(task)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6DFD3] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#18181B] hover:border-[#E85D2A] hover:text-[#E85D2A]"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Condividi su WhatsApp / Facebook
                        </button>
                      )}
                    </div>

                    {task.applications.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-[#D4C9B8] bg-[#FAF8F4] p-6 text-center">
                        <p className="text-sm font-semibold text-[#18181B]">
                          Nessuna candidatura ricevuta ancora
                        </p>
                        <p className="mt-1 text-xs text-[#52525B]">
                          Condividi il link di questo annuncio su WhatsApp o nei gruppi di{' '}
                          {task.city} per ricevere candidature ordinate e con recensioni!
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {task.applications.map((app) => (
                          <div
                            key={app.id}
                            className="rounded-2xl border border-[#E6DFD3] bg-white p-4"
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
                                        Verificato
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
                                    {app.bro.specialty} ·{' '}
                                    {app.bro.broType === 'azienda'
                                      ? 'Azienda / Installatore'
                                      : 'Persona'}
                                  </p>
                                  <p className="mt-2 rounded-xl bg-[#FAF8F4] px-3 py-2 text-sm text-[#27272A]">
                                    “{app.message}”
                                  </p>
                                  <p className="mt-1.5 text-[11px] font-medium text-[#52525B]">
                                    Disponibilità: <strong>{app.availabilitySlot}</strong> ·{' '}
                                    {app.createdAt}
                                  </p>
                                </div>
                              </div>

                              {isClientOwner && (
                                <button
                                  type="button"
                                  disabled={actionLoading}
                                  onClick={() => setConfirmBroId(app.bro.id)}
                                  className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E85D2A] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#CF4B1B] disabled:opacity-60"
                                >
                                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                  Scegli questo Bro
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* ======================== CASE 2: ASSIGNED / AWAITING RELEASE ======================== */}
              {(task.status === 'assigned' || task.status === 'awaiting_release') && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#15803D] text-white">
                          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="font-display text-base font-bold text-[#14532D]">
                            {task.status === 'awaiting_release'
                              ? 'Lavoro terminato — pronto per la conferma finale'
                              : `Prenotazione protetta ${task.escrowRef ?? ''} (${formatEur(split.clientTotal)})`}
                          </p>
                          <p className="text-xs text-[#166534]">
                            Bro assegnato:{' '}
                            <strong>{assignedApp?.bro.name ?? 'Bro verificato'}</strong> · Netto Bro
                            garantito:{' '}
                            <strong className="font-mono-num">
                              {formatEur(split.broNetPayout)}
                            </strong>
                          </p>
                        </div>
                      </div>

                      {isAssignedBro && task.status === 'assigned' && (
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={handleMarkDone}
                          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Segna lavoro terminato
                        </button>
                      )}
                    </div>

                    {isParticipant && counterpartPhone && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#86EFAC] bg-white px-3.5 py-2.5 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#18181B]">
                          <Phone className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                          Contatto sbloccato ({counterpartName}):{' '}
                          <strong className="font-mono-num">{counterpartPhone}</strong>
                        </span>
                        <a
                          href={`https://wa.me/${counterpartPhone.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-[#15803D] hover:underline"
                        >
                          Apri WhatsApp →
                        </a>
                      </div>
                    )}
                  </div>

                  {isParticipant ? (
                    <div className="rounded-2xl border border-[#E6DFD3] bg-white overflow-hidden">
                      <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-[#FAF8F4] px-4 py-2.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#18181B]">
                          <MessageSquare className="h-3.5 w-3.5 text-[#E85D2A]" aria-hidden="true" />
                          Chat diretta BROS
                        </span>
                        <span className="text-[11px] text-[#52525B]">Protetta e salvata</span>
                      </div>

                      <div className="max-h-52 space-y-2.5 overflow-y-auto p-4 bg-[#FAF8F4]/40">
                        {task.messages.length === 0 ? (
                          <p className="text-center text-xs text-[#71717A] py-3">
                            Coordinate qui citofono, orario di arrivo e dettagli finali.
                          </p>
                        ) : (
                          task.messages.map((msg) => {
                            const isSelf = msg.senderId === user?.id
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
                        onSubmit={handleSendChat}
                        className="flex items-center gap-2 border-t border-[#E6DFD3] bg-white p-3"
                      >
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder="Scrivi un messaggio..."
                          className="flex-1 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#18181B] focus:border-[#E85D2A] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={actionLoading}
                          aria-label="Invia messaggio"
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#18181B] px-4 py-2 text-xs font-bold text-white hover:bg-[#27272A] disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          Invia
                        </button>
                      </form>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4 text-xs text-[#52525B]">
                      Questo lavoro è già stato assegnato. Chat e contatti sono riservati alle parti
                      coinvolte.
                    </div>
                  )}

                  {isClientOwner && (
                    <div className="rounded-2xl border border-[#FDBA74] bg-[#FFF1EB]/60 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-base font-bold text-[#18181B]">
                          Conferma lavoro & Sblocca pagamento al Bro
                        </h4>
                        <Sparkles className="h-4 w-4 text-[#E85D2A]" aria-hidden="true" />
                      </div>
                      <p className="text-xs text-[#52525B]">
                        Confermando il completamento, BROS registra il rilascio di{' '}
                        <strong className="font-mono-num text-[#15803D]">
                          {formatEur(split.broNetPayout)}
                        </strong>{' '}
                        al Bro e pubblica la tua recensione verificata.
                      </p>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-[#18181B] mr-1">
                          Valutazione:
                        </span>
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
                        disabled={actionLoading}
                        onClick={handleRelease}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E85D2A] px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#CF4B1B] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Conferma lavoro & Sblocca {formatEur(split.broNetPayout)}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ======================== CASE 3: COMPLETED ======================== */}
              {task.status === 'completed' && (
                <div className="rounded-2xl border border-[#D4C9B8] bg-[#FAF8F4] p-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#15803D]" />
                    <div className="flex-1">
                      <h3 className="font-display text-lg font-bold text-[#18181B]">
                        Lavoro completato!
                      </h3>
                      <p className="mt-1 text-xs text-[#52525B]">
                        Rif. <strong>{task.escrowRef ?? 'BROS'}</strong> · Netto Bro:{' '}
                        <strong className="font-mono-num text-[#15803D]">
                          {formatEur(split.broNetPayout)}
                        </strong>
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
          </>
        )}
      </div>

      {/* Lightbox for full-size photo inspection */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <img
            src={lightboxPhoto}
            alt="Foto ingrandita"
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  )
}
