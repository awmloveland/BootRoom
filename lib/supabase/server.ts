import { createServerClient } from '@supabase/ssr'
import { createClient as createTokenClient } from '@supabase/supabase-js'
import { cookies, headers } from 'next/headers'
import { getSupabaseAnonKey, getSupabaseUrl } from './env'

const BEARER = /^Bearer\s+(\S+)$/i

/**
 * The caller's own Supabase client, under their row level security. The
 * website sends its session in cookies; the iOS app sends its access token as
 * `Authorization: Bearer`. A request with a bearer token is only ever judged
 * by that token: a bad one is signed out, never the cookies' user.
 */
export async function createClient() {
  const token = BEARER.exec((await headers()).get('authorization') ?? '')?.[1]
  if (token) return clientForToken(token)

  const cookieStore = await cookies()

  return createServerClient(
    getSupabaseUrl(),
    getSupabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Ignore in Server Components
          }
        },
      },
    }
  )
}

function clientForToken(token: string) {
  const client = createTokenClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  // This client holds no session, so getClaims() has to be told which token to
  // verify. Doing it here lets getSessionUser treat both kinds of client alike.
  const getClaims = client.auth.getClaims.bind(client.auth)
  client.auth.getClaims = (jwt = token, options) => getClaims(jwt, options)
  return client
}
