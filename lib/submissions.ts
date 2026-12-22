import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import type { SubmissionType } from './submission-types'
import { SUBMISSION_TYPES } from './submission-types'
import { ensureSubmissionsSchema, getSql } from './db'
import { MissingDatabaseUrlError } from './submission-api-errors'
import { sanitizeSubmissionData } from './sanitize-submission'

export type { SubmissionType }
export {
  SUBMISSION_TYPES,
  SUBMISSION_TYPE_LABELS,
  getSubmissionTypeLabel,
  isSubmissionType,
} from './submission-types'

const DATA_DIR = path.join(process.cwd(), 'data')

/**
 * JSON files under data/ are for local development only. A production site, on
 * any host, must use Postgres (Railway): it reports an error rather than
 * quietly keeping someone's form in a file.
 */
const LOCAL_FILES_ALLOWED = process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1'

/** The Postgres client, or null when local JSON files may be used instead. */
function getSubmissionsDb() {
  const db = getSql()
  if (!db && !LOCAL_FILES_ALLOWED) throw new MissingDatabaseUrlError()
  return db
}

// Ensure data directory exists (local / file-only mode)
if (LOCAL_FILES_ALLOWED && !fs.existsSync(DATA_DIR)) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  } catch {
    /* read-only file system: DATABASE_URL mode skips files */
  }
}

export interface Submission {
  id: string
  type: SubmissionType
  data: Record<string, any>
  submittedAt: string
  status?: 'pending' | 'reviewed' | 'resolved'
}

const getFilePath = (type: SubmissionType) => {
  return path.join(DATA_DIR, `${type}.json`)
}

/** File name is canonical for admin filters (embedded `type` may be missing or wrong on legacy rows). */
function normalizeSubmissionsFromFile(
  fileType: SubmissionType,
  rawList: unknown
): Submission[] {
  if (!Array.isArray(rawList)) {
    return []
  }
  return rawList.map((item) => {
    const s = item as Submission
    return {
      ...s,
      type: fileType,
    }
  })
}

const sortBySubmittedDesc = (a: Submission, b: Submission) =>
  new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()

function parseSubmissionData(raw: unknown): Record<string, any> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return { ...(raw as Record<string, any>) }
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, any>
      }
    } catch {
      /* ignore */
    }
  }
  return {}
}

function mapDbRow(r: Record<string, unknown>): Submission {
  const id = String(r.id ?? '')
  const type = String(r.type ?? '') as SubmissionType
  const data = parseSubmissionData(r.data)
  const st = r.submitted_at
  const submittedAt =
    st instanceof Date ? st.toISOString() : String(st ?? new Date().toISOString())
  const statusRaw = r.status
  const status =
    statusRaw === 'pending' || statusRaw === 'reviewed' || statusRaw === 'resolved'
      ? statusRaw
      : 'pending'
  return {
    id,
    type,
    data,
    submittedAt,
    status,
  }
}

function saveSubmissionToFile(submission: Submission): void {
  const filePath = getFilePath(submission.type)
  let submissions: Submission[] = []

  if (fs.existsSync(filePath)) {
    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8')
      submissions = JSON.parse(fileContent)
    } catch (error) {
      console.error('Error reading submissions file:', error)
      submissions = []
    }
  }

  submissions.push(submission)
  fs.writeFileSync(filePath, JSON.stringify(submissions, null, 2), 'utf-8')
}

export async function saveSubmission(
  type: SubmissionType,
  data: Record<string, any>
): Promise<Submission> {
  const submission: Submission = {
    id: `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`,
    type,
    data: sanitizeSubmissionData(data),
    submittedAt: new Date().toISOString(),
    status: 'pending',
  }

  const db = getSubmissionsDb()
  if (!db) {
    saveSubmissionToFile(submission)
    return submission
  }

  // Try twice: a brief database hiccup should not lose someone's form.
  for (let attempt = 1; ; attempt++) {
    try {
      await ensureSubmissionsSchema(db)
      await db`
        INSERT INTO submissions (id, type, data, submitted_at, status)
        VALUES (
          ${submission.id},
          ${submission.type},
          ${db.json(submission.data as Parameters<typeof db.json>[0])},
          ${submission.submittedAt},
          ${submission.status ?? 'pending'}
        )
        ON CONFLICT (id) DO NOTHING
      `
      break
    } catch (err) {
      console.error(`Postgres saveSubmission error (attempt ${attempt}):`, err)
      if (attempt >= 2) throw err
      await new Promise((r) => setTimeout(r, 600))
    }
  }
  return submission
}

export type GetSubmissionsResult = {
  submissions: Submission[]
  storageBackend: 'postgres' | 'local_json'
}

