import 'server-only'

import crypto from 'crypto'
import { list } from '@vercel/blob'
import { getSql } from './db'

/**
 * Service problems shown to staff in the admin notification bar. Nothing here
 * may ever stop a form from being saved: every failure is caught.
 */

export type ServiceKind = 'database' | 'uploads'
/** `local` = test mode on a developer's computer, where files are used instead. */
export type ServiceState = 'ok' | 'down' | 'missing' | 'local'
export type Incident = { id: string; kind: ServiceKind; detail: string; occurredAt: string }

type Db = NonNullable<ReturnType<typeof getSql>>

const IS_LIVE = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'
const REPEAT_MS = 5 * 60_000
const CHECK_TIMEOUT_MS = 8_000
const UPLOADS_CHECK_MS = 10 * 60_000

/** Problems not written to the database yet, e.g. because it was the database that failed. */
const unsaved: Incident[] = []
const lastRecorded = new Map<string, number>()

let tableReady: Promise<unknown> | null = null
function ensureIncidentsTable(db: Db) {
  tableReady ??= db`
    CREATE TABLE IF NOT EXISTS service_incidents (
      id text PRIMARY KEY,
      kind text NOT NULL,
      detail text NOT NULL,
      occurred_at timestamptz NOT NULL,
      resolved_at timestamptz
    )
  `.catch((e: unknown) => {
    tableReady = null
    throw e
  })
  return tableReady
}

async function saveUnsaved(db: Db): Promise<void> {
  if (!unsaved.length) return
  await ensureIncidentsTable(db)
  for (const i of [...unsaved]) {
    await db`
      INSERT INTO service_incidents (id, kind, detail, occurred_at)
      VALUES (${i.id}, ${i.kind}, ${i.detail}, ${i.occurredAt})
      ON CONFLICT (id) DO NOTHING
    `
    const at = unsaved.indexOf(i)
    if (at >= 0) unsaved.splice(at, 1)
  }
}

/** Remember that a visitor hit a problem. Repeats within five minutes count once. */
export async function recordIncident(kind: ServiceKind, detail: string): Promise<void> {
  const key = `${kind}|${detail}`
  const now = Date.now()
  if (now - (lastRecorded.get(key) ?? 0) < REPEAT_MS) return
  lastRecorded.set(key, now)
  unsaved.push({ id: crypto.randomUUID(), kind, detail, occurredAt: new Date(now).toISOString() })
  if (unsaved.length > 50) unsaved.shift()
  try {
    const db = getSql()
    if (db) await saveUnsaved(db)
  } catch (error) {
    console.error('Could not store service incident yet:', error)
  }
}

function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  return Promise.race([
    work,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Check timed out')), CHECK_TIMEOUT_MS)
    }),
  ]).finally(() => clearTimeout(timer))
}

async function checkDatabase(): Promise<ServiceState> {
  const db = getSql()
  if (!db) return IS_LIVE ? 'missing' : 'local'
  try {
    await withTimeout(db`SELECT 1`)
    return 'ok'
  } catch (error) {
    console.error('Database check failed:', error)
    return 'down'
  }
}

let uploadsCheck: { at: number; state: ServiceState } | null = null
async function checkUploads(): Promise<ServiceState> {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim()
  if (!token) return IS_LIVE ? 'missing' : 'local'
  // A working result is reused for a while: the bar refreshes every minute.
  if (uploadsCheck?.state === 'ok' && Date.now() - uploadsCheck.at < UPLOADS_CHECK_MS) return 'ok'
  let state: ServiceState = 'ok'
  try {
    await withTimeout(list({ token, limit: 1 }))
  } catch (error) {
    console.error('File storage check failed:', error)
    state = 'down'
  }
  uploadsCheck = { at: Date.now(), state }
  return state
}

export async function getServiceStatus(): Promise<{
  database: ServiceState
  uploads: ServiceState
  incidents: Incident[]
}> {
  const [database, uploads] = await Promise.all([checkDatabase(), checkUploads()])
  let incidents: Incident[] = [...unsaved]
  const db = getSql()
  if (database === 'ok' && db) {
    try {
      await ensureIncidentsTable(db)
      await saveUnsaved(db)
      const rows = await db`
        SELECT id, kind, detail, occurred_at
        FROM service_incidents
        WHERE resolved_at IS NULL
        ORDER BY occurred_at DESC
        LIMIT 20
      `
      incidents = rows.map((r) => ({
        id: String(r.id),
        kind: r.kind === 'uploads' ? 'uploads' : 'database',
        detail: String(r.detail),
        occurredAt: new Date(r.occurred_at).toISOString(),
      }))
    } catch (error) {
      console.error('Could not read service incidents:', error)
    }
  }
  return { database, uploads, incidents }
}

/** Staff have dealt with the listed problems. */
export async function resolveIncidents(ids: string[]): Promise<void> {
  for (const id of ids) {
    const at = unsaved.findIndex((i) => i.id === id)
    if (at >= 0) unsaved.splice(at, 1)
  }
  const db = getSql()
  if (!db) return
  await ensureIncidentsTable(db)
  for (const id of ids) {
    await db`UPDATE service_incidents SET resolved_at = ${new Date().toISOString()} WHERE id = ${id}`
  }
}
