import { Hono } from 'hono'
import {
  buildClearSessionCookie,
  buildSessionCookie,
  generateEscrowRef,
  generateSecureToken,
  getInitials,
  hashPassword,
  readSessionToken,
  sha256Hex,
  verifyPassword,
} from './auth'
import { calculateSplitFee, parseFeeConfig, type FeeConfig } from './fees'
import { notifyApprovedBrosByEmail, sendEmailNotification } from './email'

interface UserRow {
  id: string
  name: string
  email: string
  phone: string
  password_hash: string
  role: 'client' | 'bro' | 'both'
  city: string
  neighborhood: string
  specialty: string
  bio: string
  avatar_bg: string
  verified: number
  is_admin: number
  rating_avg: number
  rating_count: number
  completed_jobs: number
  fiscal_type: string
  has_own_tools: number
  zones_covered: string
  bro_type: 'persona' | 'azienda'
  company_name: string
  vat_number: string
  verification_status: 'none' | 'pending' | 'approved' | 'rejected'
  verification_note: string
  id_document_front: string
  id_document_back: string
  account_status: 'active' | 'suspended'
  created_at: string
}

interface TaskListRow {
  id: string
  title: string
  description: string
  category: string
  city: string
  neighborhood: string
  fixed_price: number
  estimated_hours: number
  urgency: string
  preferred_slot: string
  tools_provided: number
  is_recurring_host: number
  status: string
  client_id: string
  assigned_bro_id: string | null
  escrow_ref: string | null
  client_fee: number
  bro_fee: number
  platform_revenue: number
  created_at: string
  client_name: string
  client_verified: number
  client_phone: string
  applications_count: number
  my_application_id: string | null
  cover_photo: string | null
  photos_count: number
}

type AppBindings = Env & {
  RESEND_API_KEY?: string
  EMAIL_FROM?: string
}

type AppVariables = {
  user: UserRow | null
}

const app = new Hono<{ Bindings: AppBindings; Variables: AppVariables }>()

const ALLOWED_CATEGORIES = new Set([
  'montaggio',
  'idraulica',
  'giardinaggio',
  'pulizie_casa',
  'casa_vacanza',
  'elettricita',
  'traslochi',
  'imbiancatura',
])

const ALLOWED_URGENCIES = new Set(['oggi', 'entro_48h', 'weekend', 'flessibile'])
const AVATAR_PALETTE = ['#E85D2A', '#15803D', '#18181B', '#0369A1', '#B45309', '#7C2D12']
const MAX_PHOTOS_PER_TASK = 3
const MAX_IMAGE_CHARS = 380_000

function isValidImageDataUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= MAX_IMAGE_CHARS &&
    (value.startsWith('data:image/jpeg;base64,') ||
      value.startsWith('data:image/webp;base64,') ||
      value.startsWith('data:image/png;base64,'))
  )
}

function formatRelativeIt(isoDate: string): string {
  const normalized = isoDate.includes('T') ? isoDate : `${isoDate.replace(' ', 'T')}Z`
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return isoDate
  const diffMin = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000))
  if (diffMin < 2) return 'Adesso'
  if (diffMin < 60) return `${diffMin} min fa`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return diffHours === 1 ? '1 ora fa' : `${diffHours} ore fa`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Ieri'
  return `${diffDays} giorni fa`
}

function isAdminEmail(email: string, adminEmailsVar: string | undefined): boolean {
  if (!adminEmailsVar) return false
  const list = adminEmailsVar
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
  return list.includes(email.trim().toLowerCase())
}

function serializeUser(u: UserRow) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    initials: getInitials(u.name),
    role: u.role,
    city: u.city,
    neighborhood: u.neighborhood,
    specialty: u.specialty,
    bio: u.bio,
    avatarBg: u.avatar_bg,
    verified: Boolean(u.verified),
    isAdmin: Boolean(u.is_admin),
    rating: Number(u.rating_avg.toFixed(1)),
    completedJobs: u.completed_jobs,
    fiscalType: u.fiscal_type === 'piva' ? 'piva' : 'occasionale',
    hasOwnTools: Boolean(u.has_own_tools),
    zonesCovered: u.zones_covered || 'Siracusa',
    broType: u.bro_type === 'azienda' ? 'azienda' : 'persona',
    companyName: u.company_name || '',
    vatNumber: u.vat_number || '',
    verificationStatus: u.verification_status || 'none',
    verificationNote: u.verification_note || '',
    hasIdDocument: Boolean(u.id_document_front),
    accountStatus: u.account_status === 'suspended' ? 'suspended' : 'active',
  }
}

async function getPlatformFeeConfig(db: D1Database): Promise<FeeConfig> {
  const row = await db
    .prepare('SELECT value FROM platform_settings WHERE key = ?')
    .bind('fee_config')
    .first<{ value: string }>()
  return parseFeeConfig(row?.value)
}

async function createSession(db: D1Database, userId: string): Promise<string> {
  const token = generateSecureToken()
  const tokenHash = await sha256Hex(token)
  await db
    .prepare(
      `INSERT INTO sessions (token_hash, user_id, expires_at)
       VALUES (?, ?, datetime('now', '+30 days'))`,
    )
    .bind(tokenHash, userId)
    .run()
  return token
}

function buildNotificationStmt(
  db: D1Database,
  userId: string,
  type: string,
  title: string,
  body: string,
  taskId?: string,
) {
  return db
    .prepare(
      `INSERT INTO notifications (id, user_id, type, title, body, task_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .bind(`ntf-${crypto.randomUUID().slice(0, 10)}`, userId, type, title, body, taskId ?? null)
}

// Session hydration middleware
app.use('/api/*', async (c, next) => {
  const token = readSessionToken(c.req.header('cookie'))
  let user: UserRow | null = null

  if (token) {
    const tokenHash = await sha256Hex(token)
    const row = await c.env.DB.prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now') AND u.account_status = 'active'
       LIMIT 1`,
    )
      .bind(tokenHash)
      .first<UserRow>()
    user = row ?? null
  }

  c.set('user', user)
  await next()
})

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      event: 'api_unhandled_error',
      path: c.req.path,
      method: c.req.method,
      error: err instanceof Error ? err.message : String(err),
    }),
  )
  return c.json({ error: 'Errore interno del server. Riprova tra poco.' }, 500)
})

// ======================== HEALTH & BOOTSTRAP ========================

app.get('/api/health', async (c) => {
  const check = await c.env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>()
  return c.json({ ok: check?.ok === 1, cityDefault: 'Siracusa' })
})

