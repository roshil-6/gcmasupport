import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  createAdminSessionToken,
  getConfiguredAdminPassword,
  isCorrectAdminPassword,
  normalizeAdminPassword,
} from '@/lib/admin-auth'
import { clientIp, rateLimit } from '@/lib/rate-limit'

export async function POST(request: NextRequest) {
  try {
    // Slow down password guessing: 8 tries per 15 minutes per address.
    if (!rateLimit(`login:${clientIp(request)}`, 8, 15 * 60_000)) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
        { status: 429 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const submitted = normalizeAdminPassword(typeof body?.password === 'string' ? body.password : '')

    if (!getConfiguredAdminPassword()) {
      return NextResponse.json(
        { error: 'Admin login is not configured (set ADMIN_PASSWORD).' },
        { status: 503 }
      )
    }

    if (!isCorrectAdminPassword(submitted)) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 })
    }

    const cookieStore = await cookies()
    cookieStore.set(ADMIN_COOKIE, createAdminSessionToken(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: ADMIN_SESSION_SECONDS,
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Login failed' }, { status: 500 })
  }
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.set(ADMIN_COOKIE, '', {
    path: '/',
    maxAge: 0,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  })
  return NextResponse.json({ success: true })
}
