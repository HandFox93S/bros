import type { TaskCategory, UrgencyLevel } from '../types'

export interface CategoryMeta {
  id: TaskCategory
  label: string
  shortLabel: string
  suggestedRange: [number, number]
  defaultPrice: number
  description: string
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'casa_vacanza',
    label: 'Pulizie casa vacanza',
    shortLabel: 'Case vacanza',
    suggestedRange: [45, 110],
    defaultPrice: 65,
    description: 'Turnover Airbnb/Booking, cambio biancheria',
  },
  {
    id: 'montaggio',
    label: 'Montaggio mobili',
    shortLabel: 'Mobili',
    suggestedRange: [45, 130],
    defaultPrice: 75,
    description: 'IKEA, armadi, mensole, letti, scrivanie',
  },
  {
    id: 'giardinaggio',
    label: 'Giardinaggio',
    shortLabel: 'Giardino',
    suggestedRange: [50, 150],
    defaultPrice: 85,
    description: 'Prato, siepi, potatura, ville al mare',
  },
  {
    id: 'idraulica',
    label: 'Piccola idraulica',
    shortLabel: 'Idraulica',
    suggestedRange: [55, 130],
    defaultPrice: 70,
    description: 'Rubinetti, sifoni, scarichi, perdite',
  },
  {
    id: 'pulizie_casa',
    label: 'Pulizie domestiche',
    shortLabel: 'Pulizie casa',
    suggestedRange: [40, 100],
    defaultPrice: 60,
    description: 'Pulizia approfondita, vetri, post-lavori',
  },
  {
    id: 'elettricita',
    label: 'Elettricità & smart',
    shortLabel: 'Elettricità',
    suggestedRange: [45, 115],
    defaultPrice: 60,
    description: 'Lampadari, prese, applique, domotica',
  },
  {
    id: 'imbiancatura',
    label: 'Imbiancatura',
    shortLabel: 'Imbiancatura',
    suggestedRange: [70, 200],
    defaultPrice: 110,
    description: 'Ritocchi pareti, verande, stuccature',
  },
  {
    id: 'traslochi',
    label: 'Aiuto trasloco',
    shortLabel: 'Traslochi',
    suggestedRange: [35, 120],
    defaultPrice: 50,
    description: 'Spostamento mobili, scatoloni, ritiri',
  },
]

export const CATEGORY_MAP: Record<TaskCategory, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<TaskCategory, CategoryMeta>

export const URGENCY_LABELS: Record<UrgencyLevel, { label: string; tone: string }> = {
  oggi: { label: 'Urgente oggi', tone: 'bg-[#FFF1EB] text-[#C2410C] border-[#FDBA74]' },
  entro_48h: { label: 'Entro 48 ore', tone: 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]' },
  weekend: { label: 'Questo weekend', tone: 'bg-[#F3EFE7] text-[#3F3F46] border-[#D4C9B8]' },
  flessibile: { label: 'Data flessibile', tone: 'bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]' },
}

export const CITIES = [
  'Tutte le città',
  'Siracusa',
  'Catania',
  'Ragusa / Modica',
  'Noto / Avola',
  'Palermo',
]

export const SIRACUSA_ZONES = [
  'Ortigia',
  'Borgata',
  'Neapolis',
  'Tiche',
  'Fontane Bianche',
  'Arenella',
  'Plemmirio',
  'Grottasanta',
  'Belvedere',
  'Cassibile',
]
