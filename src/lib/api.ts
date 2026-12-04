import type {
  AdminTaskRow,
  AdminUserRow,
  AuthUser,
  BroDirectoryItem,
  FeeConfig,
  NotificationItem,
  PlatformStats,
  TaskCategory,
  TaskDetail,
  TaskSummary,
  UrgencyLevel,
  UserRole,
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

  register(payload: {
    name: string
    email: string
    phone: string
    password: string
    role: UserRole
    city: string
    neighborhood: string
    specialty?: string
    bio?: string
    fiscalType?: 'occasionale' | 'piva'
    hasOwnTools?: boolean
    zonesCovered?: string
  }) {
    return request<{ user: AuthUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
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
    role: UserRole
    city: string
    neighborhood: string
    specialty: string
    bio: string
    fiscalType: 'occasionale' | 'piva'
    hasOwnTools: boolean
    zonesCovered: string
  }) {
    return request<{ user: AuthUser }>('/api/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  listBros(filters: { city?: string; q?: string }) {
    const params = new URLSearchParams()
    if (filters.city && filters.city !== 'Tutte le città') params.set('city', filters.city)
    if (filters.q?.trim()) params.set('q', filters.q.trim())
    const qs = params.toString()
    return request<{ bros: BroDirectoryItem[] }>(`/api/bros${qs ? `?${qs}` : ''}`)
  },

  listNotifications() {
    return request<{ notifications: NotificationItem[]; unreadCount: number }>('/api/notifications')
  },

  markNotificationsRead() {
    return request<{ ok: boolean }>('/api/notifications/read', { method: 'POST' })
  },

  listTasks(filters: {
    city?: string
    zone?: string
    category?: string
    urgency?: string
    open?: boolean
    sort?: string
    q?: string
    mine?: boolean
  }) {
    const params = new URLSearchParams()
    if (filters.city && filters.city !== 'Tutte le città') params.set('city', filters.city)
    if (filters.zone && filters.zone !== 'Tutte le zone') params.set('zone', filters.zone)
    if (filters.category && filters.category !== 'all') params.set('category', filters.category)
    if (filters.urgency && filters.urgency !== 'all') params.set('urgency', filters.urgency)
    if (filters.open) params.set('open', '1')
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
    city: string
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
    return request<{ users: AdminUserRow[]; tasks: AdminTaskRow[] }>('/api/admin/overview')
  },

  setUserVerified(userId: string, verified: boolean) {
    return request<{ ok: boolean }>(`/api/admin/users/${encodeURIComponent(userId)}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verified }),
    })
  },

  updateFeeConfig(config: FeeConfig) {
    return request<{ feeConfig: FeeConfig }>('/api/settings/fees', {
      method: 'PUT',
      body: JSON.stringify(config),
    })
  },
}
