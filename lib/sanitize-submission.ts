import { blobAccessOf, isStoredFileValue } from '@/lib/upload-file-value'

const MAX_FIELDS = 80
const MAX_KEY_LENGTH = 64
const MAX_TEXT_LENGTH = 10_000
const MAX_LIST_ITEMS = 50

/**
 * Keeps only plain form values before a submission is saved: short text,
 * numbers, booleans, lists of text, and uploaded-file records. Anything else
 * (nested objects, fake file links, huge payloads) is dropped.
 */
export function sanitizeSubmissionData(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (!input || typeof input !== 'object' || Array.isArray(input)) return out
  for (const [rawKey, value] of Object.entries(input)) {
    if (Object.keys(out).length >= MAX_FIELDS) break
    const key = String(rawKey).slice(0, MAX_KEY_LENGTH)
    if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') continue
    if (typeof value === 'string') out[key] = value.slice(0, MAX_TEXT_LENGTH)
    else if (typeof value === 'number' && Number.isFinite(value)) out[key] = value
    else if (typeof value === 'boolean' || value === null) out[key] = value
    else if (Array.isArray(value)) {
      out[key] = value
        .filter((v) => typeof v === 'string' || typeof v === 'number')
        .slice(0, MAX_LIST_ITEMS)
        .map((v) => String(v).slice(0, 1000))
    } else if (isStoredFileValue(value)) {
      const f = value
      out[key] = {
        filename: String(f.filename).slice(0, 200),
        size: Number(f.size) || 0,
        contentType: String(f.contentType || 'application/octet-stream').slice(0, 100),
        storage: f.storage,
        ...(f.storage === 'vercel-blob' ? { access: blobAccessOf(f), url: f.url, pathname: f.pathname } : { localRelativePath: f.localRelativePath }),
      }
    }
  }
  return out
}