app.get('/api/bootstrap', async (c) => {
  const user = c.get('user')
  const [feeConfig, stats, unreadRow] = await Promise.all([
    getPlatformFeeConfig(c.env.DB),
    c.env.DB.prepare(
      `SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'bro' AND verification_status = 'approved' AND account_status = 'active') AS total_bros,
        (SELECT COUNT(*) FROM users WHERE role = 'bro' AND verification_status = 'pending') AS pending_bros,
        (SELECT COUNT(*) FROM users WHERE role = 'client') AS total_clients,
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM tasks WHERE status != 'cancelled') AS total_tasks,
        (SELECT COUNT(*) FROM tasks WHERE status = 'open') AS open_tasks,
        (SELECT COUNT(*) FROM tasks WHERE status IN ('assigned', 'awaiting_release', 'completed')) AS matched_tasks,
        (SELECT COALESCE(SUM(fixed_price), 0) FROM tasks WHERE status IN ('assigned', 'awaiting_release', 'completed')) AS gmv_eur,
        (SELECT COALESCE(SUM(platform_revenue), 0) FROM tasks WHERE status IN ('assigned', 'awaiting_release', 'completed')) AS revenue_eur`,
    ).first<{
      total_bros: number
      pending_bros: number
      total_clients: number
      total_users: number
      total_tasks: number
      open_tasks: number
      matched_tasks: number
      gmv_eur: number
      revenue_eur: number
    }>(),
    user
      ? c.env.DB.prepare(
          'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND is_read = 0',
        )
          .bind(user.id)
          .first<{ unread: number }>()
      : Promise.resolve({ unread: 0 }),
  ])

  return c.json({
    user: user ? serializeUser(user) : null,
    feeConfig,
    unreadNotifications: unreadRow?.unread ?? 0,
    stats: {
      totalBros: stats?.total_bros ?? 0,
      pendingBros: stats?.pending_bros ?? 0,
      totalClients: stats?.total_clients ?? 0,
      totalUsers: stats?.total_users ?? 0,
      totalTasks: stats?.total_tasks ?? 0,
      openTasks: stats?.open_tasks ?? 0,
      matchedTasks: stats?.matched_tasks ?? 0,
      gmvEur: stats?.gmv_eur ?? 0,
      revenueEur: stats?.revenue_eur ?? 0,
    },
  })
})

// ======================== AUTH & DISTINCT CLIENT / BRO REGISTRATION ========================

