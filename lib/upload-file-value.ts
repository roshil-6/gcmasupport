/**
 * Client-safe helpers for values produced by `storeUpload` (no Node APIs).
 */

export type StoredFileValue = {
  filename: string
  size: number
  contentType: string
  storage: 'vercel-blob' | 'local'
  /** Vercel Blob access level. Missing on older rows, which were all public. */
  access?: 'public' | 'private'
  url?: string
  pathname?: string
  localRelativePath?: string
}

/** Only https links on Vercel Blob hosts count as uploaded files (blocks javascript: and look-alike links). */
export function isTrustedBlobUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && u.hostname.endsWith('.blob.vercel-storage.com')
  } catch {
    return false
  }
}

/** Private Blob stores serve files from a `.private.` host. */
export function blobAccessOf(v: { access?: unknown; url?: unknown }): 'public' | 'private' {
  if (v.access === 'private' || v.access === 'public') return v.access
  try {
    return new URL(String(v.url)).hostname.includes('.private.') ? 'private' : 'public'
  } catch {
    return 'public'
  }
}

/** Admin-only link that streams an uploaded file through the site (the storage link is never shown). */
export function adminFileHref(v: StoredFileValue): string {
  if (v.storage === 'vercel-blob') return `/api/admin/submission-file?blob=${encodeURIComponent(v.url ?? '')}`
  return `/api/admin/submission-file?rel=${encodeURIComponent(v.localRelativePath ?? '')}`
}

export function isStoredFileValue(v: unknown): v is StoredFileValue {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  if (typeof o.filename !== 'string') return false
  if (o.storage === 'vercel-blob') return isTrustedBlobUrl(o.url)
  if (o.storage === 'local') {
    const p = o.localRelativePath
    return typeof p === 'string' && p.startsWith('data/uploads/') && !p.includes('..')
  }
  return false
}

/** Legacy row: only filename/size/type, no `storage` field */
export function isLegacyFileMetadataOnly(v: unknown): boolean {
  if (!v || typeof v !== 'object') return false
  const o = v as Record<string, unknown>
  if ('storage' in o) return false
  return typeof o.filename === 'string' && ('size' in o || 'type' in o)
}
