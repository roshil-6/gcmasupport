/**
 * Access level for new uploads to Vercel Blob. A Blob store is either public
 * or private, so this must match the store connected to BLOB_READ_WRITE_TOKEN.
 * Set NEXT_PUBLIC_BLOB_ACCESS=private once a private store is connected.
 */
export const BLOB_ACCESS: 'public' | 'private' =
  process.env.NEXT_PUBLIC_BLOB_ACCESS?.trim().toLowerCase() === 'private' ? 'private' : 'public'