app.post('/api/auth/register', async (c) => {
  const body = await c.req.json<{
    name?: string
    email?: string
    phone?: string
    password?: string
    role?: string
    neighborhood?: string
    broType?: string
    companyName?: string
    vatNumber?: string
    specialty?: string
    bio?: string
    hasOwnTools?: boolean
    idDocumentFront?: string
    idDocumentBack?: string
  }>()

  const name = (body.name ?? '').trim()
  const email = (body.email ?? '').trim().toLowerCase()
  const phone = (body.phone ?? '').trim()
  const password = body.password ?? ''
  const role: 'client' | 'bro' = body.role === 'bro' ? 'bro' : 'client'
  const city = 'Siracusa'
  const neighborhood = (body.neighborhood ?? 'Ortigia').trim() || 'Ortigia'

  if (name.length < 2) return c.json({ error: 'Inserisci nome e cognome.' }, 400)
  if (!email.includes('@') || email.length < 5) {
    return c.json({ error: 'Inserisci un indirizzo email valido.' }, 400)
  }
  if (phone.length < 7) {
    return c.json({ error: 'Inserisci un numero di telefono / WhatsApp valido.' }, 400)
  }
  if (password.length < 6) {
    return c.json({ error: 'La password deve avere almeno 6 caratteri.' }, 400)
  }

  let broType: 'persona' | 'azienda' = 'persona'
  let companyName = ''
  let vatNumber = ''
  let specialty = ''
  let bio = ''
  let fiscalType: 'occasionale' | 'piva' = 'occasionale'
  let hasOwnTools = 1
  let idFront = ''
  let idBack = ''
  let verificationStatus: 'none' | 'pending' | 'approved' = 'none'

  const adminFlag = isAdminEmail(email, c.env.ADMIN_EMAILS) ? 1 : 0

  if (role === 'bro') {
    broType = body.broType === 'azienda' ? 'azienda' : 'persona'
    companyName = (body.companyName ?? '').trim()
    vatNumber = (body.vatNumber ?? '').trim().toUpperCase()
    specialty = (body.specialty ?? '').trim()
    bio = (body.bio ?? '').trim()
    fiscalType = broType === 'azienda' ? 'piva' : 'occasionale'
    if (body.hasOwnTools === false) {
      return c.json(
        { error: 'Per registrarti come Bro è obbligatorio disporre di attrezzatura propria.' },
        400,
      )
    }
    hasOwnTools = 1

    if (specialty.length < 3) {
      return c.json({ error: 'Indica in cosa sei bravo o quali servizi offri.' }, 400)
    }
    if (broType === 'azienda') {
      if (companyName.length < 2) {
        return c.json({ error: 'Inserisci la Ragione Sociale della tua azienda.' }, 400)
      }
      if (vatNumber.length < 8) {
        return c.json({ error: 'Inserisci una Partita IVA valida.' }, 400)
      }
    }

    if (!isValidImageDataUrl(body.idDocumentFront)) {
      return c.json(
        { error: 'Carica la foto del fronte della tua Carta d’Identità per la verifica Bro.' },
        400,
      )
    }
    idFront = body.idDocumentFront
    if (body.idDocumentBack && isValidImageDataUrl(body.idDocumentBack)) {
      idBack = body.idDocumentBack
    }
    verificationStatus = adminFlag === 1 ? 'approved' : 'pending'
  }

  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string }>()
  if (existing) {
    return c.json({ error: 'Esiste già un account con questa email. Prova ad accedere.' }, 409)
  }

  const id = `usr-${crypto.randomUUID().slice(0, 12)}`
  const passwordHash = await hashPassword(password)
  const avatarBg = AVATAR_PALETTE[email.length % AVATAR_PALETTE.length]
  const verifiedFlag = adminFlag === 1 ? 1 : 0

  await c.env.DB.prepare(
    `INSERT INTO users (
       id, name, email, phone, password_hash, role, city, neighborhood, specialty, bio,
       avatar_bg, verified, is_admin, fiscal_type, has_own_tools, zones_covered,
       bro_type, company_name, vat_number, verification_status, id_document_front, id_document_back, account_status
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
  )
    .bind(
      id,
      name,
      email,
      phone,
      passwordHash,
      role,
      city,
      neighborhood,
      specialty,
      bio,
      avatarBg,
      verifiedFlag,
      adminFlag,
      fiscalType,
      hasOwnTools,
      'Siracusa',
      broType,
      companyName,
      vatNumber,
      verificationStatus,
      idFront,
      idBack,
    )
    .run()

  // Notify admins when a new Bro uploads their ID card for review
  if (role === 'bro' && verificationStatus === 'pending') {
    const admins = await c.env.DB.prepare('SELECT id FROM users WHERE is_admin = 1').all<{
      id: string
    }>()
    if ((admins.results ?? []).length > 0) {
      await c.env.DB.batch(
        (admins.results ?? []).map((adm) =>
          buildNotificationStmt(
            c.env.DB,
            adm.id,
            'bro_kyc_pending',
            `Nuovo Bro da verificare: ${broType === 'azienda' ? companyName : name}`,
            `Tipo: ${broType === 'azienda' ? 'Azienda / Installatore' : 'Bro'} · Carta d’identità caricata.`,
          ),
        ),
      )
    }
  }

  const created = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(id)
    .first<UserRow>()
  if (!created) return c.json({ error: 'Impossibile completare la registrazione.' }, 500)

  const token = await createSession(c.env.DB, created.id)
  const isSecure = new URL(c.req.url).protocol === 'https:'
  c.header('Set-Cookie', buildSessionCookie(token, isSecure))

  console.log(
    JSON.stringify({ event: 'user_registered', userId: created.id, role, broType, verificationStatus }),
  )
  return c.json({ user: serializeUser(created) }, 201)
})

app.post('/api/auth/login', async (c) => {
  const body = await c.req.json<{ email?: string; password?: string }>()
  const email = (body.email ?? '').trim().toLowerCase()
  const password = body.password ?? ''

  if (!email || !password) {
    return c.json({ error: 'Inserisci email e password.' }, 400)
  }

  let user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first<UserRow>()

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return c.json({ error: 'Email o password non corretti.' }, 401)
  }
  if (user.account_status === 'suspended') {
    return c.json(
      { error: 'Questo account è stato temporaneamente sospeso dall’amministrazione BROS.' },
      403,
    )
  }

  if (!user.is_admin && isAdminEmail(user.email, c.env.ADMIN_EMAILS)) {
    await c.env.DB.prepare('UPDATE users SET is_admin = 1, verified = 1 WHERE id = ?')
      .bind(user.id)
      .run()
    user = { ...user, is_admin: 1, verified: 1 }
  }

  const token = await createSession(c.env.DB, user.id)
  const isSecure = new URL(c.req.url).protocol === 'https:'
  c.header('Set-Cookie', buildSessionCookie(token, isSecure))

  return c.json({ user: serializeUser(user) })
})

app.post('/api/auth/logout', async (c) => {
  const token = readSessionToken(c.req.header('cookie'))
  if (token) {
    const tokenHash = await sha256Hex(token)
    await c.env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
  }
  const isSecure = new URL(c.req.url).protocol === 'https:'
  c.header('Set-Cookie', buildClearSessionCookie(isSecure))
  return c.json({ ok: true })
})

app.patch('/api/me', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi accedere per modificare il profilo.' }, 401)

  const body = await c.req.json<{
    name?: string
    phone?: string
    neighborhood?: string
    specialty?: string
    bio?: string
    hasOwnTools?: boolean
    companyName?: string
    vatNumber?: string
  }>()

  const name = (body.name ?? user.name).trim()
  if (name.length < 2) return c.json({ error: 'Il nome deve avere almeno 2 caratteri.' }, 400)

  const phone = (body.phone ?? user.phone).trim()
  const neighborhood = (body.neighborhood ?? user.neighborhood).trim() || 'Ortigia'
  const specialty = (body.specialty ?? user.specialty).trim()
  const bio = (body.bio ?? user.bio).trim()
  const hasOwnTools = user.role === 'bro' ? 1 : user.has_own_tools
  const companyName = (body.companyName ?? user.company_name).trim()
  const vatNumber = (body.vatNumber ?? user.vat_number).trim().toUpperCase()

  await c.env.DB.prepare(
    `UPDATE users
     SET name = ?, phone = ?, neighborhood = ?, specialty = ?, bio = ?,
         has_own_tools = ?, company_name = ?, vat_number = ?
     WHERE id = ?`,
  )
    .bind(name, phone, neighborhood, specialty, bio, hasOwnTools, companyName, vatNumber, user.id)
    .run()

  const updated = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(user.id)
    .first<UserRow>()
  if (!updated) return c.json({ error: 'Errore aggiornamento profilo.' }, 500)

  return c.json({ user: serializeUser(updated) })
})

// Bro re-uploads ID card if rejected or updating document
app.post('/api/me/kyc', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi accedere.' }, 401)
  if (user.role !== 'bro') return c.json({ error: 'Solo i profili Bro richiedono verifica documento.' }, 400)

  const body = await c.req.json<{ idDocumentFront?: string; idDocumentBack?: string }>()
  if (!isValidImageDataUrl(body.idDocumentFront)) {
    return c.json({ error: 'Carica una foto leggibile del fronte della Carta d’Identità.' }, 400)
  }
  const back = body.idDocumentBack && isValidImageDataUrl(body.idDocumentBack) ? body.idDocumentBack : ''

  await c.env.DB.prepare(
    `UPDATE users
     SET id_document_front = ?, id_document_back = ?, verification_status = 'pending',
         verification_note = '', verified = 0
     WHERE id = ?`,
  )
    .bind(body.idDocumentFront, back, user.id)
    .run()

  const updated = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(user.id)
    .first<UserRow>()
  if (!updated) return c.json({ error: 'Errore salvataggio documento.' }, 500)

  return c.json({ user: serializeUser(updated) })
})

// ======================== PUBLIC APPROVED BROS ========================

app.get('/api/bros', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, city, neighborhood, specialty, bio, avatar_bg, verified,
            rating_avg, rating_count, completed_jobs, fiscal_type, has_own_tools,
            bro_type, company_name
     FROM users
     WHERE role = 'bro' AND verification_status = 'approved' AND account_status = 'active'
     ORDER BY completed_jobs DESC, rating_avg DESC
     LIMIT 30`,
  ).all<{
    id: string
    name: string
    city: string
    neighborhood: string
    specialty: string
    bio: string
    avatar_bg: string
    verified: number
    rating_avg: number
    rating_count: number
    completed_jobs: number
    fiscal_type: string
    has_own_tools: number
    bro_type: 'persona' | 'azienda'
    company_name: string
  }>()

  const bros = (results ?? []).map((b) => ({
    id: b.id,
    name: b.bro_type === 'azienda' && b.company_name ? b.company_name : b.name,
    contactPerson: b.name,
    initials: getInitials(b.bro_type === 'azienda' && b.company_name ? b.company_name : b.name),
    avatarBg: b.avatar_bg,
    city: b.city,
    specialty: b.specialty || 'Tuttofare & piccoli interventi',
    bio: b.bio || '',
    verified: Boolean(b.verified),
    rating: Number(b.rating_avg.toFixed(1)),
    ratingCount: b.rating_count,
    completedJobs: b.completed_jobs,
    broType: b.bro_type === 'azienda' ? 'azienda' : 'persona',
    companyName: b.company_name || '',
    hasOwnTools: Boolean(b.has_own_tools),
  }))

  return c.json({ bros })
})

// ======================== NOTIFICATIONS ========================

app.get('/api/notifications', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ notifications: [], unreadCount: 0 })

  const { results } = await c.env.DB.prepare(
    `SELECT id, type, title, body, task_id, is_read, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT 25`,
  )
    .bind(user.id)
    .all<{
      id: string
      type: string
      title: string
      body: string
      task_id: string | null
      is_read: number
      created_at: string
    }>()

  const notifications = (results ?? []).map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    body: n.body,
    taskId: n.task_id ?? undefined,
    isRead: Boolean(n.is_read),
    createdAt: formatRelativeIt(n.created_at),
  }))

  return c.json({
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
  })
})

app.post('/api/notifications/read', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ ok: true })
  await c.env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?')
    .bind(user.id)
    .run()
  return c.json({ ok: true })
})

// ======================== TASKS (PUBLIC BOARD = OPEN ONLY!) ========================

