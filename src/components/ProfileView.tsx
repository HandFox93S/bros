import { useState } from 'react'
import { BadgeCheck, Loader2, LogOut, Save, ShieldCheck, Star, Wrench } from 'lucide-react'
import { CITIES, SIRACUSA_ZONES } from '../data/catalog'
import { api } from '../lib/api'
import type { AuthUser, UserRole } from '../types'

interface ProfileViewProps {
  user: AuthUser
  onUpdated: (user: AuthUser) => void
  onLogout: () => void
}

const PROFILE_CITIES = CITIES.filter((c) => c !== 'Tutte le città')

export function ProfileView({ user, onUpdated, onLogout }: ProfileViewProps) {
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone)
  const [role, setRole] = useState<UserRole>(user.role)
  const [city, setCity] = useState(user.city)
  const [neighborhood, setNeighborhood] = useState(user.neighborhood)
  const [specialty, setSpecialty] = useState(user.specialty)
  const [bio, setBio] = useState(user.bio)
  const [zonesCovered, setZonesCovered] = useState(user.zonesCovered)
  const [fiscalType, setFiscalType] = useState<'occasionale' | 'piva'>(user.fiscalType)
  const [hasOwnTools, setHasOwnTools] = useState(user.hasOwnTools)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await api.updateProfile({
        name,
        phone,
        role,
        city,
        neighborhood,
        specialty,
        bio,
        fiscalType,
        hasOwnTools,
        zonesCovered,
      })
      onUpdated(res.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore salvataggio profilo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header card */}
      <div className="flex flex-col gap-4 rounded-3xl border border-[#E6DFD3] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-xl font-bold text-white"
            style={{ backgroundColor: user.avatarBg }}
          >
            {user.initials}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-extrabold text-[#18181B]">{user.name}</h1>
              {user.verified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-xs font-bold text-[#15803D]">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Profilo Verificato
                </span>
              ) : (
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#92400E]">
                  In attesa di verifica BROS
                </span>
              )}
            </div>
            <p className="text-xs text-[#52525B]">{user.email}</p>
            <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-[#52525B]">
              <span className="inline-flex items-center gap-1 text-[#B45309]">
                <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                {user.rating.toFixed(1)}
              </span>
              <span>{user.completedJobs} lavori completati</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#D4C9B8] bg-[#FAF8F4] px-4 py-2.5 text-xs font-bold text-[#18181B] hover:border-red-300 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Esci dall’account
        </button>
      </div>

      {/* Edit form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-[#E6DFD3] bg-white p-6"
      >
        <h2 className="font-display text-xl font-bold text-[#18181B]">Impostazioni profilo</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-bold text-[#18181B] mb-1">
              Nome e cognome
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B]"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block text-xs font-bold text-[#18181B] mb-1">
              Numero WhatsApp / Telefono
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+39 333 123 4567"
              className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B]"
            />
          </div>

          <div>
            <label htmlFor="prof-city" className="block text-xs font-bold text-[#18181B] mb-1">
              Città
            </label>
            <select
              id="prof-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B]"
            >
              {PROFILE_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prof-zone" className="block text-xs font-bold text-[#18181B] mb-1">
              Zona principale
            </label>
            {city === 'Siracusa' ? (
              <select
                id="prof-zone"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B]"
              >
                {SIRACUSA_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="prof-zone"
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B]"
              />
            )}
          </div>
        </div>

        <div>
          <span className="block text-xs font-bold text-[#18181B] mb-1.5">Modalità profilo</span>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'client' as UserRole, label: 'Solo Cliente' },
              { id: 'bro' as UserRole, label: 'Solo Bro' },
              { id: 'both' as UserRole, label: 'Cliente & Bro' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRole(opt.id)}
                className={`cursor-pointer rounded-xl border py-2.5 text-xs font-bold transition-colors ${
                  role === opt.id
                    ? 'border-[#E85D2A] bg-[#FFF1EB] text-[#C2410C]'
                    : 'border-[#E6DFD3] bg-[#FAF8F4] text-[#52525B]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {(role === 'bro' || role === 'both') && (
          <div className="space-y-4 rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#15803D]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Scheda pubblica Bro (visibile nella directory "Trova un Bro")
            </p>

            <div>
              <label htmlFor="prof-spec" className="block text-xs font-bold text-[#18181B] mb-1">
                Specialità principali
              </label>
              <input
                id="prof-spec"
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="Es. Pulizie case vacanza Ortigia, montaggio mobili, giardinaggio"
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2 text-sm text-[#18181B]"
              />
            </div>

            <div>
              <label htmlFor="prof-zones" className="block text-xs font-bold text-[#18181B] mb-1">
                Zone coperte
              </label>
              <input
                id="prof-zones"
                type="text"
                value={zonesCovered}
                onChange={(e) => setZonesCovered(e.target.value)}
                placeholder="Es. Ortigia, Borgata, Neapolis, Fontane Bianche"
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2 text-sm text-[#18181B]"
              />
            </div>

            <div>
              <label htmlFor="prof-bio" className="block text-xs font-bold text-[#18181B] mb-1">
                Presentazione breve
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Racconta la tua esperienza, attrezzatura e puntualità..."
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2 text-sm text-[#18181B]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setHasOwnTools((v) => !v)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  hasOwnTools
                    ? 'border-[#15803D] bg-[#ECFDF3] text-[#15803D]'
                    : 'border-[#D4C9B8] bg-white text-[#52525B]'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                Porto attrezzatura propria: {hasOwnTools ? 'Sì' : 'No'}
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFiscalType('occasionale')}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold ${
                    fiscalType === 'occasionale'
                      ? 'border-[#18181B] bg-[#18181B] text-white'
                      : 'border-[#D4C9B8] bg-white text-[#52525B]'
                  }`}
                >
                  Occasionale
                </button>
                <button
                  type="button"
                  onClick={() => setFiscalType('piva')}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold ${
                    fiscalType === 'piva'
                      ? 'border-[#18181B] bg-[#18181B] text-white'
                      : 'border-[#D4C9B8] bg-white text-[#52525B]'
                  }`}
                >
                  Partita IVA
                </button>
              </div>
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#E85D2A] px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-[#CF4B1B] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          Salva modifiche profilo
        </button>
      </form>
    </div>
  )
}
