import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/admin-auth'
import { getServiceStatus, resolveIncidents } from '@/lib/service-status'
import { countNewSubmissions } from '@/lib/submissions'

export const runtime = 'nodejs'

/** Everything the admin notification bar shows. */
export async function GET() {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const status = await getServiceStatus()
  let fresh: { count: number; latestAt: string | null } | null = null
  if (status.database === 'ok' || status.database === 'local') {
    try {
      fresh = await countNewSubmissions()
    } catch (error) {
      console.error('Could not count new submissions:', error)
    }
  }
  return NextResponse.json({ ...status, newSubmissions: fresh }, { headers: { 'Cache-Control': 'no-store' } })
}

/** Mark service problems as handled. */
export async function PATCH(request: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = await request.json().catch(() => null)
  const ids = body?.ids
  if (!Array.isArray(ids) || ids.length > 100 || !ids.every((id) => typeof id === 'string')) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }
  try {
    await resolveIncidents(ids)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Could not resolve incidents:', error)
    return NextResponse.json({ error: 'Could not update' }, { status: 503 })
  }
}
