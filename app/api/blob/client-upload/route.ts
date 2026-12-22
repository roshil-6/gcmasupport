import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'
import { NextResponse } from 'next/server'
import { BLOB_ALLOWED_CONTENT_TYPES, BLOB_MAX_BYTES } from '@/lib/allowed-uploads'
import { isSubmissionType } from '@/lib/submission-types'
import { clientIp, rateLimit } from '@/lib/rate-limit'
import { notifyStaff } from '@/lib/submission-api-errors'

/** Upload paths look like submissions/<form type>/<field>/<file>. */
function isAllowedUploadPath(pathname: string): boolean {
  const parts = pathname.split('/')
  return (
    parts.length === 4 &&
    parts[0] === 'submissions' &&
    isSubmissionType(parts[1]) &&
    /^[A-Za-z0-9_-]{1,40}$/.test(parts[2]) &&
    /^[A-Za-z0-9._-]{1,200}$/.test(parts[3]) &&
    !pathname.includes('..')
  )
}

export const runtime = 'nodejs'

export async function POST(request: Request): Promise<NextResponse> {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim()
  if (!token) {
    notifyStaff('uploads', 'File upload could not start')
    return NextResponse.json({ error: 'Blob storage is not configured.' }, { status: 503 })
  }

  const body = (await request.json().catch(() => null)) as HandleUploadBody | null
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  // Only this site's forms may ask for upload tokens, and not too often.
  if (body.type === 'blob.generate-client-token') {
    const origin = request.headers.get('origin')
    const host = request.headers.get('host')
    if (origin && host && new URL(origin).host !== host) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (!rateLimit(`upload:${clientIp(request)}`, 30, 10 * 60_000)) {
      return NextResponse.json({ error: 'Too many uploads. Please wait a few minutes.' }, { status: 429 })
    }
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      token,
      onBeforeGenerateToken: async (pathname) => {
        if (!isAllowedUploadPath(pathname)) {
          throw new Error('Invalid upload path')
        }
        return {
          allowedContentTypes: BLOB_ALLOWED_CONTENT_TYPES,
          maximumSizeInBytes: BLOB_MAX_BYTES,
          addRandomSuffix: true,
        }
      },
      onUploadCompleted: async () => {
        /* Optional: log or notify */
      },
    })

    return NextResponse.json(jsonResponse)
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Upload token failed'
    return NextResponse.json({ error: msg }, { status: 400 })
  }
}