export async function getSubmissions(type?: SubmissionType): Promise<GetSubmissionsResult> {
  const db = getSubmissionsDb()
  if (db) {
    try {
      await ensureSubmissionsSchema(db)
      const rows = type
        ? await db`
            SELECT id, type, data, submitted_at, status
            FROM submissions
            WHERE type = ${type}
            ORDER BY submitted_at DESC
          `
        : await db`
            SELECT id, type, data, submitted_at, status
            FROM submissions
            ORDER BY submitted_at DESC
          `
      return {
        submissions: rows.map((r) => mapDbRow(r as Record<string, unknown>)),
        storageBackend: 'postgres',
      }
    } catch (err) {
      console.error('Postgres getSubmissions error:', err)
      if (!LOCAL_FILES_ALLOWED) {
        throw err
      }
      /* Local dev: unreachable DB (e.g. railway.internal) — show admin data from JSON files */
    }
  }

  if (type) {
    const filePath = getFilePath(type)
    if (!fs.existsSync(filePath)) {
      return { submissions: [], storageBackend: 'local_json' }
    }
    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8')
      const parsed = JSON.parse(fileContent)
      return {
        submissions: normalizeSubmissionsFromFile(type, parsed).sort(sortBySubmittedDesc),
        storageBackend: 'local_json',
      }
    } catch (error) {
      console.error('Error reading submissions file:', error)
      return { submissions: [], storageBackend: 'local_json' }
    }
  }

  const allSubmissions: Submission[] = []
  SUBMISSION_TYPES.forEach((t) => {
    const filePath = getFilePath(t)
    if (fs.existsSync(filePath)) {
      try {
        const fileContent = fs.readFileSync(filePath, 'utf-8')
        const parsed = JSON.parse(fileContent)
        allSubmissions.push(...normalizeSubmissionsFromFile(t, parsed))
      } catch (error) {
        console.error(`Error reading ${t} submissions:`, error)
      }
    }
  })
  return {
    submissions: allSubmissions.sort(sortBySubmittedDesc),
    storageBackend: 'local_json',
  }
}

/** Submissions no staff member has attended to yet (still pending). */
export async function countNewSubmissions(): Promise<{ count: number; latestAt: string | null }> {
  const db = getSubmissionsDb()
  if (db) {
    await ensureSubmissionsSchema(db)
    const [row] = await db`
      SELECT count(*)::int AS n, max(submitted_at) AS latest
      FROM submissions
      WHERE status IS NULL OR status = 'pending'
    `
    return { count: Number(row.n), latestAt: row.latest ? new Date(row.latest).toISOString() : null }
  }
  const { submissions } = await getSubmissions()
  const fresh = submissions.filter((s) => (s.status ?? 'pending') === 'pending')
  return { count: fresh.length, latestAt: fresh[0]?.submittedAt ?? null }
}

export async function updateSubmissionStatus(
  type: SubmissionType,
  id: string,
  status: 'pending' | 'reviewed' | 'resolved'
): Promise<boolean> {
  const db = getSubmissionsDb()
  if (db) {
    await ensureSubmissionsSchema(db)
    const rows = await db`
      UPDATE submissions
      SET status = ${status}
      WHERE id = ${id} AND type = ${type}
      RETURNING id
    `
    return rows.length > 0
  }

  const filePath = getFilePath(type)
  if (!fs.existsSync(filePath)) {
    return false
  }
  try {
    const fileContent = fs.readFileSync(filePath, 'utf-8')
    const submissions: Submission[] = JSON.parse(fileContent)
    const submission = submissions.find((s) => s.id === id)
    if (submission) {
      submission.status = status
      fs.writeFileSync(filePath, JSON.stringify(submissions, null, 2), 'utf-8')
      return true
    }
    return false
  } catch (error) {
    console.error('Error updating submission:', error)
    return false
  }
}

export async function deleteSubmission(
  type: SubmissionType,
  id: string
): Promise<boolean> {
  const db = getSubmissionsDb()
  if (db) {
    await ensureSubmissionsSchema(db)
    const rows = await db`
      DELETE FROM submissions
      WHERE id = ${id} AND type = ${type}
      RETURNING id
    `
    return rows.length > 0
  }

  const filePath = getFilePath(type)
  if (!fs.existsSync(filePath)) {
    return false
  }
  try {
    const fileContent = fs.readFileSync(filePath, 'utf-8')
    const submissions: Submission[] = JSON.parse(fileContent)
    const filtered = submissions.filter((s) => s.id !== id)
    fs.writeFileSync(filePath, JSON.stringify(filtered, null, 2), 'utf-8')
    return true
  } catch (error) {
    console.error('Error deleting submission:', error)
    return false
  }
}
