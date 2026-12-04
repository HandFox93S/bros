import { useState } from 'react'
import { Loader2, LogIn, ShieldCheck, UserPlus, Wrench, X } from 'lucide-react'
import { CITIES, SIRACUSA_ZONES } from '../data/catalog'
import { api } from '../lib/api'
import type { AuthUser, UserRole } from '../types'

interface AuthModalProps {
  initialMode?: 'login' | 'register'
  promptMessage?: string
  onClose: () => void
  onAuthenticated: (user: AuthUser, message: string) => void
}

const REGISTER_CITIES = CITIES.filter((c) => c !== 'Tutte le città')

export function AuthModal({
  initialMode = 'register',
  promptMessage,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Form fields
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('both')
  const [city, setCity] = useState('Siracusa')
  const [neighborhood, setNeighborhood] = useState('Ortigia')
  const [specialty, setSpecialty] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'register') {
        const res = await api.register({
          name,
          email,
          phone,
          password,
          role,
          city,
          neighborhood,
          specialty,
        })
        onAuthenticated(res.user, `Benvenuto su BROS, ${res.user.name.split(' ')[0]}!`)
      } else {
        const res = await api.login(email, password)
        onAuthenticated(res.user, `Bentornato, ${res.user.name.split(' ')[0]}!`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Si è verificato un errore.')
    } finally {
      setLoading(false)
    }
  }

  const handleQuickPilot = async (profile: 'client' | 'bro') => {
    setError('')
    setLoading(true)
    try {
      const res = await api.demoLogin(profile)
      onAuthenticated(
        res.user,
        profile === 'client'
          ? `Accesso rapido come ${res.user.name} (Host Ortigia · Admin)`
          : `Accesso rapido come ${res.user.name} (Bro verificato Siracusa)`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore accesso rapido.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#18181B]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#E6DFD3] bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-[#FAF8F4] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E85D2A]">
              BROS Siracusa · Account reale su D1
            </p>
            <h2 id="auth-modal-title" className="font-display text-xl font-bold text-[#18181B]">
              {mode === 'register' ? 'Crea il tuo profilo gratuito' : 'Accedi al tuo account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi accesso"
            className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-white p-2 text-[#52525B] hover:bg-[#F3EFE7]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {promptMessage && (
            <div className="rounded-xl border border-[#FDBA74] bg-[#FFF1EB] px-3.5 py-2.5 text-xs font-semibold text-[#9A3412]">
              {promptMessage}
            </div>
          )}

          {/* Mode tabs */}
          <div className="grid grid-cols-2 rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError('')
              }}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                mode === 'register' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Registrati
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError('')
              }}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                mode === 'login' ? 'bg-[#18181B] text-white' : 'text-[#52525B]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Accedi
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-bold text-[#18181B] mb-1">
                    Nome e cognome
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Es. Simone Rossi"
                    className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-bold text-[#18181B] mb-1">
                    Come vuoi usare BROS?
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'client' as UserRole, label: 'Cerco aiuto' },
                      { id: 'bro' as UserRole, label: 'Faccio il Bro' },
                      { id: 'both' as UserRole, label: 'Entrambi' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRole(opt.id)}
                        className={`cursor-pointer rounded-xl border px-2 py-2 text-xs font-bold transition-colors ${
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
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-bold text-[#18181B] mb-1">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@email.it"
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-phone" className="block text-xs font-bold text-[#18181B] mb-1">
                  Numero WhatsApp / Telefono{' '}
                  <span className="font-normal text-[#71717A]">
                    (visibile solo dopo conferma Escrow)
                  </span>
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+39 333 123 4567"
                  className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-password" className="block text-xs font-bold text-[#18181B] mb-1">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Almeno 6 caratteri"
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
              />
            </div>

            {mode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="auth-city"
                      className="block text-xs font-bold text-[#18181B] mb-1"
                    >
                      Città
                    </label>
                    <select
                      id="auth-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2.5 text-sm text-[#18181B]"
                    >
                      {REGISTER_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="auth-zone"
                      className="block text-xs font-bold text-[#18181B] mb-1"
                    >
                      Zona / Quartiere
                    </label>
                    {city === 'Siracusa' ? (
                      <select
                        id="auth-zone"
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2.5 text-sm text-[#18181B]"
                      >
                        {SIRACUSA_ZONES.map((z) => (
                          <option key={z} value={z}>
                            {z}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="auth-zone"
                        type="text"
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        placeholder="Quartiere"
                        className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2.5 text-sm text-[#18181B]"
                      />
                    )}
                  </div>
                </div>

                {(role === 'bro' || role === 'both') && (
                  <div>
                    <label
                      htmlFor="auth-spec"
                      className="block text-xs font-bold text-[#18181B] mb-1"
                    >
                      Cosa sai fare meglio? (opzionale)
                    </label>
                    <input
                      id="auth-spec"
                      type="text"
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                      placeholder="Es. Montaggio mobili, pulizie case vacanza, giardinaggio..."
                      className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                    />
                  </div>
                )}
              </>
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
              disabled={loading}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E85D2A] px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#CF4B1B] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {mode === 'register' ? 'Crea account e inizia' : 'Accedi a BROS'}
            </button>
          </form>

          {/* Quick pilot test accounts */}
          <div className="border-t border-[#F0EAE0] pt-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-2">
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
              Accesso rapido account pilota Siracusa
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickPilot('client')}
                className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3 py-2 text-left transition-colors hover:border-[#E85D2A] disabled:opacity-50"
              >
                <p className="text-xs font-bold text-[#18181B]">Marco Rinaldi (Host Ortigia)</p>
                <p className="text-[11px] text-[#52525B]">Testa lato Cliente + Admin</p>
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleQuickPilot('bro')}
                className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-[#FAF8F4] px-3 py-2 text-left transition-colors hover:border-[#15803D] disabled:opacity-50"
              >
                <p className="flex items-center gap-1 text-xs font-bold text-[#18181B]">
                  <Wrench className="h-3 w-3 text-[#15803D]" aria-hidden="true" />
                  Luca Bianchi (Bro Siracusa)
                </p>
                <p className="text-[11px] text-[#52525B]">Testa lato Bro + Candidature</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
