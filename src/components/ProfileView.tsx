import { useState } from 'react'
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  Camera,
  Clock,
  CreditCard,
  Loader2,
  LogOut,
  Save,
  Star,
  User,
  Wrench,
} from 'lucide-react'
import { SIRACUSA_ZONES } from '../data/catalog'
import { api } from '../lib/api'
import type { AuthUser } from '../types'
import { compressImageFile } from '../utils/image'

interface ProfileViewProps {
  user: AuthUser
  onUpdated: (user: AuthUser, msg: string) => void
  onLogout: () => void
}

export function ProfileView({ user, onUpdated, onLogout }: ProfileViewProps) {
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone)
  const [neighborhood, setNeighborhood] = useState(user.neighborhood)
  const [specialty, setSpecialty] = useState(user.specialty)
  const [bio, setBio] = useState(user.bio)
  const [companyName, setCompanyName] = useState(user.companyName)
  const [vatNumber, setVatNumber] = useState(user.vatNumber)
  const [hasOwnTools, setHasOwnTools] = useState(user.hasOwnTools)

  // KYC re-upload state for Bros
  const [newIdFront, setNewIdFront] = useState('')
  const [newIdBack, setNewIdBack] = useState('')
  const [uploadingDoc, setUploadingDoc] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isBro = user.role === 'bro'

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await api.updateProfile({
        name,
        phone,
        neighborhood,
        specialty: isBro ? specialty : undefined,
        bio: isBro ? bio : undefined,
        hasOwnTools: isBro ? hasOwnTools : undefined,
        companyName: isBro && user.broType === 'azienda' ? companyName : undefined,
        vatNumber: isBro && user.broType === 'azienda' ? vatNumber : undefined,
      })
      onUpdated(res.user, 'Profilo aggiornato!')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore salvataggio profilo.')
    } finally {
      setSaving(false)
    }
  }

  const handleUploadFile = async (side: 'front' | 'back', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingDoc(true)
    setError('')
    try {
      const dataUrl = await compressImageFile(file)
      if (side === 'front') setNewIdFront(dataUrl)
      else setNewIdBack(dataUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore caricamento foto.')
    } finally {
      setUploadingDoc(false)
      e.target.value = ''
    }
  }

  const handleResubmitKyc = async () => {
    if (!newIdFront) return
    setSaving(true)
    setError('')
    try {
      const res = await api.resubmitKyc(newIdFront, newIdBack || undefined)
      setNewIdFront('')
      setNewIdBack('')
      onUpdated(res.user, 'Carta d’Identità inviata! Il team BROS la verificherà a breve.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore invio documento.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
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
              <h1 className="font-display text-2xl font-extrabold text-[#18181B]">
                {isBro && user.broType === 'azienda' && user.companyName
                  ? user.companyName
                  : user.name}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EFE7] px-2.5 py-0.5 text-xs font-bold text-[#18181B]">
                {isBro ? (
                  user.broType === 'azienda' ? (
                    <>
                      <Building2 className="h-3.5 w-3.5 text-[#E85D2A]" /> Bro · Azienda
                    </>
                  ) : (
                    <>
                      <User className="h-3.5 w-3.5 text-[#15803D]" /> Bro · Persona
                    </>
                  )
                ) : (
                  'Cliente'
                )}
              </span>
            </div>
            <p className="text-xs text-[#52525B]">{user.email}</p>
            {isBro && (
              <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-[#52525B]">
                <span className="inline-flex items-center gap-1 text-[#B45309]">
                  <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  {user.rating.toFixed(1)}
                </span>
                <span>{user.completedJobs} lavori svolti</span>
              </div>
            )}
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

      {/* Bro KYC Status Banner */}
      {isBro && (
        <div
          className={`rounded-3xl border p-5 ${
            user.verificationStatus === 'approved'
              ? 'border-[#BBF7D0] bg-[#ECFDF3]'
              : user.verificationStatus === 'rejected'
                ? 'border-red-200 bg-red-50'
                : 'border-[#FDE68A] bg-[#FEF3C7]/60'
          }`}
        >
          <div className="flex items-start gap-3">
            {user.verificationStatus === 'approved' ? (
              <BadgeCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#15803D]" />
            ) : user.verificationStatus === 'rejected' ? (
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
            ) : (
              <Clock className="mt-0.5 h-6 w-6 shrink-0 text-[#B45309]" />
            )}
            <div className="flex-1">
              <h2 className="font-display text-base font-bold text-[#18181B]">
                {user.verificationStatus === 'approved'
                  ? 'Identità verificata · Profilo Bro attivo'
                  : user.verificationStatus === 'rejected'
                    ? 'Verifica Carta d’Identità respinta — ricarica il documento'
                    : 'Verifica Carta d’Identità in corso'}
              </h2>
              <p className="mt-1 text-xs text-[#52525B]">
                {user.verificationStatus === 'approved'
                  ? 'Puoi candidarti liberamente a tutti gli annunci aperti a Siracusa.'
                  : user.verificationStatus === 'rejected'
                    ? user.verificationNote ||
                      'La foto del documento non risultava leggibile. Carica una nuova foto nitida per completare la verifica.'
                    : 'Abbiamo ricevuto la tua Carta d’Identità. Appena un amministratore BROS approverà il tuo profilo riceverai una notifica e potrai iniziare a candidarti.'}
              </p>

              {(user.verificationStatus === 'rejected' || user.verificationStatus === 'none') && (
                <div className="mt-4 space-y-3 rounded-2xl border border-[#E6DFD3] bg-white p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#18181B]">
                    <CreditCard className="h-4 w-4 text-[#E85D2A]" />
                    Carica nuova foto della Carta d’Identità
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="relative flex h-24 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-[#D4C9B8] bg-[#FAF8F4] text-xs font-semibold text-[#52525B]">
                      {newIdFront ? (
                        <img src={newIdFront} alt="Fronte CI" className="h-full w-full object-cover" />
                      ) : (
                        <>
                          <Camera className="h-4 w-4" />
                          <span>Fronte CI *</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadFile('front', e)}
                        className="hidden"
                      />
                    </label>
                    <label className="relative flex h-24 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-[#D4C9B8] bg-[#FAF8F4] text-xs font-semibold text-[#52525B]">
                      {newIdBack ? (
                        <img src={newIdBack} alt="Retro CI" className="h-full w-full object-cover" />
                      ) : (
                        <>
                          <Camera className="h-4 w-4" />
                          <span>Retro CI (opz.)</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleUploadFile('back', e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    disabled={!newIdFront || saving || uploadingDoc}
                    onClick={handleResubmitKyc}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-50"
                  >
                    Invia documento per verifica
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Profile form */}
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-3xl border border-[#E6DFD3] bg-white p-6"
      >
        <h2 className="font-display text-xl font-bold text-[#18181B]">Dati account</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-bold text-[#18181B] mb-1">
              {isBro && user.broType === 'azienda' ? 'Nome referente' : 'Nome e cognome'}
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
              Numero WhatsApp
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2.5 text-sm text-[#18181B]"
            />
          </div>

          <div>
            <label htmlFor="prof-zone" className="block text-xs font-bold text-[#18181B] mb-1">
              Zona principale (Siracusa)
            </label>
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
          </div>
        </div>

        {isBro && (
          <div className="space-y-4 rounded-2xl border border-[#E6DFD3] bg-[#FAF8F4] p-4">
            {user.broType === 'azienda' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-comp" className="block text-xs font-bold text-[#18181B] mb-1">
                    Ragione Sociale
                  </label>
                  <input
                    id="prof-comp"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B]"
                  />
                </div>
                <div>
                  <label htmlFor="prof-vat" className="block text-xs font-bold text-[#18181B] mb-1">
                    Partita IVA
                  </label>
                  <input
                    id="prof-vat"
                    type="text"
                    value={vatNumber}
                    onChange={(e) => setVatNumber(e.target.value)}
                    className="font-mono-num w-full rounded-xl border border-[#D4C9B8] bg-white px-3 py-2 text-sm text-[#18181B]"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="prof-spec" className="block text-xs font-bold text-[#18181B] mb-1">
                Specialità
              </label>
              <input
                id="prof-spec"
                type="text"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2 text-sm text-[#18181B]"
              />
            </div>

            <div>
              <label htmlFor="prof-bio" className="block text-xs font-bold text-[#18181B] mb-1">
                Presentazione
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-[#D4C9B8] bg-white px-3.5 py-2 text-sm text-[#18181B]"
              />
            </div>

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
              Attrezzatura propria: {hasOwnTools ? 'Sì' : 'No'}
            </button>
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
          Salva modifiche
        </button>
      </form>
    </div>
  )
}
