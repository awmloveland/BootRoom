// The Content-Security-Policy for pages: what a page may load and run. The
// proxy builds one per request (proxy.ts), with a fresh nonce that Next reads
// from the request and stamps on its own scripts.

type CspEnv = { NODE_ENV?: string; NEXT_PUBLIC_SUPABASE_URL?: string }

/** A value an attacker cannot guess, new for every page load. */
export function createNonce(): string {
  return btoa(crypto.randomUUID())
}

/**
 * Only scripts carrying this request's nonce run, and whatever those scripts
 * load themselves ('strict-dynamic'), so a script injected into a page is
 * refused wherever it comes from. Styles, fonts and images come from this
 * site only, and the browser talks only to this site and Supabase, so there
 * is nowhere else to send data. Inline styles stay allowed: Radix positions
 * its menus and dialogs with style attributes, which a nonce cannot cover.
 */
export function contentSecurityPolicy(nonce: string, env: CspEnv = process.env): string {
  const dev = env.NODE_ENV === 'development'
  let supabase = ''
  try {
    supabase = ` ${new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? '').origin}`
  } catch {
    // Not configured: the browser can then reach this site only.
  }
  return [
    "default-src 'self'",
    // React's dev tools need eval; production never does.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${supabase}${dev ? ' ws:' : ''}`,
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // No site may frame the app (clickjacking).
    "frame-ancestors 'none'",
    ...(dev ? [] : ['upgrade-insecure-requests']),
  ].join('; ')
}
