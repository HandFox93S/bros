export type UserRole = 'client' | 'bro'

export type TaskCategory =
  | 'montaggio'
  | 'idraulica'
  | 'giardinaggio'
  | 'pulizie_casa'
  | 'casa_vacanza'
  | 'elettricita'
  | 'traslochi'
  | 'imbiancatura'

export type UrgencyLevel = 'oggi' | 'entro_48h' | 'weekend' | 'flessibile'

export type TaskStatus = 'open' | 'assigned' | 'awaiting_release' | 'completed'

export type FeeMode = 'hybrid' | 'percentage' | 'fixed'

export interface FeeConfig {
  mode: FeeMode
  /** Total platform fee percentage (split 50/50 between client and bro). Example: 12 => 6% + 6% */
  totalPercent: number
  /** Minimum total fee in EUR for hybrid mode, or exact total fee for fixed mode (split 50/50) */
  fixedTotalEur: number
}

export interface FeeBreakdown {
  basePrice: number
  clientFee: number
  broFee: number
  platformRevenue: number
  clientTotal: number
  broNetPayout: number
  effectiveHalfPercent: number
  appliedMinimum: boolean
}

export interface BroProfile {
  id: string
  name: string
  initials: string
  avatarBg: string
  city: string
  rating: number
  completedJobs: number
  verified: boolean
  responseTime: string
  specialty: string
  bio: string
}

export interface TaskApplication {
  id: string
  bro: BroProfile
  message: string
  availabilitySlot: string
  createdAt: string
  status: 'pending' | 'accepted' | 'rejected'
}

export interface ChatMessage {
  id: string
  senderRole: UserRole
  senderName: string
  text: string
  timestamp: string
}

export interface TaskReview {
  rating: number
  comment: string
  createdAt: string
}

export interface TaskItem {
  id: string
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
  status: TaskStatus
  clientId: string
  clientName: string
  clientInitials: string
  clientVerified: boolean
  createdAt: string
  applications: TaskApplication[]
  assignedBroId?: string
  messages: ChatMessage[]
  review?: TaskReview
}

export type AppTab = 'bacheca' | 'miei_lavori' | 'modello'
