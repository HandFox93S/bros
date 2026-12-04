import type {
  AdminBroRow,
  AdminClientRow,
  AdminTaskRow,
  AuthUser,
  BroDirectoryItem,
  BroType,
  FeeConfig,
  NotificationItem,
  PlatformStats,
  TaskCategory,
  TaskDetail,
  TaskSummary,
  UrgencyLevel,
} from '../types'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T
  if (!res.ok) {
    throw new Error(data.error || `Errore di rete (${res.status})`)
  }
  return data
}

export const api = {
  bootstrap() {
    return request<{
      user: AuthUser | null
      feeConfig: FeeConfig
      unreadNotifications: number
      stats: PlatformStats
    }>('/api/bootstrap')
  },

  registerClient(payload: {
    name: string
    email: string
    phone: string
    password: string
    neighborhood: string
  }) {
    return request<{ user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...payload, role: 'client' }),
    })
  },

  registerBro(payload: {
    name: string
    email: string
    phone: string
    password: string
    neighborhood: string
    broType: BroType
    companyName?: string
    vatNumber?: string
    specialty: string
    bio?: string
    hasOwnTools: boolean
    idDocumentFront: string
    idDocumentBack?: string
  }) {
    return request<{ user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ ...payload, role: 'bro' }),
    })
  },

  login(email: string, password: string) {
    return request<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' })
  },

  updateProfile(payload: {
    name: string
    phone: string
    neighborhood: string
    specialty?: string
    bio?: string
    hasOwnTools?: boolean
    companyName?: string
    vatNumber?: string
  }) {
    return request<{ user: AuthUser }>('/api/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  resubmitKyc(idDocumentFront: string, idDocumentBack?: string) {
    return request<{ user: AuthUser }>('/api/me/kyc', {
      method: 'POST',
      body: JSON.stringify({ idDocumentFront, idDocumentBack }),
    })
  },

  listBros() {
    return request<{ bros: BroDirectoryItem[] }>('/api/bros')
  },

  listNotifications() {
    return request<{ notifications: NotificationItem[]; unreadCount: number }>('/api/notifications')
  },

  markNotificationsRead() {
    return request<{ ok: boolean }>('/api/notifications/read', { method: 'POST' })
  },

  listTasks(filters: {
    zone?: string
    category?: string
    urgency?: string
    sort?: string
    q?: string
    mine?: boolean
  }) {
    const params = new URLSearchParams()
    if (filters.zone && filters.zone !== 'Tutte le zone') params.set('zone', filters.zone)
    if (filters.category && filters.category !== 'all') params.set('category', filters.category)
    if (filters.urgency && filters.urgency !== 'all') params.set('urgency', filters.urgency)
    if (filters.sort && filters.sort !== 'newest') params.set('sort', filters.sort)
    if (filters.q?.trim()) params.set('q', filters.q.trim())
    if (filters.mine) params.set('mine', '1')
    const qs = params.toString()
    return request<{ tasks: TaskSummary[] }>(`/api/tasks${qs ? `?${qs}` : ''}`)
  },

  getTask(id: string) {
    return request<{ task: TaskDetail }>(`/api/tasks/${encodeURIComponent(id)}`)
  },

  createTask(payload: {
    title: string
    description: string
    category: TaskCategory
    neighborhood: string
    fixedPrice: number
    estimatedHours: number
    urgency: UrgencyLevel
    preferredSlot: string
    toolsProvided: boolean
    isRecurringHost: boolean
    photos?: string[]
  }) {
    return request<{ taskId: string }>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  deleteTask(taskId: string) {
    return request<{ ok: boolean }>(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'DELETE',
    })
  },

  applyToTask(taskId: string, message: string, availabilitySlot: string) {
    return request<{ applicationId: string }>(`/api/tasks/${encodeURIComponent(taskId)}/apply`, {
      method: 'POST',
      body: JSON.stringify({ message, availabilitySlot }),
    })
  },

  withdrawApplication(taskId: string) {
    return request<{ ok: boolean }>(`/api/tasks/${encodeURIComponent(taskId)}/apply`, {
      method: 'DELETE',
    })
  },

  acceptBro(taskId: string, broId: string) {
    return request<{ escrowRef: string }>(`/api/tasks/${encodeURIComponent(taskId)}/accept`, {
      method: 'POST',
      body: JSON.stringify({ broId }),
    })
  },

  sendMessage(taskId: string, text: string) {
    return request<{ messageId: string }>(`/api/tasks/${encodeURIComponent(taskId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    })
  },

  markDone(taskId: string) {
    return request<{ ok: boolean }>(`/api/tasks/${encodeURIComponent(taskId)}/mark-done`, {
      method: 'POST',
    })
  },

  releasePayment(taskId: string, rating: number, comment: string) {
    return request<{ ok: boolean }>(`/api/tasks/${encodeURIComponent(taskId)}/release`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    })
  },

  getAdminOverview() {
    return request<{ bros: AdminBroRow[]; clients: AdminClientRow[]; tasks: AdminTaskRow[] }>(
      '/api/admin/overview',
    )
  },

  reviewBroKyc(broId: string, decision: 'approved' | 'rejected', note?: string) {
    return request<{ ok: boolean }>(`/api/admin/bros/${encodeURIComponent(broId)}/review`, {
      method: 'PATCH',
      body: JSON.stringify({ decision, note }),
    })
  },

  setUserStatus(userId: string, status: 'active' | 'suspended') {
    return request<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  },

  updateFeeConfig(config: FeeConfig) {
    return request<{ feeConfig: FeeConfig }>('/api/settings/fees', {
      method: 'PUT',
      body: JSON.stringify(config),
    })
  },
}