app.get('/api/tasks', async (c) => {
  const user = c.get('user')
  const zone = c.req.query('zone')
  const category = c.req.query('category')
  const urgency = c.req.query('urgency')
  const sort = c.req.query('sort') ?? 'newest'
  const q = (c.req.query('q') ?? '').trim().toLowerCase()
  const mine = c.req.query('mine') === '1'

  const conditions: string[] = []
  const params: unknown[] = [user?.id ?? '']

  if (mine) {
    if (!user) return c.json({ tasks: [] })
    conditions.push("t.status != 'cancelled'")
    conditions.push(
      '(t.client_id = ? OR t.assigned_bro_id = ? OR EXISTS (SELECT 1 FROM applications a2 WHERE a2.task_id = t.id AND a2.bro_id = ?))',
    )
    params.push(user.id, user.id, user.id)
  } else {
    // Public board ALWAYS shows ONLY open tasks in Siracusa
    conditions.push("t.status = 'open'")
    conditions.push("t.city = 'Siracusa'")
  }

  if (zone && zone !== 'Tutte le zone') {
    conditions.push('t.neighborhood = ?')
    params.push(zone)
  }
  if (category && category !== 'all') {
    conditions.push('t.category = ?')
    params.push(category)
  }
  if (urgency && urgency !== 'all') {
    conditions.push('t.urgency = ?')
    params.push(urgency)
  }
  if (q) {
    conditions.push(
      '(LOWER(t.title) LIKE ? OR LOWER(t.description) LIKE ? OR LOWER(t.neighborhood) LIKE ?)',
    )
    const pattern = `%${q}%`
    params.push(pattern, pattern, pattern)
  }

  const orderBy =
    sort === 'price_desc'
      ? 't.fixed_price DESC, t.created_at DESC'
      : sort === 'price_asc'
        ? 't.fixed_price ASC, t.created_at DESC'
        : sort === 'urgent'
          ? "CASE t.urgency WHEN 'oggi' THEN 1 WHEN 'entro_48h' THEN 2 WHEN 'weekend' THEN 3 ELSE 4 END ASC, t.created_at DESC"
          : 't.created_at DESC'

  const sql = `
    SELECT
      t.*,
      u.name AS client_name,
      u.verified AS client_verified,
      u.phone AS client_phone,
      (SELECT COUNT(*) FROM applications a WHERE a.task_id = t.id) AS applications_count,
      (SELECT a.id FROM applications a WHERE a.task_id = t.id AND a.bro_id = ? LIMIT 1) AS my_application_id,
      (SELECT p.data_url FROM task_photos p WHERE p.task_id = t.id ORDER BY p.sort_order ASC LIMIT 1) AS cover_photo,
      (SELECT COUNT(*) FROM task_photos p WHERE p.task_id = t.id) AS photos_count
    FROM tasks t
    JOIN users u ON u.id = t.client_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY ${orderBy}
    LIMIT 60
  `

  const { results } = await c.env.DB.prepare(sql)
    .bind(...params)
    .all<TaskListRow>()

  const tasks = (results ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    city: row.city,
    neighborhood: row.neighborhood,
    fixedPrice: row.fixed_price,
    estimatedHours: row.estimated_hours,
    urgency: row.urgency,
    preferredSlot: row.preferred_slot,
    toolsProvided: Boolean(row.tools_provided),
    isRecurringHost: Boolean(row.is_recurring_host),
    status: row.status,
    clientId: row.client_id,
    clientName: row.client_name,
    clientInitials: getInitials(row.client_name),
    clientVerified: Boolean(row.client_verified),
    assignedBroId: row.assigned_bro_id ?? undefined,
    escrowRef: row.escrow_ref ?? undefined,
    applicationsCount: row.applications_count,
    viewerHasApplied: Boolean(row.my_application_id),
    coverPhoto: row.cover_photo ?? undefined,
    photosCount: row.photos_count ?? 0,
    createdAt: formatRelativeIt(row.created_at),
  }))

  return c.json({ tasks })
})

app.get('/api/tasks/:id', async (c) => {
  const taskId = c.req.param('id')
  const user = c.get('user')

  const row = await c.env.DB.prepare(
    `SELECT t.*, u.name AS client_name, u.verified AS client_verified, u.phone AS client_phone
     FROM tasks t
     JOIN users u ON u.id = t.client_id
     WHERE t.id = ? AND t.status != 'cancelled'
     LIMIT 1`,
  )
    .bind(taskId)
    .first<
      Omit<TaskListRow, 'applications_count' | 'my_application_id' | 'cover_photo' | 'photos_count'>
    >()

  if (!row) return c.json({ error: 'Annuncio non trovato o rimosso.' }, 404)

  const isClientOwner = user?.id === row.client_id
  const isAssignedBro = Boolean(user && row.assigned_bro_id === user.id)
  const isParticipant = isClientOwner || isAssignedBro
  const contactsUnlocked = row.status !== 'open' && isParticipant

  const [appsQuery, photosQuery, reviewRow] = await Promise.all([
    c.env.DB.prepare(
      `SELECT a.*, b.name AS bro_name, b.city AS bro_city, b.specialty AS bro_specialty,
              b.bio AS bro_bio, b.avatar_bg AS bro_avatar_bg, b.verified AS bro_verified,
              b.rating_avg AS bro_rating, b.completed_jobs AS bro_jobs, b.phone AS bro_phone,
              b.bro_type AS bro_type, b.company_name AS bro_company, b.has_own_tools AS bro_tools
       FROM applications a
       JOIN users b ON b.id = a.bro_id
       WHERE a.task_id = ?
       ORDER BY a.created_at ASC`,
    )
      .bind(taskId)
      .all<{
        id: string
        task_id: string
        bro_id: string
        message: string
        availability_slot: string
        status: 'pending' | 'accepted' | 'rejected'
        created_at: string
        bro_name: string
        bro_city: string
        bro_specialty: string
        bro_bio: string
        bro_avatar_bg: string
        bro_verified: number
        bro_rating: number
        bro_jobs: number
        bro_phone: string
        bro_type: 'persona' | 'azienda'
        bro_company: string
        bro_tools: number
      }>(),
    c.env.DB.prepare('SELECT data_url FROM task_photos WHERE task_id = ? ORDER BY sort_order ASC')
      .bind(taskId)
      .all<{ data_url: string }>(),
    c.env.DB.prepare('SELECT rating, comment, created_at FROM reviews WHERE task_id = ? LIMIT 1')
      .bind(taskId)
      .first<{ rating: number; comment: string; created_at: string }>(),
  ])

  const applications = (appsQuery.results ?? []).map((a) => {
    const displayName = a.bro_type === 'azienda' && a.bro_company ? a.bro_company : a.bro_name
    return {
      id: a.id,
      message: a.message,
      availabilitySlot: a.availability_slot,
      status: a.status,
      createdAt: formatRelativeIt(a.created_at),
      bro: {
        id: a.bro_id,
        name: displayName,
        initials: getInitials(displayName),
        avatarBg: a.bro_avatar_bg,
        city: a.bro_city,
        rating: Number(a.bro_rating.toFixed(1)),
        completedJobs: a.bro_jobs,
        verified: Boolean(a.bro_verified),
        specialty: a.bro_specialty || 'Bro verificato',
        bio: a.bro_bio,
        broType: a.bro_type === 'azienda' ? 'azienda' : 'persona',
        companyName: a.bro_company || '',
        hasOwnTools: Boolean(a.bro_tools),
        phone: contactsUnlocked && a.bro_id === row.assigned_bro_id ? a.bro_phone : undefined,
      },
    }
  })

  let messages: Array<{
    id: string
    senderId: string
    senderRole: 'client' | 'bro'
    senderName: string
    text: string
    timestamp: string
  }> = []

  if (isParticipant) {
    const msgsQuery = await c.env.DB.prepare(
      `SELECT m.id, m.sender_id, m.body, m.created_at, u.name AS sender_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.task_id = ?
       ORDER BY m.created_at ASC`,
    )
      .bind(taskId)
      .all<{
        id: string
        sender_id: string
        body: string
        created_at: string
        sender_name: string
      }>()

    messages = (msgsQuery.results ?? []).map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      senderRole: m.sender_id === row.client_id ? 'client' : 'bro',
      senderName: m.sender_name,
      text: m.body,
      timestamp: formatRelativeIt(m.created_at),
    }))
  }

  const photos = (photosQuery.results ?? []).map((p) => p.data_url)

  return c.json({
    task: {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      city: row.city,
      neighborhood: row.neighborhood,
      fixedPrice: row.fixed_price,
      estimatedHours: row.estimated_hours,
      urgency: row.urgency,
      preferredSlot: row.preferred_slot,
      toolsProvided: Boolean(row.tools_provided),
      isRecurringHost: Boolean(row.is_recurring_host),
      status: row.status,
      clientId: row.client_id,
      clientName: row.client_name,
      clientInitials: getInitials(row.client_name),
      clientVerified: Boolean(row.client_verified),
      clientPhone: contactsUnlocked ? row.client_phone : undefined,
      assignedBroId: row.assigned_bro_id ?? undefined,
      escrowRef: row.escrow_ref ?? undefined,
      applicationsCount: applications.length,
      viewerHasApplied: Boolean(user && applications.some((a) => a.bro.id === user.id)),
      coverPhoto: photos[0],
      photosCount: photos.length,
      photos,
      createdAt: formatRelativeIt(row.created_at),
      applications,
      messages,
      review: reviewRow
        ? {
            rating: reviewRow.rating,
            comment: reviewRow.comment,
            createdAt: formatRelativeIt(reviewRow.created_at),
          }
        : undefined,
    },
  })
})

