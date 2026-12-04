import { useState } from 'react'
import { KeyRound, Loader2, Wrench, X } from 'lucide-react'
import { CATEGORIES, CATEGORY_MAP, CITIES, SIRACUSA_ZONES } from '../data/catalog'
import type { FeeConfig, TaskCategory, UrgencyLevel } from '../types'
import { CategoryIcon } from './CategoryIcon'
import { SplitFeeTicket } from './SplitFeeTicket'

export interface NewTaskPayload {
  title: string
  description: string
  category: TaskCategory
  city: string
  neighborhood: string
  fixedPrice: number
  estimatedHours: number
  urgency: UrgencyLevel
  preferredSlot: string
  toolsProvided: boolean
  isRecurringHost: boolean
}

interface PostTaskModalProps {
  feeConfig: FeeConfig
  defaultCity?: string
  defaultZone?: string
  onClose: () => void
  onCreateTask: (payload: NewTaskPayload) => Promise<void>
}

const POST_CITIES = CITIES.filter((c) => c !== 'Tutte le città')

export function PostTaskModal({
  feeConfig,
  defaultCity = 'Siracusa',
  defaultZone = 'Ortigia',
  onClose,
  onCreateTask,
}: PostTaskModalProps) {
  const [category, setCategory] = useState<TaskCategory>('casa_vacanza')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [city, setCity] = useState(POST_CITIES.includes(defaultCity) ? defaultCity : 'Siracusa')
  const [neighborhood, setNeighborhood] = useState(defaultZone || 'Ortigia')
  const [fixedPrice, setFixedPrice] = useState(CATEGORY_MAP.casa_vacanza.defaultPrice)
  const [estimatedHours, setEstimatedHours] = useState(2)
  const [urgency, setUrgency] = useState<UrgencyLevel>('entro_48h')
  const [preferredSlot, setPreferredSlot] = useState('Domani · 11:00 – 13:30')
  const [toolsProvided, setToolsProvided] = useState(true)
  const [isRecurringHost, setIsRecurringHost] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const activeCategoryMeta = CATEGORY_MAP[category]

  const handleCategoryChange = (next: TaskCategory) => {
    setCategory(next)
    setFixedPrice(CATEGORY_MAP[next].defaultPrice)
    if (next === 'casa_vacanza') {
      setIsRecurringHost(true)
      setToolsProvided(true)
    } else {
      setIsRecurringHost(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (title.trim().length < 6) {
      setError('Inserisci un titolo chiaro (almeno 6 caratteri).')
      return
    }
    if (description.trim().length < 15) {
      setError('Aggiungi una breve descrizione così i Bro sanno esattamente cosa fare.')
      return
    }
    if (fixedPrice < 15 || fixedPrice > 5000) {
      setError('Il prezzo fisso deve essere compreso tra € 15 e € 5.000.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      await onCreateTask({
        title: title.trim(),
        description: description.trim(),
        category,
        city,
        neighborhood: neighborhood.trim() || 'Centro',
        fixedPrice,
        estimatedHours,
        urgency,
        preferredSlot: preferredSlot.trim() || 'Da concordare',
        toolsProvided,
        isRecurringHost,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante la pubblicazione.')
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#18181B]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-task-title"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#E6DFD3] bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-[#FAF8F4] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E85D2A]">
              Pubblica su BROS · Bacheca reale
            </p>
            <h2 id="post-task-title" className="font-display text-xl font-bold text-[#18181B]">
              Di che mano hai bisogno?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi modulo"
            className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-white p-2 text-[#52525B] hover:bg-[#F3EFE7] hover:text-[#18181B]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2">
              1. Categoria del servizio
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CATEGORIES.map((cat) => {
                const selected = cat.id === category
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryChange(cat.id)}
                    className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-all ${
                      selected
                        ? 'border-[#E85D2A] bg-[#FFF1EB] text-[#18181B] shadow-xs'
                        : 'border-[#E6DFD3] bg-white text-[#52525B] hover:border-[#D4C9B8] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <CategoryIcon
                      category={cat.id}
                      className={`h-4 w-4 ${selected ? 'text-[#E85D2A]' : 'text-[#52525B]'}`}
                    />
                    <span className="text-xs font-bold leading-tight text-[#18181B]">
                      {cat.shortLabel}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="task-title" className="block text-xs font-bold text-[#18181B] mb-1">
                2. Titolo dell’annuncio
              </label>
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  setError('')
                }}
                placeholder={`Es. ${
                  category === 'casa_vacanza'
                    ? 'Pulizia bilocale Airbnb Ortigia + cambio biancheria'
                    : category === 'idraulica'
                      ? 'Sostituzione miscelatore lavello cucina'
                      : category === 'giardinaggio'
                        ? 'Taglio siepe e pulizia giardino Fontane Bianche'
                        : 'Montaggio armadio IKEA + fissaggio a muro'
                }`}
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#E85D2A] focus:outline-none focus:ring-2 focus:ring-[#E85D2A]/20"
              />
            </div>

            <div>
              <label htmlFor="task-desc" className="block text-xs font-bold text-[#18181B] mb-1">
                Dettagli utili per il Bro
              </label>
              <textarea
                id="task-desc"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value)
                  setError('')
                }}
                placeholder="Specifica piano, misure, parcheggio, se hai già i materiali o se il Bro deve portare attrezzi..."
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#E85D2A] focus:outline-none focus:ring-2 focus:ring-[#E85D2A]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="task-city" className="block text-xs font-bold text-[#18181B] mb-1">
                Città
              </label>
              <select
                id="task-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
              >
                {POST_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-hood" className="block text-xs font-bold text-[#18181B] mb-1">
                Zona / Quartiere
              </label>
              {city === 'Siracusa' ? (
                <select
                  id="task-hood"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                >
                  {SIRACUSA_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="task-hood"
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Quartiere o zona"
                  className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                />
              )}
            </div>

            <div>
              <label htmlFor="task-urgency" className="block text-xs font-bold text-[#18181B] mb-1">
                Urgenza
              </label>
              <select
                id="task-urgency"
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
              >
                <option value="oggi">Urgente oggi</option>
                <option value="entro_48h">Entro 48 ore</option>
                <option value="weekend">Questo weekend</option>
                <option value="flessibile">Data flessibile</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-slot" className="block text-xs font-bold text-[#18181B] mb-1">
                Fascia oraria preferita
              </label>
              <input
                id="task-slot"
                type="text"
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setToolsProvided((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                toolsProvided
                  ? 'border-[#15803D] bg-[#ECFDF3] text-[#15803D]'
                  : 'border-[#E6DFD3] bg-[#FAF8F4] text-[#52525B]'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              Attrezzi/prodotti già in casa: {toolsProvided ? 'Sì' : 'No'}
            </button>

            <button
              type="button"
              onClick={() => setIsRecurringHost((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                isRecurringHost
                  ? 'border-[#B45309] bg-[#FEF3C7] text-[#92400E]'
                  : 'border-[#E6DFD3] bg-[#FAF8F4] text-[#52525B]'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              Casa vacanza / Turnover ricorrente: {isRecurringHost ? 'Sì' : 'No'}
            </button>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label htmlFor="task-price" className="block text-xs font-bold text-[#18181B]">
                  3. Decidi il prezzo fisso del lavoro (€)
                </label>
                <p className="text-[11px] text-[#52525B]">
                  Fascia tipica a Siracusa per {activeCategoryMeta.label}: €{' '}
                  {activeCategoryMeta.suggestedRange[0]} – € {activeCategoryMeta.suggestedRange[1]}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#52525B]">Durata (ore):</span>
                <input
                  type="number"
                  min={0.5}
                  max={12}
                  step={0.5}
                  value={estimatedHours}
                  onChange={(e) => setEstimatedHours(Number(e.target.value) || 1)}
                  className="font-mono-num w-16 rounded-lg border border-[#D4C9B8] bg-white px-2 py-1 text-center text-xs font-bold text-[#18181B]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-36">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono-num text-base font-bold text-[#52525B]">
                  €
                </span>
                <input
                  id="task-price"
                  type="number"
                  min={15}
                  max={5000}
                  step={5}
                  value={fixedPrice}
                  onChange={(e) => setFixedPrice(Math.max(0, Number(e.target.value)))}
                  className="font-mono-num w-full rounded-xl border border-[#18181B] bg-white py-2 pl-8 pr-3 text-lg font-bold text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                />
              </div>

              {[40, 65, 85, 110, 150].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFixedPrice(preset)}
                  className={`font-mono-num cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                    fixedPrice === preset
                      ? 'border-[#18181B] bg-[#18181B] text-white'
                      : 'border-[#D4C9B8] bg-white text-[#18181B] hover:border-[#18181B]'
                  }`}
                >
                  € {preset}
                </button>
              ))}
            </div>

            <SplitFeeTicket
              basePrice={fixedPrice}
              feeConfig={feeConfig}
              activeRole="client"
              compact
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-white px-4 py-2.5 text-sm font-semibold text-[#52525B] hover:bg-[#F3EFE7]"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E85D2A] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#CF4B1B] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Pubblica annuncio ora
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
