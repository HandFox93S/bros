import { useCallback, useEffect, useState } from 'react'
import {
  BadgeCheck,
  Briefcase,
  Loader2,
  MapPin,
  Plus,
  Search,
  Star,
  UserPlus,
  Wrench,
} from 'lucide-react'
import { CITIES } from '../data/catalog'
import { api } from '../lib/api'
import type { AuthUser, BroDirectoryItem } from '../types'

interface BrosDirectoryViewProps {
  user: AuthUser | null
  onOpenPostModal: () => void
  onOpenRegisterBro: () => void
}

export function BrosDirectoryView({
  user,
  onOpenPostModal,
  onOpenRegisterBro,
}: BrosDirectoryViewProps) {
  const [bros, setBros] = useState<BroDirectoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [city, setCity] = useState('Tutte le città')
  const [query, setQuery] = useState('')

  const loadBros = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.listBros({ city, q: query })
      setBros(res.bros)
    } finally {
      setLoading(false)
    }
  }, [city, query])

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadBros()
    }, 120)
    return () => window.clearTimeout(t)
  }, [loadBros])

  return (
    <div className="space-y-6">
      {/* Header banner */}
      <section className="rounded-3xl border border-[#E6DFD3] bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
              Community verificata · Siracusa & provincia
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold text-[#18181B] sm:text-4xl">
              I Bro pronti a darti una mano
            </h1>
            <p className="mt-2 text-sm text-[#52525B] sm:text-base">
              Persone affidabili della tua zona con recensioni reali verificate. Pubblica il tuo
              annuncio a prezzo fisso e i Bro disponibili nella tua zona si candideranno in pochi
              minuti.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenPostModal}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#E85D2A] px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-[#CF4B1B]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Pubblica un lavoro
            </button>
            {!user && (
              <button
                type="button"
                onClick={onOpenRegisterBro}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4C9B8] bg-[#FAF8F4] px-4 py-2.5 text-sm font-bold text-[#18181B] hover:border-[#18181B]"
              >
                <UserPlus className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                Diventa un Bro
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca per zona o competenza: Ortigia, pulizie, IKEA, giardino, idraulica..."
              className="w-full rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] py-2.5 pl-10 pr-3 text-sm text-[#18181B] focus:border-[#E85D2A] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            aria-label="Filtra Bro per città"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3.5 py-2.5 text-xs font-bold text-[#18181B]"
          >
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-3xl border border-[#E6DFD3] bg-white p-12 text-sm text-[#52525B]">
          <Loader2 className="h-5 w-5 animate-spin text-[#E85D2A]" />
          Caricamento Bro disponibili...
        </div>
      ) : bros.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#D4C9B8] bg-white p-12 text-center">
          <p className="font-display text-lg font-bold text-[#18181B]">
            Nessun Bro trovato con questi filtri
          </p>
          <p className="mt-1 text-sm text-[#52525B]">
            Prova a cercare una parola diversa o pubblica comunque il tuo annuncio in bacheca.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {bros.map((bro) => (
            <article
              key={bro.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E6DFD3] bg-white p-5 transition-shadow hover:shadow-md"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white"
                    style={{ backgroundColor: bro.avatarBg }}
                  >
                    {bro.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="font-display text-base font-bold text-[#18181B] truncate">
                        {bro.name}
                      </h2>
                      {bro.verified && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          Verificato
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#E85D2A]">{bro.specialty}</p>
                    <div className="mt-1 flex items-center gap-3 text-xs text-[#52525B]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#B45309]">
                        <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        {bro.rating.toFixed(1)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                        {bro.completedJobs} lavori
                      </span>
                    </div>
                  </div>
                </div>

                <p className="mt-3.5 text-sm leading-relaxed text-[#52525B] line-clamp-3">
                  {bro.bio}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F4] px-2.5 py-1 font-semibold text-[#18181B] border border-[#E6DFD3]">
                    <MapPin className="h-3 w-3 text-[#E85D2A]" aria-hidden="true" />
                    {bro.zonesCovered}
                  </span>
                  {bro.hasOwnTools && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#ECFDF3] px-2.5 py-1 font-semibold text-[#15803D]">
                      <Wrench className="h-3 w-3" aria-hidden="true" />
                      Attrezzi propri
                    </span>
                  )}
                  <span className="rounded-lg bg-[#F3EFE7] px-2.5 py-1 font-semibold text-[#52525B]">
                    {bro.fiscalType === 'piva' ? 'P.IVA / Fattura' : 'Prestazione occasionale'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenPostModal}
                className="mt-4 w-full cursor-pointer rounded-xl border border-[#18181B] bg-[#FAF8F4] py-2.5 text-xs font-bold text-[#18181B] transition-colors hover:bg-[#18181B] hover:text-white"
              >
                Pubblica un lavoro nella sua zona
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