app.post('/api/tasks', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Registrati come Cliente per pubblicare un annuncio.' }, 401)
  if (user.role === 'bro' && !user.is_admin) {
    return c.json(
      { error: 'Gli account Bro sono dedicati a chi lavora. Crea un account Cliente per pubblicare annunci.' },
      403,
    )
  }

  const body = await c.req.json<{
    title?: string
    description?: string
    category?: string
    neighborhood?: string
    fixedPrice?: number
    estimatedHours?: number
    urgency?: string
    preferredSlot?: string
    toolsProvided?: boolean
    isRecurringHost?: boolean
    photos?: string[]
  }>()

  const title = (body.title ?? '').trim()
  const description = (body.description ?? '').trim()
  const category = body.category ?? 'montaggio'
  const city = 'Siracusa'
  const neighborhood = (body.neighborhood ?? 'Ortigia').trim() || 'Ortigia'
  const fixedPrice = Number(body.fixedPrice)
  const estimatedHours = Math.min(24, Math.max(0.5, Number(body.estimatedHours) || 2))
  const urgency = ALLOWED_URGENCIES.has(body.urgency ?? '') ? (body.urgency as string) : 'entro_48h'
  const preferredSlot = (body.preferredSlot ?? 'Da concordare').trim() || 'Da concordare'

  if (title.length < 6) return c.json({ error: 'Inserisci un titolo di almeno 6 caratteri.' }, 400)
  if (description.length < 15) {
    return c.json({ error: 'Inserisci una descrizione più dettagliata (min. 15 caratteri).' }, 400)
  }
  if (!ALLOWED_CATEGORIES.has(category)) return c.json({ error: 'Categoria non valida.' }, 400)
  if (!Number.isFinite(fixedPrice) || fixedPrice < 15 || fixedPrice > 5000) {
    return c.json({ error: 'Il prezzo fisso deve essere tra € 15 e € 5.000.' }, 400)
  }

  const rawPhotos = Array.isArray(body.photos) ? body.photos.slice(0, MAX_PHOTOS_PER_TASK) : []
  const validPhotos = rawPhotos.filter(isValidImageDataUrl)

  const feeConfig = await getPlatformFeeConfig(c.env.DB)
  const split = calculateSplitFee(fixedPrice, feeConfig)
  const id = `tsk-${crypto.randomUUID().slice(0, 10)}`

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      `INSERT INTO tasks (
        id, title, description, category, city, neighborhood, fixed_price, estimated_hours,
        urgency, preferred_slot, tools_provided, is_recurring_host, status, client_id,
        client_fee, bro_fee, platform_revenue
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)`,
    ).bind(
      id,
      title,
      description,
      category,
      city,
      neighborhood,
      split.basePrice,
      estimatedHours,
      urgency,
      preferredSlot,
      body.toolsProvided ? 1 : 0,
      body.isRecurringHost ? 1 : 0,
      user.id,
      split.clientFee,
      split.broFee,
      split.platformRevenue,
    ),
  ]

  validPhotos.forEach((dataUrl, idx) => {
    stmts.push(
      c.env.DB.prepare(
        'INSERT INTO task_photos (id, task_id, data_url, sort_order) VALUES (?, ?, ?, ?)',
      ).bind(`ph-${crypto.randomUUID().slice(0, 10)}`, id, dataUrl, idx),
    )
  })

  await c.env.DB.batch(stmts)

  const publicUrl = c.env.APP_PUBLIC_URL || new URL(c.req.url).origin
  const approvedBros = await c.env.DB.prepare(
    `SELECT email FROM users
     WHERE role = 'bro' AND verification_status = 'approved' AND account_status = 'active' AND email != ''
     LIMIT 100`,
  ).all<{ email: string }>()

  const broEmails = (approvedBros.results ?? []).map((r) => r.email)
  if (broEmails.length > 0) {
    c.executionCtx.waitUntil(
      notifyApprovedBrosByEmail(c.env.RESEND_API_KEY, c.env.EMAIL_FROM, broEmails, {
        taskId: id,
        title,
        neighborhood,
        fixedPrice: split.basePrice,
        broNetPayout: split.broNetPayout,
        preferredSlot,
        publicUrl,
      }),
    )
  }

  return c.json({ taskId: id }, 201)
})

app.delete('/api/tasks/:id', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi essere autenticato.' }, 401)

  const taskId = c.req.param('id')
  const task = await c.env.DB.prepare('SELECT id, client_id, status FROM tasks WHERE id = ?')
    .bind(taskId)
    .first<{ id: string; client_id: string; status: string }>()

  if (!task) return c.json({ error: 'Annuncio non trovato.' }, 404)
  if (task.client_id !== user.id && !user.is_admin) {
    return c.json({ error: 'Non hai i permessi per chiudere questo annuncio.' }, 403)
  }
  if (task.status !== 'open' && !user.is_admin) {
    return c.json({ error: 'Puoi annullare solo annunci ancora aperti.' }, 409)
  }

  await c.env.DB.prepare(
    `UPDATE tasks SET status = 'cancelled', updated_at = datetime('now') WHERE id = ?`,
  )
    .bind(taskId)
    .run()

  return c.json({ ok: true })
})

