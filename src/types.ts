export type UserRole = 'client' | 'bro' | 'both'
export type BroType = 'persona' | 'azienda'
export type VerificationStatus = 'none' | 'pending' | 'approved' | 'rejected'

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
  totalPercent: number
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

export interface AuthUser {
  id: string
  name: string
  email: string
  phone: string
  initials: string
  role: UserRole
  city: string
  neighborhood: string
  specialty: string
  bio: string
  avatarBg: string
  verified: boolean
  isAdmin: boolean
  rating: number
  completedJobs: number
  fiscalType: 'occasionale' | 'piva'
  hasOwnTools: boolean
  zonesCovered: string
  broType: BroType
  companyName: string
  vatNumber: string
  verificationStatus: VerificationStatus
  verificationNote: string
  hasIdDocument: boolean
  accountStatus: 'active' | 'suspended'
}

export interface PlatformStats {
  totalBros: number
  pendingBros: number
  totalClients: number
  totalUsers: number
  totalTasks: number
  openTasks: number
  matchedTasks: number
  gmvEur: number
  revenueEur: number
}

export interface BroDirectoryItem {
  id: string
  name: string
  contactPerson: string
  initials: string
  avatarBg: string
  city: string
  specialty: string
  bio: string
  verified: boolean
  rating: number
  ratingCount: number
  completedJobs: number
  broType: BroType
  companyName: string
  hasOwnTools: boolean
}

export interface BroSummary {
  id: string
  name: string
  initials: string
  avatarBg: string
  city: string
  rating: number
  completedJobs: number
  verified: boolean
  specialty: string
  bio: string
  broType: BroType
  companyName: string
  hasOwnTools?: boolean
  phone?: string
}

export interface TaskApplication {
  id: string
  bro: BroSummary
  message: string
  availabilitySlot: string
  createdAt: string
  status: 'pending' | 'accepted' | 'rejected'
}

export interface ChatMessage {
  id: string
  senderId: string
  senderRole: 'client' | 'bro'
  senderName: string
  text: string
  timestamp: string
}

export interface TaskReview {
  rating: number
  comment: string
  createdAt: string
}

export interface TaskSummary {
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
  assignedBroId?: string
  escrowRef?: string
  applicationsCount: number
  viewerHasApplied: boolean
  coverPhoto?: string
  photosCount: number
  createdAt: string
}

export interface TaskDetail extends TaskSummary {
  clientPhone?: string
  photos: string[]
  applications: TaskApplication[]
  messages: ChatMessage[]
  review?: TaskReview
}

export interface NotificationItem {
  id: string
  type: string
  title: string
  body: string
  taskId?: string
  isRead: boolean
  createdAt: string
}

export interface AdminBroRow {
  id: string
  name: string
  email: string
  phone: string
  neighborhood: string
  specialty: string
  bio: string
  verified: boolean
  rating: number
  completedJobs: number
  broType: BroType
  companyName: string
  vatNumber: string
  verificationStatus: VerificationStatus
  verificationNote: string
  idDocumentFront: string
  idDocumentBack: string
  accountStatus: 'active' | 'suspended'
  createdAt: string
}

export interface AdminClientRow {
  id: string
  name: string
  email: string
  phone: string
  neighborhood: string
  isAdmin: boolean
  tasksPosted: number
  accountStatus: 'active' | 'suspended'
  createdAt: string
}

export interface AdminTaskRow {
  id: string
  title: string
  city: string
  neighborhood: string
  fixedPrice: number
  status: string
  escrowRef?: string
  platformRevenue: number
  clientName: string
  createdAt: string
}

export type AppTab = 'bacheca' | 'miei_lavori' | 'profilo' | 'admin'
