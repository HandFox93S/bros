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
import { sendTelegramNewTaskAlert } from './telegram'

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
}

type AppBindings = Env & {
  TELEGRAM_BOT_TOKEN?: string
  TELEGRAM_CHAT_ID?: string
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

// Structured request logger + session hydration middleware
app.use('/api/*', async (c, next) => {
  const token = readSessionToken(c.req.header('cookie'))
  let user: UserRow | null = null

  if (token) {
    const tokenHash = await sha256Hex(token)
    const row = await c.env.DB.prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')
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
  return c.json({ ok: check?.ok === 1, cityDefault: c.env.APP_CITY_DEFAULT ?? 'Siracusa' })
})

app.get('/api/bootstrap', async (c) => {
  const user = c.get('user')
  const [feeConfig, stats] = await Promise.all([
    getPlatformFeeConfig(c.env.DB),
    c.env.DB.prepare(
      `SELECT
        (SELECT COUNT(*) FROM users WHERE role IN ('bro', 'both')) AS total_bros,
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM tasks) AS total_tasks,
        (SELECT COUNT(*) FROM tasks WHERE status = 'open') AS open_tasks,
        (SELECT COUNT(*) FROM tasks WHERE status IN ('assigned', 'awaiting_release', 'completed')) AS matched_tasks,
        (SELECT COALESCE(SUM(fixed_price), 0) FROM tasks WHERE status IN ('assigned', 'awaiting_release', 'completed')) AS gmv_eur,
        (SELECT COALESCE(SUM(platform_revenue), 0) FROM tasks WHERE status IN ('assigned', 'awaiting_release', 'completed')) AS revenue_eur`,
    ).first<{
      total_bros: number
      total_users: number
      total_tasks: number
      open_tasks: number
      matched_tasks: number
      gmv_eur: number
      revenue_eur: number
    }>(),
  ])

  return c.json({
    user: user ? serializeUser(user) : null,
    feeConfig,
    stats: {
      totalBros: stats?.total_bros ?? 0,
      totalUsers: stats?.total_users ?? 0,
      totalTasks: stats?.total_tasks ?? 0,
      openTasks: stats?.open_tasks ?? 0,
      matchedTasks: stats?.matched_tasks ?? 0,
      gmvEur: stats?.gmv_eur ?? 0,
      revenueEur: stats?.revenue_eur ?? 0,
    },
  })
})

// ======================== AUTH ========================

app.post('/api/auth/register', async (c) => {
  const body = await c.req.json<{
    name?: string
    email?: string
    phone?: string
    password?: string
    role?: string
    city?: string
    neighborhood?: string
    specialty?: string
    bio?: string
  }>()

  const name = (body.name ?? '').trim()
  const email = (body.email ?? '').trim().toLowerCase()
  const phone = (body.phone ?? '').trim()
  const password = body.password ?? ''
  const role =
    body.role === 'client' || body.role === 'bro' || body.role === 'both' ? body.role : 'both'
  const city = (body.city ?? 'Siracusa').trim() || 'Siracusa'
  const neighborhood = (body.neighborhood ?? 'Ortigia').trim() || 'Centro'
  const specialty = (body.specialty ?? '').trim()
  const bio = (body.bio ?? '').trim()

  if (name.length < 2) return c.json({ error: 'Inserisci il tuo nome e cognome.' }, 400)
  if (!email.includes('@') || email.length < 5) {
    return c.json({ error: 'Inserisci un indirizzo email valido.' }, 400)
  }
  if (password.length < 6) {
    return c.json({ error: 'La password deve avere almeno 6 caratteri.' }, 400)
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

  await c.env.DB.prepare(
    `INSERT INTO users (id, name, email, phone, password_hash, role, city, neighborhood, specialty, bio, avatar_bg, verified)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
  )
    .bind(id, name, email, phone, passwordHash, role, city, neighborhood, specialty, bio, avatarBg)
    .run()

  const created = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?')
    .bind(id)
    .first<UserRow>()
  if (!created) return c.json({ error: 'Impossibile completare la registrazione.' }, 500)

  const token = await createSession(c.env.DB, created.id)
  const isSecure = new URL(c.req.url).protocol === 'https:'
  c.header('Set-Cookie', buildSessionCookie(token, isSecure))

  console.log(JSON.stringify({ event: 'user_registered', userId: created.id, role, city }))
  return c.json({ user: serializeUser(created) }, 201)
})

app.post('/api/auth/login', async (c) => {
  const body = await c.req.json<{ email?: string; password?: string }>()
  const email = (body.email ?? '').trim().toLowerCase()
  const password = body.password ?? ''

  if (!email || !password) {
    return c.json({ error: 'Inserisci email e password.' }, 400)
  }

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first<UserRow>()

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return c.json({ error: 'Email o password non corretti.' }, 401)
  }

  const token = await createSession(c.env.DB, user.id)
  const isSecure = new URL(c.req.url).protocol === 'https:'
  c.header('Set-Cookie', buildSessionCookie(token, isSecure))

  return c.json({ user: serializeUser(user) })
})

app.post('/api/auth/demo-login', async (c) => {
  const body = await c.req.json<{ profile?: 'client' | 'bro' }>()
  const email = body.profile === 'bro' ? 'luca@siracusa.bros' : 'marco@siracusa.bros'

  const user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(email)
    .first<UserRow>()
  if (!user) {
    return c.json({ error: 'Profilo pilota non trovato.' }, 404)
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

// ======================== TASKS ========================

app.get('/api/tasks', async (c) => {
  const user = c.get('user')
  const city = c.req.query('city')
  const category = c.req.query('category')
  const urgency = c.req.query('urgency')
  const onlyOpen = c.req.query('open') === '1'
  const q = (c.req.query('q') ?? '').trim().toLowerCase()
  const mine = c.req.query('mine') === '1'

  const conditions: string[] = ["t.status != 'cancelled'"]
  const params: unknown[] = [user?.id ?? '']

  if (city && city !== 'Tutte le città') {
    conditions.push('t.city = ?')
    params.push(city)
  }
  if (category && category !== 'all') {
    conditions.push('t.category = ?')
    params.push(category)
  }
  if (urgency && urgency !== 'all') {
    conditions.push('t.urgency = ?')
    params.push(urgency)
  }
  if (onlyOpen) {
    conditions.push("t.status = 'open'")
  }
  if (q) {
    conditions.push(
      '(LOWER(t.title) LIKE ? OR LOWER(t.description) LIKE ? OR LOWER(t.neighborhood) LIKE ? OR LOWER(t.city) LIKE ?)',
    )
    const pattern = `%${q}%`
    params.push(pattern, pattern, pattern, pattern)
  }
  if (mine) {
    if (!user) return c.json({ tasks: [] })
    conditions.push(
      '(t.client_id = ? OR t.assigned_bro_id = ? OR EXISTS (SELECT 1 FROM applications a2 WHERE a2.task_id = t.id AND a2.bro_id = ?))',
    )
    params.push(user.id, user.id, user.id)
  }

  const sql = `
    SELECT
      t.*,
      u.name AS client_name,
      u.verified AS client_verified,
      u.phone AS client_phone,
      (SELECT COUNT(*) FROM applications a WHERE a.task_id = t.id) AS applications_count,
      (SELECT a.id FROM applications a WHERE a.task_id = t.id AND a.bro_id = ? LIMIT 1) AS my_application_id
    FROM tasks t
    JOIN users u ON u.id = t.client_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY t.created_at DESC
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
     WHERE t.id = ?
     LIMIT 1`,
  )
    .bind(taskId)
    .first<Omit<TaskListRow, 'applications_count' | 'my_application_id'>>()

  if (!row) return c.json({ error: 'Annuncio non trovato.' }, 404)

  const isClientOwner = user?.id === row.client_id
  const isAssignedBro = Boolean(user && row.assigned_bro_id === user.id)
  const isParticipant = isClientOwner || isAssignedBro
  const contactsUnlocked = row.status !== 'open' && isParticipant

  const appsQuery = await c.env.DB.prepare(
    `SELECT a.*, b.name AS bro_name, b.city AS bro_city, b.neighborhood AS bro_neighborhood,
            b.specialty AS bro_specialty, b.bio AS bro_bio, b.avatar_bg AS bro_avatar_bg,
            b.verified AS bro_verified, b.rating_avg AS bro_rating, b.completed_jobs AS bro_jobs,
            b.phone AS bro_phone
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
      bro_neighborhood: string
      bro_specialty: string
      bro_bio: string
      bro_avatar_bg: string
      bro_verified: number
      bro_rating: number
      bro_jobs: number
      bro_phone: string
    }>()

  const applications = (appsQuery.results ?? []).map((a) => ({
    id: a.id,
    message: a.message,
    availabilitySlot: a.availability_slot,
    status: a.status,
    createdAt: formatRelativeIt(a.created_at),
    bro: {
      id: a.bro_id,
      name: a.bro_name,
      initials: getInitials(a.bro_name),
      avatarBg: a.bro_avatar_bg,
      city: a.bro_city,
      rating: Number(a.bro_rating.toFixed(1)),
      completedJobs: a.bro_jobs,
      verified: Boolean(a.bro_verified),
      specialty: a.bro_specialty || 'Tuttofare verificato BROS',
      bio: a.bro_bio,
      // Phone unlocked ONLY after Escrow assignment for the client!
      phone: contactsUnlocked && a.bro_id === row.assigned_bro_id ? a.bro_phone : undefined,
    },
  }))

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

  const reviewRow = await c.env.DB.prepare(
    'SELECT rating, comment, created_at FROM reviews WHERE task_id = ? LIMIT 1',
  )
    .bind(taskId)
    .first<{ rating: number; comment: string; created_at: string }>()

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
  if (!user) return c.json({ error: 'Accedi o registrati per pubblicare un annuncio.' }, 401)

  const body = await c.req.json<{
    title?: string
    description?: string
    category?: string
    city?: string
    neighborhood?: string
    fixedPrice?: number
    estimatedHours?: number
    urgency?: string
    preferredSlot?: string
    toolsProvided?: boolean
    isRecurringHost?: boolean
  }>()

  const title = (body.title ?? '').trim()
  const description = (body.description ?? '').trim()
  const category = body.category ?? 'montaggio'
  const city = (body.city ?? 'Siracusa').trim() || 'Siracusa'
  const neighborhood = (body.neighborhood ?? 'Ortigia').trim() || 'Centro'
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

  const feeConfig = await getPlatformFeeConfig(c.env.DB)
  const split = calculateSplitFee(fixedPrice, feeConfig)
  const id = `tsk-${crypto.randomUUID().slice(0, 10)}`

  await c.env.DB.prepare(
    `INSERT INTO tasks (
      id, title, description, category, city, neighborhood, fixed_price, estimated_hours,
      urgency, preferred_slot, tools_provided, is_recurring_host, status, client_id,
      client_fee, bro_fee, platform_revenue
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)`,
  )
    .bind(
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
    )
    .run()

  console.log(
    JSON.stringify({
      event: 'task_created',
      taskId: id,
      city,
      neighborhood,
      category,
      fixedPrice: split.basePrice,
    }),
  )

  // Optional zero-cost Telegram alert to local Bros channel
  const publicUrl = c.env.APP_PUBLIC_URL || new URL(c.req.url).origin
  c.executionCtx.waitUntil(
    sendTelegramNewTaskAlert(c.env.TELEGRAM_BOT_TOKEN, c.env.TELEGRAM_CHAT_ID, {
      taskId: id,
      title,
      city,
      neighborhood,
      fixedPrice: split.basePrice,
      broNetPayout: split.broNetPayout,
      preferredSlot,
      publicUrl,
    }),
  )

  return c.json({ taskId: id }, 201)
})

app.post('/api/tasks/:id/apply', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Accedi o registrati come Bro per candidarti.' }, 401)

  const taskId = c.req.param('id')
  const task = await c.env.DB.prepare('SELECT id, client_id, status FROM tasks WHERE id = ?')
    .bind(taskId)
    .first<{ id: string; client_id: string; status: string }>()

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
  try {
    await c.env.DB.prepare(
      `INSERT INTO applications (id, task_id, bro_id, message, availability_slot, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
    )
      .bind(appId, taskId, user.id, message, availabilitySlot)
      .run()
  } catch {
    return c.json({ error: 'Hai già inviato la tua candidatura per questo annuncio.' }, 409)
  }

  console.log(JSON.stringify({ event: 'application_created', taskId, broId: user.id }))
  return c.json({ applicationId: appId }, 201)
})

app.post('/api/tasks/:id/accept', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi essere autenticato.' }, 401)

  const taskId = c.req.param('id')
  const body = await c.req.json<{ broId?: string }>()
  const broId = body.broId ?? ''

  const task = await c.env.DB.prepare(
    'SELECT id, client_id, city, fixed_price, status FROM tasks WHERE id = ?',
  )
    .bind(taskId)
    .first<{ id: string; client_id: string; city: string; fixed_price: number; status: string }>()

  if (!task) return c.json({ error: 'Annuncio non trovato.' }, 404)
  if (task.client_id !== user.id) {
    return c.json({ error: 'Solo chi ha pubblicato l’annuncio può scegliere il Bro.' }, 403)
  }
  if (task.status !== 'open') {
    return c.json({ error: 'Questo annuncio è già stato assegnato.' }, 409)
  }

  const chosenApp = await c.env.DB.prepare(
    `SELECT a.id, u.name AS bro_name
     FROM applications a
     JOIN users u ON u.id = a.bro_id
     WHERE a.task_id = ? AND a.bro_id = ?`,
  )
    .bind(taskId, broId)
    .first<{ id: string; bro_name: string }>()

  if (!chosenApp) return c.json({ error: 'Candidatura Bro non trovata.' }, 404)

  const feeConfig = await getPlatformFeeConfig(c.env.DB)
  const split = calculateSplitFee(task.fixed_price, feeConfig)
  const escrowRef = generateEscrowRef(task.city)
  const msgId = `msg-${crypto.randomUUID().slice(0, 10)}`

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
      `INSERT INTO messages (id, task_id, sender_id, body)
       VALUES (?, ?, ?, ?)`,
    ).bind(
      msgId,
      taskId,
      user.id,
      `Confermato ${chosenApp.bro_name.split(' ')[0]}! Prenotazione protetta ${escrowRef} attiva (€ ${split.clientTotal.toFixed(2)} in Escrow).`,
    ),
  ])

  console.log(
    JSON.stringify({
      event: 'task_assigned_escrow',
      taskId,
      broId,
      escrowRef,
      platformRevenue: split.platformRevenue,
    }),
  )
  return c.json({ escrowRef })
})

app.post('/api/tasks/:id/messages', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Accedi per inviare messaggi.' }, 401)

  const taskId = c.req.param('id')
  const task = await c.env.DB.prepare(
    'SELECT id, client_id, assigned_bro_id, status FROM tasks WHERE id = ?',
  )
    .bind(taskId)
    .first<{ id: string; client_id: string; assigned_bro_id: string | null; status: string }>()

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
  await c.env.DB.prepare(
    'INSERT INTO messages (id, task_id, sender_id, body) VALUES (?, ?, ?, ?)',
  )
    .bind(msgId, taskId, user.id, text)
    .run()

  return c.json({ messageId: msgId }, 201)
})

app.post('/api/tasks/:id/mark-done', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi essere autenticato.' }, 401)

  const taskId = c.req.param('id')
  const task = await c.env.DB.prepare(
    'SELECT id, assigned_bro_id, status FROM tasks WHERE id = ?',
  )
    .bind(taskId)
    .first<{ id: string; assigned_bro_id: string | null; status: string }>()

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
      'Lavoro completato! Quando hai controllato tutto puoi confermare e sbloccare il pagamento.',
    ),
  ])

  return c.json({ ok: true })
})

app.post('/api/tasks/:id/release', async (c) => {
  const user = c.get('user')
  if (!user) return c.json({ error: 'Devi essere autenticato.' }, 401)

  const taskId = c.req.param('id')
  const task = await c.env.DB.prepare(
    'SELECT id, client_id, assigned_bro_id, status FROM tasks WHERE id = ?',
  )
    .bind(taskId)
    .first<{ id: string; client_id: string; assigned_bro_id: string | null; status: string }>()

  if (!task) return c.json({ error: 'Annuncio non trovato.' }, 404)
  if (task.client_id !== user.id) {
    return c.json({ error: 'Solo il cliente può sbloccare il pagamento.' }, 403)
  }
  if (!task.assigned_bro_id || (task.status !== 'assigned' && task.status !== 'awaiting_release')) {
    return c.json({ error: 'Questo lavoro non può essere sbloccato nello stato attuale.' }, 409)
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
  ])

  console.log(
    JSON.stringify({ event: 'task_completed_released', taskId, broId: task.assigned_bro_id, rating }),
  )
  return c.json({ ok: true })
})

// ======================== PLATFORM FEE SETTINGS ========================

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

  console.log(JSON.stringify({ event: 'fee_config_updated', config: validated, by: user.id }))
  return c.json({ feeConfig: validated })
})

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<AppBindings>