app.post('/api/tasks/:id/apply', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Registrati come Bro per candidarti a questo lavoro.' }, 401)

  if (user.role !== 'bro' && !user.is_admin) {
    return c.json(
      { error: 'Per candidarti ai lavori serve un account Bro verificato con Carta d’Identità.' },
      403,
    )
  }

  if (user.verification_status !== 'approved' && !user.is_admin) {
    return c.json(
      {
        error:
          user.verification_status === 'rejected'
            ? 'La tua verifica documento è stata respinta. Ricarica la Carta d’Identità dal tuo Profilo.'
            : 'Il tuo documento è in fase di verifica dal team BROS. Appena approvato potrai candidarti.',
      },
      403,
    )
  }

  const taskId = c.req.param('id')
  const task = await c.env.DB.prepare('SELECT id, title, client_id, status FROM tasks WHERE id = ?')
    .bind(taskId)
    .first<{ id: string; title: string; client_id: string; status: string }>()

  if (!task) return c.json({ error: 'Annuncio non trovato.' }, 404)
  if (task.status !== 'open') {
    return c.json({ error: 'Questo annuncio non accetta più candidature.' }, 409)
  }
  if (task.client_id === user.id) {
    return c.json({ error: 'Non puoi candidarti al tuo stesso annuncio.' }, 400)
  }

  const body = await c.req.json<{ message?: string; availabilitySlot?: string }>()
  const message = (body.message ?? '').trim()
  const availabilitySlot = (body.availabilitySlot ?? 'Disponibile nella fascia indicata').trim()

  if (message.length < 5) {
    return c.json({ error: 'Scrivi un breve messaggio di presentazione.' }, 400)
  }

  const appId = `app-${crypto.randomUUID().slice(0, 10)}`
  const senderLabel =
    user.bro_type === 'azienda' && user.company_name ? user.company_name : user.name

  try {
    await c.env.DB.batch([
      c.env.DB.prepare(
        `INSERT INTO applications (id, task_id, bro_id, message, availability_slot, status)
         VALUES (?, ?, ?, ?, ?, 'pending')`,
      ).bind(appId, taskId, user.id, message, availabilitySlot),
      buildNotificationStmt(
        c.env.DB,
        task.client_id,
        'new_application',
        `Nuova candidatura da ${senderLabel}`,
        `Disponibilità per "${task.title}" (${availabilitySlot}).`,
        taskId,
      ),
    ])
  } catch {
    return c.json({ error: 'Hai già inviato la tua candidatura per questo annuncio.' }, 409)
  }

  return c.json({ applicationId: appId }, 201)
})

app.delete('/api/tasks/:id/apply', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi essere autenticato.' }, 401)
  const taskId = c.req.param('id')

  await c.env.DB.prepare(
    `DELETE FROM applications WHERE task_id = ? AND bro_id = ? AND status = 'pending'`,
  )
    .bind(taskId, user.id)
    .run()

  return c.json({ ok: true })
})

app.post('/api/tasks/:id/accept', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi essere autenticato.' }, 401)

  const taskId = c.req.param('id')
  const body = await c.req.json<{ broId?: string }>()
  const broId = body.broId ?? ''

  const task = await c.env.DB.prepare(
    'SELECT id, title, client_id, city, fixed_price, status FROM tasks WHERE id = ?',
  )
    .bind(taskId)
    .first<{
      id: string
      title: string
      client_id: string
      city: string
      fixed_price: number
      status: string
    }>()

  if (!task) return c.json({ error: 'Annuncio non trovato.' }, 404)
  if (task.client_id !== user.id) {
    return c.json({ error: 'Solo chi ha pubblicato l’annuncio può scegliere il Bro.' }, 403)
  }
  if (task.status !== 'open') {
    return c.json({ error: 'Questo annuncio è già stato assegnato.' }, 409)
  }

  const chosenApp = await c.env.DB.prepare(
    `SELECT a.id, u.name AS bro_name, u.email AS bro_email, u.company_name, u.bro_type
     FROM applications a
     JOIN users u ON u.id = a.bro_id
     WHERE a.task_id = ? AND a.bro_id = ?`,
  )
    .bind(taskId, broId)
    .first<{
      id: string
      bro_name: string
      bro_email: string
      company_name: string
      bro_type: string
    }>()

  if (!chosenApp) return c.json({ error: 'Candidatura Bro non trovata.' }, 404)

  const feeConfig = await getPlatformFeeConfig(c.env.DB)
  const split = calculateSplitFee(task.fixed_price, feeConfig)
  const escrowRef = generateEscrowRef(task.city)
  const msgId = `msg-${crypto.randomUUID().slice(0, 10)}`
  const chosenDisplay =
    chosenApp.bro_type === 'azienda' && chosenApp.company_name
      ? chosenApp.company_name
      : chosenApp.bro_name.split(' ')[0]

  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE tasks
       SET status = 'assigned', assigned_bro_id = ?, escrow_ref = ?,
           client_fee = ?, bro_fee = ?, platform_revenue = ?, updated_at = datetime('now')
       WHERE id = ?`,
    ).bind(broId, escrowRef, split.clientFee, split.broFee, split.platformRevenue, taskId),
    c.env.DB.prepare(
      `UPDATE applications
       SET status = CASE WHEN bro_id = ? THEN 'accepted' ELSE 'rejected' END
       WHERE task_id = ?`,
    ).bind(broId, taskId),
    c.env.DB.prepare(
      'INSERT INTO messages (id, task_id, sender_id, body) VALUES (?, ?, ?, ?)',
    ).bind(msgId, taskId, user.id, `Confermato ${chosenDisplay}! Prenotazione ${escrowRef} attiva.`),
    buildNotificationStmt(
      c.env.DB,
      broId,
      'task_assigned',
      `Sei stato scelto per "${task.title}"!`,
      `Codice ${escrowRef} attivo. Apri la chat su BROS per coordinarti.`,
      taskId,
    ),
  ])

  const publicUrl = c.env.APP_PUBLIC_URL || new URL(c.req.url).origin
  const taskUrl = `${publicUrl.replace(/\/$/, '')}/?annuncio=${encodeURIComponent(taskId)}`
  c.executionCtx.waitUntil(
    sendEmailNotification(c.env.RESEND_API_KEY, c.env.EMAIL_FROM, {
      to: chosenApp.bro_email,
      subject: `Sei stato scelto per "${task.title}" · ${escrowRef}`,
      text: `Ciao ${chosenDisplay}, sei stato scelto su BROS per "${task.title}". Apri la chat qui: ${taskUrl}`,
      html: `<p>Ciao <strong>${chosenDisplay}</strong>, sei stato scelto su BROS per <strong>${task.title}</strong> (${escrowRef}).</p><p><a href="${taskUrl}">Apri l'incarico e la chat</a></p>`,
    }),
  )

  return c.json({ escrowRef })
})

