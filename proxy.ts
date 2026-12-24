import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getSessionUser } from '@/lib/supabase/session'
import { contentSecurityPolicy, createNonce } from '@/lib/csp'
import { VIEW_AS_COOKIE, VIEW_ONLY_MESSAGE, isViewOnlyWrite } from '@/lib/viewAs'

const SIGN_IN_PATH = '/sign-in'
const POSTHOG_HOST = 'eu.i.posthog.com'

function getSupabaseUrl() { return process.env.NEXT_PUBLIC_SUPABASE_URL! }
function getSupabaseAnonKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
}

/** True when the browser holds a Supabase session (possibly split across `.0`, `.1` chunks). */
function hasSessionCookie(request: NextRequest) {
  return request.cookies.getAll().some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'))
}

/**
 * Usage counts (lib/usage.ts) go to PostHog in the EU by way of this site. The
 * visitor's cookies hold their session, so they stay here.
 */
function toPostHog(request: NextRequest) {
  const headers = new Headers(request.headers)
  headers.delete('cookie')
  headers.delete('authorization')
  headers.set('host', POSTHOG_HOST)
  const url = new URL(`https://${POSTHOG_HOST}/e/`)
  url.search = request.nextUrl.search
  return NextResponse.rewrite(url, { request: { headers } })
}

const CSP_HEADER = 'Content-Security-Policy'

/**
 * Passes the request on, with its pathname as a header for server components.
 * With a `csp`, the policy goes on the request, where Next finds the nonce for
 * its scripts, and on the response, where the browser enforces it.
 */
function next(request: NextRequest, csp?: string) {
  const headers = new Headers(request.headers)
  headers.set('x-pathname', request.nextUrl.pathname)
  if (csp) headers.set(CSP_HEADER, csp)
  const response = NextResponse.next({ request: { headers } })
  if (csp) response.headers.set(CSP_HEADER, csp)
  return response
}

/**
 * Refreshes the session for every page a signed-in visitor loads. Server
 * components cannot write cookies, so a session they refresh is lost and every
 * later request, the tab prefetches included, refreshes the same token again;
 * Supabase rejects those concurrent refreshes, and each one can stall a render
 * for up to 30 seconds. Here the refreshed session goes back to the browser and
 * on to this request's render. The session itself is verified locally from
 * the JWT.
 *
 * Three routes also need a session with a profiles row before they render:
 * the account page, the league setup steps after creation under /new/[slug], and a league's settings
 * page, whose server component checks the admin role itself and redirects
 * members. Everything else is public.
 *
 * Every page also gets its Content-Security-Policy here (lib/csp.ts). API
 * routes and files keep the plain one from next.config.js.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname === '/ingest/e') return toPostHog(request)

  // View league as (lib/viewAs.ts). requireLeagueAdmin refuses an admin's
  // changes anyway; this also stops what any signed-in visitor can do, such as asking to join.
  if (isViewOnlyWrite(request.method, pathname, request.cookies.get(VIEW_AS_COOKIE)?.value)) {
    return NextResponse.json({ error: VIEW_ONLY_MESSAGE }, { status: 403 })
  }

  // The trailing slash matters: a league at /api-fives-k7x or /authentic-fc-k7x is a page like any other.
  if (/^\/(api|auth|_next)\//.test(pathname)) {
    return next(request)
  }

  const csp = contentSecurityPolicy(createNonce())

  // Fix Supabase magic link: /?code= → /auth/callback?code=
  const code = request.nextUrl.searchParams.get('code')
  if (code && (pathname === '/' || pathname === '')) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/callback'
    return NextResponse.redirect(url)
  }

  const isAccountSettings = pathname === '/settings' || pathname.startsWith('/settings/')
  const isLeagueSettings = /^\/[^/]+\/settings(\/|$)/.test(pathname)
  // Only the steps after a league exists (/new/[slug]/players…live); the
  // pre-creation steps sign a visitor up inline.
  const isNewLeague = /^\/new\/[^/]+\/[^/]+/.test(pathname)
  const needsSession = isAccountSettings || isLeagueSettings || isNewLeague
  if (!needsSession && !hasSessionCookie(request)) {
    return next(request, csp)
  }

  let response = next(request, csp)
  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet, headers) => {
        // Updating the request's cookies first means the render sees the new session.
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = next(request, csp)
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        // No-store headers, so a CDN never serves one visitor's session to another.
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })

  const user = await getSessionUser(supabase)
  if (!needsSession) return response

  // Redirects carry any refreshed session too, or the browser would keep the spent one.
  const redirectTo = (url: URL) => {
    const redirect = NextResponse.redirect(url)
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  if (!user) {
    // Keep the query (e.g. ?tab=members) so the visitor lands where they were heading.
    const redirectUrl = new URL(SIGN_IN_PATH, request.url)
    redirectUrl.searchParams.set('redirect', pathname + request.nextUrl.search)
    return redirectTo(redirectUrl)
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()
  if (!profile) {
    return redirectTo(new URL('/profile-required', request.url))
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
