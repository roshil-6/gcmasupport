'use client'

import { useState } from 'react'
import { adminFileHref, type StoredFileValue } from '@/lib/upload-file-value'

/** Picture types every browser can show. HEIC, PDF, Word and video keep the link only. */
const PREVIEW_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
/** Larger pictures are opened with the link, to keep the page quick. */
const PREVIEW_MAX_BYTES = 15 * 1024 * 1024

/** Small picture of an uploaded file, loaded through the admin-only file route. */
export default function FilePreview({ file }: { file: StoredFileValue }) {
  const [failed, setFailed] = useState(false)
  if (!PREVIEW_TYPES.has(file.contentType.toLowerCase()) || file.size > PREVIEW_MAX_BYTES) return null
  if (failed) return <p className="text-sm font-medium text-red-700">Preview could not be loaded. Try the link.</p>

  const href = adminFileHref(file)
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="block w-fit">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={href}
        alt={`Preview of ${file.filename}`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="max-h-48 max-w-full rounded-lg border border-[#35063e]/25 bg-white object-contain"
      />
    </a>
  )
}
