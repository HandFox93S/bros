import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  CreditCard,
  Loader2,
  LogIn,
  ShieldCheck,
  User,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react'
import { SIRACUSA_ZONES } from '../data/catalog'
import { api } from '../lib/api'
import type { AuthUser, BroType } from '../types'
import { compressImageFile } from '../utils/image'

export type AuthModalInitialView = 'login' | 'choose' | 'register_client' | 'register_bro'

interface AuthModalProps {
  initialView?: AuthModalInitialView
  promptMessage?: string
  onClose: () => void
  onAuthenticated: (user: AuthUser, message: string) => void
}

export function AuthModal({
  initialView = 'choose',
  promptMessage,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [view, setView] = useState<AuthModalInitialView>(initialView)
  const [broStep, setBroStep] = useState<1 | 2>(1)
  const [loading, setLoading] = useState(false)
  const [uploadingDoc, setUploadingDoc] = useState<'front' | 'back' | null>(null)
  const [error, setError] = useState('')

  // Shared credentials
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [neighborhood, setNeighborhood] = useState('Ortigia')

  // Bro-only fields
  const [broType, setBroType] = useState<BroType>('persona')
  const [companyName, setCompanyName] = useState('')
  const [vatNumber, setVatNumber] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [bio, setBio] = useState('')
  const [confirmOwnTools, setConfirmOwnTools] = useState(false)
  const [idFront, setIdFront] = useState('')
  const [idBack, setIdBack] = useState('')

  const handleDocUpload = async (side: 'front' | 'back', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingDoc(side)
    setError('')
    try {
      const compressed = await compressImageFile(file)
      if (side === 'front') setIdFront(compressed)
      else setIdBack(compressed)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore caricamento documento.')
    } finally {
      setUploadingDoc(null)
      e.target.value = ''
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.login(email, password)
      onAuthenticated(res.user, `Bentornato, ${res.user.name.split(' ')[0]}!`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore di accesso.')
    } finally {
      setLoading(false)
    }
  }

  const handleClientRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.registerClient({
        name,
        email,
        phone,
        password,
        neighborhood,
      })
      onAuthenticated(res.user, `Account Cliente creato! Benvenuto su BROS, ${res.user.name.split(' ')[0]}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore registrazione.')
    } finally {
      setLoading(false)
    }
  }

  const handleBroStep1Next = () => {
    setError('')
    if (broType === 'azienda') {
      if (companyName.trim().length < 2) {
        setError('Inserisci la Ragione Sociale della tua azienda.')
        return
      }
      if (vatNumber.trim().length < 8) {
        setError('Inserisci la Partita IVA della tua azienda.')
        return
      }
    }
    if (specialty.trim().length < 3) {
      setError('Indica i servizi principali che offri (es. montaggio mobili, pulizie, impianti).')
      return
    }
    if (!confirmOwnTools) {
      setError('Per registrarti come Bro è obbligatorio disporre di attrezzatura propria.')
      return
    }
    setBroStep(2)
  }

  const handleBroRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!idFront) {
      setError('Carica la foto del fronte della tua Carta d’Identità per completare la richiesta.')
      return
    }
    setLoading(true)
    try {
      const res = await api.registerBro({
        name,
        email,
        phone,
        password,
        neighborhood,
        broType,
        companyName: broType === 'azienda' ? companyName : '',
        vatNumber: broType === 'azienda' ? vatNumber : '',
        specialty,
        bio,
        hasOwnTools: true,
        idDocumentFront: idFront,
        idDocumentBack: idBack || undefined,
      })
      onAuthenticated(
        res.user,
        'Profilo Bro inviato! Verificheremo la tua Carta d’Identità a breve.',
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore registrazione Bro.')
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
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#E6DFD3] bg-white shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6DFD3] bg-[#FAF8F4] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            {view !== 'choose' && view !== 'login' && (
              <button
                type="button"
                onClick={() => {
                  if (view === 'register_bro' && broStep === 2) {
                    setBroStep(1)
                  } else {
                    setView('choose')
                  }
                  setError('')
                }}
                aria-label="Indietro"
                className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-white p-1.5 text-[#52525B] hover:text-[#18181B]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#E85D2A]">
                {view === 'login'
                  ? 'Accesso BROS'
                  : view === 'register_client'
                    ? 'Registrazione Cliente · Siracusa'
                    : view === 'register_bro'
                      ? `Diventa un Bro · Step ${broStep} di 2`
                      : 'Benvenuto su BROS'}
              </p>
              <h2 id="auth-modal-title" className="font-display text-xl font-bold text-[#18181B]">
                {view === 'login'
                  ? 'Accedi al tuo account'
                  : view === 'register_client'
                    ? 'Crea account per pubblicare lavori'
                    : view === 'register_bro'
                      ? broStep === 1
                        ? 'Scegli il tuo profilo Bro'
                        : 'Dati & Verifica Carta d’Identità'
                      : 'Come vuoi usare BROS?'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="cursor-pointer rounded-xl border border-[#E6DFD3] bg-white p-2 text-[#52525B] hover:bg-[#F3EFE7]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {promptMessage && (
            <div className="rounded-xl border border-[#FDBA74] bg-[#FFF1EB] px-3.5 py-2.5 text-xs font-semibold text-[#9A3412]">
              {promptMessage}
            </div>
          )}

          {/* VIEW 1: CHOOSE DISTINCT PATH */}
          {view === 'choose' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setView('register_client')
                    setError('')
                  }}
                  className="group flex cursor-pointer flex-col justify-between rounded-2xl border-2 border-[#E6DFD3] bg-white p-5 text-left transition-all hover:border-[#E85D2A] hover:bg-[#FFF1EB]/35"
                >
                  <div>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF1EB] text-[#E85D2A]">
                      <UserPlus className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-3 font-display text-lg font-bold text-[#18181B]">
                      Cerco una mano
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                      Account <strong>Cliente</strong>: registra i tuoi dati in 20 secondi,
                      pubblica annunci e scegli tra Bro verificati.
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#E85D2A]">
                    Registrati come Cliente <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setView('register_bro')
                    setBroStep(1)
                    setError('')
                  }}
                  className="group flex cursor-pointer flex-col justify-between rounded-2xl border-2 border-[#E6DFD3] bg-white p-5 text-left transition-all hover:border-[#15803D] hover:bg-[#ECFDF3]/35"
                >
                  <div>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ECFDF3] text-[#15803D]">
                      <Wrench className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-3 font-display text-lg font-bold text-[#18181B]">
                      Voglio lavorare (Bro)
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                      Per <strong>Bro</strong> (privati che danno una mano) o{' '}
                      <strong>aziende/installatori</strong>. Richiede verifica con{' '}
                      <strong>Carta d’Identità</strong> per la sicurezza della community.
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#15803D]">
                    Registrati come Bro <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>

              <div className="border-t border-[#F0EAE0] pt-4 text-center">
                <p className="text-xs text-[#52525B]">
                  Hai già un account BROS?{' '}
                  <button
                    type="button"
                    onClick={() => setView('login')}
                    className="cursor-pointer font-bold text-[#E85D2A] hover:underline"
                  >
                    Accedi qui
                  </button>
                </p>
              </div>
            </div>
          )}

          {/* VIEW 2: LOGIN */}
          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label htmlFor="login-email" className="block text-xs font-bold text-[#18181B] mb-1">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@email.it"
                  className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="login-pass" className="block text-xs font-bold text-[#18181B] mb-1">
                  Password
                </label>
                <input
                  id="login-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="La tua password"
                  className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                />
              </div>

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
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#18181B] px-4 py-3 text-sm font-bold text-white hover:bg-[#27272A] disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                Accedi
              </button>

              <div className="border-t border-[#F0EAE0] pt-4 text-center">
                <p className="text-xs text-[#52525B]">
                  Nuovo su BROS?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setView('choose')
                      setError('')
                    }}
                    className="cursor-pointer font-bold text-[#E85D2A] hover:underline"
                  >
                    Registrati come Cliente o Bro
                  </button>
                </p>
              </div>
            </form>
          )}

          {/* VIEW 3: CLIENT REGISTRATION (FAST & SEPARATE) */}
          {view === 'register_client' && (
            <form onSubmit={handleClientRegister} className="space-y-3">
              <div>
                <label htmlFor="cl-name" className="block text-xs font-bold text-[#18181B] mb-1">
                  Nome e cognome
                </label>
                <input
                  id="cl-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Es. Marco Rinaldi"
                  className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="cl-email" className="block text-xs font-bold text-[#18181B] mb-1">
                    Email
                  </label>
                  <input
                    id="cl-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nome@email.it"
                    className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cl-phone" className="block text-xs font-bold text-[#18181B] mb-1">
                    Telefono
                  </label>
                  <input
                    id="cl-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+39 333 123 4567"
                    className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="cl-zone" className="block text-xs font-bold text-[#18181B] mb-1">
                    Zona di Siracusa
                  </label>
                  <select
                    id="cl-zone"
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
                </div>
                <div>
                  <label htmlFor="cl-pass" className="block text-xs font-bold text-[#18181B] mb-1">
                    Password
                  </label>
                  <input
                    id="cl-pass"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Almeno 6 caratteri"
                    className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] focus:border-[#E85D2A] focus:outline-none"
                  />
                </div>
              </div>

              <p className="flex items-center gap-1.5 text-[11px] text-[#15803D]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Il tuo numero resta privato e si sblocca solo al Bro che confermi tu.
              </p>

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
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#E85D2A] px-4 py-3 text-sm font-bold text-white hover:bg-[#CF4B1B] disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Crea account Cliente
              </button>
            </form>
          )}

          {/* VIEW 4: BRO REGISTRATION (2 TYPES + ID CARD KYC) */}
          {view === 'register_bro' && broStep === 1 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#52525B] mb-2">
                  Come ti registri?
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setBroType('persona')}
                    className={`cursor-pointer rounded-2xl border-2 p-4 text-left transition-all ${
                      broType === 'persona'
                        ? 'border-[#15803D] bg-[#ECFDF3]/60'
                        : 'border-[#E6DFD3] bg-white hover:border-[#D4C9B8]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                      <span className="font-display text-sm font-bold text-[#18181B]">
                        Bro
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#52525B]">
                      Dai una mano su montaggi, pulizie, giardini, traslochi e piccoli lavoretti.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroType('azienda')}
                    className={`cursor-pointer rounded-2xl border-2 p-4 text-left transition-all ${
                      broType === 'azienda'
                        ? 'border-[#15803D] bg-[#ECFDF3]/60'
                        : 'border-[#E6DFD3] bg-white hover:border-[#D4C9B8]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                      <span className="font-display text-sm font-bold text-[#18181B]">
                        Azienda / Installatore
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#52525B]">
                      Ditta individuale o società con Partita IVA per installazioni, impianti e
                      servizi professionali.
                    </p>
                  </button>
                </div>
              </div>

              {broType === 'azienda' && (
                <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="bro-company"
                      className="block text-xs font-bold text-[#18181B] mb-1"
                    >
                      Ragione Sociale
                    </label>
                    <input
                      id="bro-company"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Es. Impianti Siracusa S.r.l."
                      className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B]"
                    />
                  </div>
                  <div>
                    <label htmlFor="bro-vat" className="block text-xs font-bold text-[#18181B] mb-1">
                      Partita IVA
                    </label>
                    <input
                      id="bro-vat"
                      type="text"
                      value={vatNumber}
                      onChange={(e) => setVatNumber(e.target.value)}
                      placeholder="Es. IT01234567890"
                      className="font-mono-num w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="bro-spec" className="block text-xs font-bold text-[#18181B] mb-1">
                  Di cosa ti occupi? (visibile sui tuoi annunci)
                </label>
                <input
                  id="bro-spec"
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder={
                    broType === 'azienda'
                      ? 'Es. Installazione climatizzatori, idraulica, pulizie professionali...'
                      : 'Es. Montaggio mobili IKEA, giardinaggio, pulizie casa vacanza...'
                  }
                  className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B]"
                />
              </div>

              <div>
                <label htmlFor="bro-bio" className="block text-xs font-bold text-[#18181B] mb-1">
                  Breve presentazione (opzionale)
                </label>
                <textarea
                  id="bro-bio"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Esperienza, attrezzatura a disposizione, puntualità..."
                  className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2 text-sm text-[#18181B]"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#ECFDF3]/60 px-3.5 py-3 text-xs text-[#18181B]">
                <input
                  type="checkbox"
                  checked={confirmOwnTools}
                  onChange={(e) => setConfirmOwnTools(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#15803D]"
                />
                <span>
                  <strong className="inline-flex items-center gap-1 text-[#15803D]">
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    Requisito obbligatorio:
                  </strong>{' '}
                  confermo di disporre dei miei attrezzi per svolgere i lavori che offro.
                </span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleBroStep1Next}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white hover:bg-[#166534]"
              >
                Continua · Verifica Carta d’Identità
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {view === 'register_bro' && broStep === 2 && (
            <form onSubmit={handleBroRegister} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="bro-name" className="block text-xs font-bold text-[#18181B] mb-1">
                    {broType === 'azienda' ? 'Nome referente' : 'Nome e cognome'}
                  </label>
                  <input
                    id="bro-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Es. Luca Bianchi"
                    className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B]"
                  />
                </div>
                <div>
                  <label htmlFor="bro-phone" className="block text-xs font-bold text-[#18181B] mb-1">
                    Telefono
                  </label>
                  <input
                    id="bro-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+39 340 123 4567"
                    className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B]"
                  />
                </div>
                <div>
                  <label htmlFor="bro-email" className="block text-xs font-bold text-[#18181B] mb-1">
                    Email (per notifiche nuovi lavori)
                  </label>
                  <input
                    id="bro-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="luca@email.it"
                    className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B]"
                  />
                </div>
                <div>
                  <label htmlFor="bro-pass" className="block text-xs font-bold text-[#18181B] mb-1">
                    Password
                  </label>
                  <input
                    id="bro-pass"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Almeno 6 caratteri"
                    className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B]"
                  />
                </div>
              </div>

              {/* Mandatory ID Card Upload */}
              <div className="space-y-2.5 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF3]/55 p-4">
                <div className="flex items-start gap-2">
                  <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold text-[#14532D]">
                      Verifica identità con Carta d’Identità (obbligatoria)
                    </p>
                    <p className="text-[11px] text-[#166534]">
                      Il documento viene controllato solo dal team BROS per approvare il tuo profilo
                      e non sarà mai mostrato ad altri utenti.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="relative flex h-24 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-[#86EFAC] bg-white text-center text-xs font-semibold text-[#15803D] hover:border-[#15803D]">
                    {idFront ? (
                      <>
                        <img
                          src={idFront}
                          alt="Fronte Carta d'Identità"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1 rounded bg-[#15803D]/90 px-2 py-0.5 text-[10px] font-bold text-white">
                          Fronte caricato ✓
                        </span>
                      </>
                    ) : uploadingDoc === 'front' ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        <Camera className="h-5 w-5" aria-hidden="true" />
                        <span>Fronte CI *</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDocUpload('front', e)}
                      className="hidden"
                    />
                  </label>

                  <label className="relative flex h-24 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-[#D4C9B8] bg-white text-center text-xs font-semibold text-[#52525B] hover:border-[#15803D] hover:text-[#15803D]">
                    {idBack ? (
                      <>
                        <img
                          src={idBack}
                          alt="Retro Carta d'Identità"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1 rounded bg-[#15803D]/90 px-2 py-0.5 text-[10px] font-bold text-white">
                          Retro caricato ✓
                        </span>
                      </>
                    ) : uploadingDoc === 'back' ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        <Camera className="h-5 w-5" aria-hidden="true" />
                        <span>Retro CI (opz.)</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleDocUpload('back', e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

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
                disabled={loading || uploadingDoc !== null}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-sm font-bold text-white hover:bg-[#166534] disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                )}
                Invia richiesta & Carta d’Identità
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
