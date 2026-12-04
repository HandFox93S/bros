const PBKDF2_ITERATIONS = 100_000
const SESSION_COOKIE_NAME = 'bros_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30 // 30 days

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }
  return diff === 0
}

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16)
  crypto.getRandomValues(salt)
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256,
  )
  return `pbkdf2:${PBKDF2_ITERATIONS}:${toHex(salt)}:${toHex(new Uint8Array(derived))}`
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash.startsWith('pbkdf2:')) return false
  const parts = storedHash.split(':')
  if (parts.length !== 4) return false
  const iterations = Number(parts[1])
  if (!Number.isFinite(iterations) || iterations < 10_000) return false
  const salt = fromHex(parts[2])
  const expected = fromHex(parts[3])

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256,
  )
  return timingSafeEqual(new Uint8Array(derived), expected)
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return toHex(new Uint8Array(digest))
}

export function generateSecureToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return toHex(bytes)
}

export function buildSessionCookie(token: string, isSecure: boolean): string {
  const attrs = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ]
  if (isSecure) attrs.push('Secure')
  return attrs.join('; ')
}

export function buildClearSessionCookie(isSecure: boolean): string {
  const attrs = [`${SESSION_COOKIE_NAME}=`, 'HttpOnly', 'Path=/', 'SameSite=Lax', 'Max-Age=0']
  if (isSecure) attrs.push('Secure')
  return attrs.join('; ')
}

export function readSessionToken(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) return null
  const cookies = cookieHeader.split(';')
  for (const part of cookies) {
    const [rawKey, ...rest] = part.trim().split('=')
    if (rawKey === SESSION_COOKIE_NAME) {
      const value = rest.join('=').trim()
      return value.length >= 32 ? value : null
    }
  }
  return null
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'BR'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function generateEscrowRef(city: string): string {
  const code = city.slice(0, 2).toUpperCase()
  const bytes = new Uint8Array(2)
  crypto.getRandomValues(bytes)
  const num = ((bytes[0] << 8) | bytes[1]) % 9000 + 1000
  return `BROS-${code}-${num}`
}
