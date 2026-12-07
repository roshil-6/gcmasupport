/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      // Avoid Search Console / crawlers hitting a non-canonical path and getting HTML (404 page)
      { source: '/sitemap', destination: '/sitemap.xml', permanent: true },
      // English classes are for school students; old addresses point to the one page.
      { source: '/english-classes/private-students', destination: '/english-classes/school-students', permanent: true },
      { source: '/english-classes/govt-students', destination: '/english-classes/school-students', permanent: true },
    ]
  },
  poweredByHeader: false,
  async headers() {
    const security = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
      { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
    ]
    return [
      // The admin file route sets its own stricter sandbox policy.
      { source: '/((?!api/admin/submission-file).*)', headers: security },
      { source: '/api/admin/submission-file', headers: security.filter((h) => h.key !== 'Content-Security-Policy') },
      // Keep admin pages and data out of caches and search results.
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
      { source: '/api/admin/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ]
  },
  async rewrites() {
    return [{ source: '/favicon.ico', destination: '/favicon.svg' }]
  },
  /** Windows: reduce stale HMR / missing chunk+CSS during Fast Refresh */
  webpack: (config, { dev }) => {
    if (dev && process.platform === 'win32') {
      config.watchOptions = {
        poll: 1000,
        aggregateTimeout: 300,
      }
    }
    return config
  },
  images: {
    // Some environments block Next.js' image optimizer from fetching remote images.
    // Using unoptimized makes the browser load remote images directly, preventing blank images.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'source.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'flagcdn.com',
      },
    ],
  },
}

module.exports = nextConfig
