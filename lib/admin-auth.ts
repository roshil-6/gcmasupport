import 'server-only'

import crypto from 'crypto'
import { cookies } from 'next/headers'

export const ADMIN_COOKIE = 'admin-auth'
/** Admin sessions last 7 days. */
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 7

/**
 * Normalizes admin password from env or login form: trim and strip one pair of
 * outer quotes (common when pasting into Vercel or .env).
 */
export function normalizeAdminPassword(raw: string | undefined | null): string {
  if (raw == null) return ''
  let s = String(raw).trim()
  if (
    (s.startsWith('"') && s.endsWith('"') && s.length >= 2) ||
    (s.startsWith("'") && s.endsWith("'") && s.length >= 2)
  ) {
    s = s.slice(1, -1).trim()
  }
  return s
}

/**
 * The admin password comes from the ADMIN_PASSWORD env var, with a built-in
 * fallback kept for now. TODO (next update): remove the fallback.
 */
export function getConfiguredAdminPassword(): string {
  return normalizeAdminPassword(process.env.ADMIN_PASSWORD || 'senorateam000')
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb)
}

export function isCorrectAdminPassword(submitted: string): boolean {
  const expected = getConfiguredAdminPassword()
  if (!expected || !submitted) return false
  // Hash both so the comparison takes the same time whatever the length.
  const h = (s: string) => crypto.createHash('sha256').update(s).digest('hex')
  return safeEqual(h(submitted), h(expected))
}

/** Signing key: ADMIN_SESSION_SECRET if set, else derived from the password (changing it logs everyone out). */
function sessionKey(): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim()
  const password = getConfiguredAdminPassword()
  if (!secret && !password) return ''
  return `${secret ?? ''}|${password}`
}

function sign(payload: string, key: string): string {
  return crypto.createHmac('sha256', key).update(payload).digest('base64url')
}

/** A signed, expiring session token. The cookie never holds the password itself. */
export function createAdminSessionToken(): string {
  const key = sessionKey()
  const payload = `${Math.floor(Date.now() / 1000) + ADMIN_SESSION_SECONDS}.${crypto.randomBytes(12).toString('base64url')}`
  return `${payload}.${sign(payload, key)}`
}

export function isValidAdminSessionToken(token: string | undefined): boolean {
  const key = sessionKey()
  if (!key || !token) return false
  const i = token.lastIndexOf('.')
  if (i <= 0) return false
  const payload = token.slice(0, i)
  const exp = Number(payload.split('.')[0])
  if (!Number.isFinite(exp) || exp < Date.now() / 1000) return false
  return safeEqual(token.slice(i + 1), sign(payload, key))
}

/** True when the request carries a valid admin session cookie. */
export async function isAdminRequest(): Promise<boolean> {
  const cookieStore = await cookies()
  return isValidAdminSessionToken(cookieStore.get(ADMIN_COOKIE)?.value)
}
