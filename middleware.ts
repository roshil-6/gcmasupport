import { NextResponse, type NextRequest } from 'next/server'
import { clientIp, rateLimit } from '@/lib/rate-limit'

/** Set by the secret staff gesture (5 quick taps on the GCMA logo). */
export const STAFF_COOKIE = 'gcma-staff'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Form submissions: a speed bump against spam (20 per 10 minutes per address).
  if (pathname.startsWith('/api/submissions/')) {
    if (request.method === 'POST' && !rateLimit(`form:${clientIp(request)}`, 20, 10 * 60_000)) {
      return NextResponse.json(
        { success: false, message: 'Too many submissions from your connection. Please try again in a few minutes.' },
        { status: 429 }
      )
    }
    return NextResponse.next()
  }

  // Admin pages are hidden from the public: without the staff cookie (or an
  // admin login) they show the normal "page not found".
  const isStaff = request.cookies.has(STAFF_COOKIE) || request.cookies.has('admin-auth')
  if (isStaff) return NextResponse.next()
  return NextResponse.rewrite(new URL('/__not-found', request.url))
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/submissions/:path*'],
}