app.post('/api/tasks/:id/messages', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Accedi per inviare messaggi.' }, 401)

  const taskId = c.req.param('id')
  const task = await c.env.DB.prepare(
    'SELECT id, client_id, assigned_bro_id FROM tasks WHERE id = ?',
  )
    .bind(taskId)
    .first<{ id: string; client_id: string; assigned_bro_id: string | null }>()

  if (!task) return c.json({ error: 'Annuncio non trovato.' }, 404)
  if (user.id !== task.client_id && user.id !== task.assigned_bro_id) {
    return c.json({ error: 'Chat riservata al cliente e al Bro assegnato.' }, 403)
  }

  const body = await c.req.json<{ text?: string }>()
  const text = (body.text ?? '').trim()
  if (!text || text.length > 1000) {
    return c.json({ error: 'Messaggio vuoto o troppo lungo (max 1000 caratteri).' }, 400)
  }

  const msgId = `msg-${crypto.randomUUID().slice(0, 10)}`
  const recipientId = user.id === task.client_id ? task.assigned_bro_id : task.client_id

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare(
      'INSERT INTO messages (id, task_id, sender_id, body) VALUES (?, ?, ?, ?)',
    ).bind(msgId, taskId, user.id, text),
  ]
  if (recipientId) {
    stmts.push(
      buildNotificationStmt(
        c.env.DB,
        recipientId,
        'new_message',
        `Messaggio da ${user.name}`,
        text.slice(0, 90),
        taskId,
      ),
    )
  }

  await c.env.DB.batch(stmts)
  return c.json({ messageId: msgId }, 201)
})

app.post('/api/tasks/:id/mark-done', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi essere autenticato.' }, 401)

  const taskId = c.req.param('id')
  const task = await c.env.DB.prepare(
    'SELECT id, title, client_id, assigned_bro_id, status FROM tasks WHERE id = ?',
  )
    .bind(taskId)
    .first<{
      id: string
      title: string
      client_id: string
      assigned_bro_id: string | null
      status: string
    }>()

  if (!task) return c.json({ error: 'Annuncio non trovato.' }, 404)
  if (task.assigned_bro_id !== user.id) {
    return c.json({ error: 'Solo il Bro assegnato può segnare il lavoro come terminato.' }, 403)
  }
  if (task.status !== 'assigned') {
    return c.json({ error: 'Stato del lavoro non compatibile.' }, 409)
  }

  const msgId = `msg-${crypto.randomUUID().slice(0, 10)}`
  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE tasks SET status = 'awaiting_release', updated_at = datetime('now') WHERE id = ?`,
    ).bind(taskId),
    c.env.DB.prepare(
      'INSERT INTO messages (id, task_id, sender_id, body) VALUES (?, ?, ?, ?)',
    ).bind(
      msgId,
      taskId,
      user.id,
      'Lavoro completato! Quando hai verificato tutto puoi confermare e rilasciare la recensione.',
    ),
    buildNotificationStmt(
      c.env.DB,
      task.client_id,
      'work_done',
      `${user.name} ha completato il lavoro`,
      `Verifica "${task.title}" e conferma il completamento.`,
      taskId,
    ),
  ])

  return c.json({ ok: true })
})

app.post('/api/tasks/:id/release', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi essere autenticato.' }, 401)

  const taskId = c.req.param('id')
  const task = await c.env.DB.prepare(
    'SELECT id, title, client_id, assigned_bro_id, status FROM tasks WHERE id = ?',
  )
    .bind(taskId)
    .first<{
      id: string
      title: string
      client_id: string
      assigned_bro_id: string | null
      status: string
    }>()

  if (!task) return c.json({ error: 'Annuncio non trovato.' }, 404)
  if (task.client_id !== user.id) {
    return c.json({ error: 'Solo il cliente può confermare il completamento.' }, 403)
  }
  if (!task.assigned_bro_id || (task.status !== 'assigned' && task.status !== 'awaiting_release')) {
    return c.json({ error: 'Questo lavoro non può essere chiuso nello stato attuale.' }, 409)
  }

  const body = await c.req.json<{ rating?: number; comment?: string }>()
  const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)))
  const comment = (body.comment ?? '').trim() || 'Lavoro svolto benissimo, puntuale e consigliato!'
  const reviewId = `rev-${crypto.randomUUID().slice(0, 10)}`

  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE tasks SET status = 'completed', updated_at = datetime('now') WHERE id = ?`,
    ).bind(taskId),
    c.env.DB.prepare(
      'INSERT INTO reviews (id, task_id, reviewer_id, bro_id, rating, comment) VALUES (?, ?, ?, ?, ?, ?)',
    ).bind(reviewId, taskId, user.id, task.assigned_bro_id, rating, comment),
    c.env.DB.prepare(
      `UPDATE users
       SET completed_jobs = completed_jobs + 1,
           rating_avg = ((rating_avg * rating_count) + ?) / (rating_count + 1),
           rating_count = rating_count + 1
       WHERE id = ?`,
    ).bind(rating, task.assigned_bro_id),
    buildNotificationStmt(
      c.env.DB,
      task.assigned_bro_id,
      'payment_released',
      `Lavoro confermato + ${rating}★ ricevute!`,
      `${user.name} ha confermato "${task.title}" e pubblicato la tua recensione.`,
      taskId,
    ),
  ])

  return c.json({ ok: true })
})

// ======================== PROTECTED ADMIN DASHBOARD (SEPARATED BROS & CLIENTS + KYC) ========================

