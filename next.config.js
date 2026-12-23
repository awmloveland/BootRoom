/** @type {import('next').NextConfig} */
const nextConfig = {
  // Don't announce the framework in an X-Powered-By header.
  poweredByHeader: false,
  // The preview images read these TTFs from disk at runtime. File tracing
  // cannot see a path built from process.cwd(), so include them per route.
  outputFileTracingIncludes: {
    '/api/og/lineup': ['./assets/fonts/**/*'],
    '/api/og/result': ['./assets/fonts/**/*'],
    '/api/og/quarter': ['./assets/fonts/**/*'],
    '/api/og/annual': ['./assets/fonts/**/*'],
    '/api/og/league': ['./assets/fonts/**/*'],
    '/api/og/invite': ['./assets/fonts/**/*'],
    '/api/og/default': ['./assets/fonts/**/*'],
  },
  // Pages get their full Content-Security-Policy from the proxy, which replaces
  // this one (lib/csp.ts). This is what API responses and files are left with:
  // nothing in them may load or run anything, and no site may frame them.
  // Vercel adds Strict-Transport-Security itself.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "default-src 'none'; frame-ancestors 'none'" },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
}

module.exports = nextConfig
