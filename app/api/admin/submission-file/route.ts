import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs/promises'
import path from 'path'
import { get } from '@vercel/blob'
import { resolveSafeUploadFile } from '@/lib/upload-storage'
import { isAdminRequest } from '@/lib/admin-auth'
import { blobAccessOf, isTrustedBlobUrl } from '@/lib/upload-file-value'

export const runtime = 'nodejs'

/** Types an admin can view in the browser; anything else downloads. */
const INLINE_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
])

function guessContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  const map: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.heic': 'image/heic',
    '.heif': 'image/heif',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  }
  return map[ext] ?? 'application/octet-stream'
}

function fileHeaders(contentType: string, filename: string): HeadersInit {
  const type = contentType.split(';')[0].trim().toLowerCase()
  const disposition = INLINE_TYPES.has(type) ? 'inline' : 'attachment'
  return {
    'Content-Type': INLINE_TYPES.has(type) ? type : 'application/octet-stream',
    'Content-Disposition': `${disposition}; filename*=UTF-8''${encodeURIComponent(filename)}`,
    'X-Content-Type-Options': 'nosniff',
    // The file can never run scripts or be framed by another site.
    'Content-Security-Policy': "sandbox; default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'",
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
  }
}

/**
 * Admin-only file access. Uploaded documents are never linked directly:
 * - `?blob=<url>` streams a Vercel Blob file (private or older public ones).
 * - `?rel=data/uploads/...` streams a local file (development).
 */
export async function GET(request: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const blobUrl = request.nextUrl.searchParams.get('blob')
  if (blobUrl) {
    if (!isTrustedBlobUrl(blobUrl)) {
      return NextResponse.json({ error: 'Invalid file link' }, { status: 400 })
    }
    const filename = decodeURIComponent(new URL(blobUrl).pathname.split('/').pop() || 'file')
    try {
      if (blobAccessOf({ url: blobUrl }) === 'public') {
        // Older uploads from the public store (possibly a different store than the current token).
        const res = await fetch(blobUrl, { cache: 'no-store' })
        if (!res.ok || !res.body) return NextResponse.json({ error: 'Not found' }, { status: 404 })
        return new NextResponse(res.body, {
          headers: fileHeaders(res.headers.get('content-type') || guessContentType(filename), filename),
        })
      }
      const result = await get(blobUrl, { access: 'private', useCache: false })
      if (!result || result.statusCode !== 200) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
      }
      return new NextResponse(result.stream, {
        headers: fileHeaders(result.blob.contentType || guessContentType(filename), filename),
      })
    } catch (error) {
      console.error('Admin blob file error:', error)
      return NextResponse.json({ error: 'Could not open this file' }, { status: 502 })
    }
  }

  const rel = request.nextUrl.searchParams.get('rel')
  if (!rel?.trim()) {
    return NextResponse.json({ error: 'Missing file' }, { status: 400 })
  }
  const abs = resolveSafeUploadFile(rel)
  if (!abs) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 })
  }
  try {
    const buf = await fs.readFile(abs)
    return new NextResponse(new Uint8Array(buf), { headers: fileHeaders(guessContentType(abs), path.basename(abs)) })
  } catch {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
}