app.get('/api/admin/overview', async (c) => {
  const user = c.get('user')
  if (!user || !user.is_admin) {
    return c.json({ error: 'Accesso riservato agli amministratori BROS.' }, 403)
  }

  const [brosQuery, clientsQuery, tasksQuery] = await Promise.all([
    c.env.DB.prepare(
      `SELECT id, name, email, phone, neighborhood, specialty, bio, verified, is_admin,
              rating_avg, completed_jobs, bro_type, company_name, vat_number,
              verification_status, verification_note, id_document_front, id_document_back,
              account_status, created_at
       FROM users
       WHERE role = 'bro'
       ORDER BY CASE verification_status WHEN 'pending' THEN 1 WHEN 'rejected' THEN 2 WHEN 'approved' THEN 3 ELSE 4 END ASC, created_at DESC
       LIMIT 150`,
    ).all<{
      id: string
      name: string
      email: string
      phone: string
      neighborhood: string
      specialty: string
      bio: string
      verified: number
      is_admin: number
      rating_avg: number
      completed_jobs: number
      bro_type: 'persona' | 'azienda'
      company_name: string
      vat_number: string
      verification_status: 'none' | 'pending' | 'approved' | 'rejected'
      verification_note: string
      id_document_front: string
      id_document_back: string
      account_status: 'active' | 'suspended'
      created_at: string
    }>(),
    c.env.DB.prepare(
      `SELECT u.id, u.name, u.email, u.phone, u.neighborhood, u.is_admin, u.account_status, u.created_at,
              (SELECT COUNT(*) FROM tasks t WHERE t.client_id = u.id AND t.status != 'cancelled') AS tasks_posted
       FROM users u
       WHERE u.role != 'bro'
       ORDER BY u.created_at DESC
       LIMIT 150`,
    ).all<{
      id: string
      name: string
      email: string
      phone: string
      neighborhood: string
      is_admin: number
      account_status: 'active' | 'suspended'
      created_at: string
      tasks_posted: number
    }>(),
    c.env.DB.prepare(
      `SELECT t.id, t.title, t.city, t.neighborhood, t.fixed_price, t.status, t.escrow_ref,
              t.platform_revenue, t.created_at, u.name AS client_name
       FROM tasks t
       JOIN users u ON u.id = t.client_id
       WHERE t.status != 'cancelled'
       ORDER BY t.created_at DESC
       LIMIT 100`,
    ).all<{
      id: string
      title: string
      city: string
      neighborhood: string
      fixed_price: number
      status: string
      escrow_ref: string | null
      platform_revenue: number
      created_at: string
      client_name: string
    }>(),
  ])

  return c.json({
    bros: (brosQuery.results ?? []).map((b) => ({
      id: b.id,
      name: b.name,
      email: b.email,
      phone: b.phone,
      neighborhood: b.neighborhood,
      specialty: b.specialty,
      bio: b.bio,
      verified: Boolean(b.verified),
      rating: Number(b.rating_avg.toFixed(1)),
      completedJobs: b.completed_jobs,
      broType: b.bro_type === 'azienda' ? 'azienda' : 'persona',
      companyName: b.company_name || '',
      vatNumber: b.vat_number || '',
      verificationStatus: b.verification_status || 'none',
      verificationNote: b.verification_note || '',
      idDocumentFront: b.id_document_front || '',
      idDocumentBack: b.id_document_back || '',
      accountStatus: b.account_status === 'suspended' ? 'suspended' : 'active',
      createdAt: formatRelativeIt(b.created_at),
    })),
    clients: (clientsQuery.results ?? []).map((cl) => ({
      id: cl.id,
      name: cl.name,
      email: cl.email,
      phone: cl.phone,
      neighborhood: cl.neighborhood,
      isAdmin: Boolean(cl.is_admin),
      tasksPosted: cl.tasks_posted,
      accountStatus: cl.account_status === 'suspended' ? 'suspended' : 'active',
      createdAt: formatRelativeIt(cl.created_at),
    })),
    tasks: (tasksQuery.results ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      city: t.city,
      neighborhood: t.neighborhood,
      fixedPrice: t.fixed_price,
      status: t.status,
      escrowRef: t.escrow_ref ?? undefined,
      platformRevenue: t.platform_revenue,
      clientName: t.client_name,
      createdAt: formatRelativeIt(t.created_at),
    })),
  })
})

app.patch('/api/admin/bros/:id/review', async (c) => {
  const user = c.get('user')
  if (!user || !user.is_admin) return c.json({ error: 'Non autorizzato.' }, 403)
  const targetId = c.req.param('id')
  const body = await c.req.json<{ decision?: 'approved' | 'rejected'; note?: string }>()
  const decision = body.decision === 'rejected' ? 'rejected' : 'approved'
  const note = (body.note ?? '').trim()

  const targetUser = await c.env.DB.prepare('SELECT email, name FROM users WHERE id = ?')
    .bind(targetId)
    .first<{ email: string; name: string }>()

  await c.env.DB.batch([
    c.env.DB.prepare(
      `UPDATE users
       SET verification_status = ?, verified = ?, verification_note = ?
       WHERE id = ?`,
    ).bind(decision, decision === 'approved' ? 1 : 0, note, targetId),
    buildNotificationStmt(
      c.env.DB,
      targetId,
      decision === 'approved' ? 'kyc_approved' : 'kyc_rejected',
      decision === 'approved'
        ? 'Identità verificata! Ora sei un Bro attivo'
        : 'Verifica Carta d’Identità da ripetere',
      decision === 'approved'
        ? 'Il tuo profilo Bro è stato approvato: puoi candidarti subito agli annunci in bacheca.'
        : note || 'Carica una foto più nitida della Carta d’Identità dal tuo Profilo.',
    ),
  ])

  if (targetUser?.email) {
    const publicUrl = c.env.APP_PUBLIC_URL || new URL(c.req.url).origin
    c.executionCtx.waitUntil(
      sendEmailNotification(c.env.RESEND_API_KEY, c.env.EMAIL_FROM, {
        to: targetUser.email,
        subject:
          decision === 'approved'
            ? 'BROS · Identità verificata! Ora sei un Bro attivo'
            : 'BROS · Verifica Carta d’Identità da ripetere',
        text:
          decision === 'approved'
            ? `Ciao ${targetUser.name}, la tua Carta d’Identità è stata approvata! Accedi a BROS per candidarti agli annunci: ${publicUrl}`
            : `Ciao ${targetUser.name}, la verifica del documento è stata respinta (${note || 'foto non leggibile'}). Accedi al tuo profilo per ricaricarla: ${publicUrl}`,
        html:
          decision === 'approved'
            ? `<p>Ciao <strong>${targetUser.name}</strong>, la tua Carta d’Identità è stata approvata! Ora puoi candidarti agli annunci su <a href="${publicUrl}">BROS</a>.</p>`
            : `<p>Ciao <strong>${targetUser.name}</strong>, la verifica del documento è da ripetere (${note || 'foto non leggibile'}). Accedi al profilo su <a href="${publicUrl}">BROS</a> per ricaricare la Carta d’Identità.</p>`,
      }),
    )
  }

  console.log(JSON.stringify({ event: 'admin_bro_kyc_review', targetId, decision, by: user.id }))
  return c.json({ ok: true })
})

app.patch('/api/admin/users/:id/status', async (c) => {
  const user = c.get('user')
  if (!user || !user.is_admin) return c.json({ error: 'Non autorizzato.' }, 403)
  const targetId = c.req.param('id')
  if (targetId === user.id) {
    return c.json({ error: 'Non puoi sospendere il tuo stesso account admin.' }, 400)
  }

  const body = await c.req.json<{ status?: 'active' | 'suspended' }>()
  const nextStatus = body.status === 'suspended' ? 'suspended' : 'active'

  const stmts: D1PreparedStatement[] = [
    c.env.DB.prepare('UPDATE users SET account_status = ? WHERE id = ?').bind(nextStatus, targetId),
  ]
  if (nextStatus === 'suspended') {
    stmts.push(c.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(targetId))
  }

  await c.env.DB.batch(stmts)
  return c.json({ ok: true })
})

app.put('/api/settings/fees', async (c) => {
  const user = c.get('user')
  if (!user || !user.is_admin) {
    return c.json({ error: 'Solo l’amministratore BROS può aggiornare le commissioni globali.' }, 403)
  }

  const body = await c.req.json<Partial<FeeConfig>>()
  const validated = parseFeeConfig(JSON.stringify(body))

  await c.env.DB.prepare(
    `INSERT INTO platform_settings (key, value, updated_at)
     VALUES ('fee_config', ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
  )
    .bind(JSON.stringify(validated))
    .run()

  return c.json({ feeConfig: validated })
})

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<AppBindings>
