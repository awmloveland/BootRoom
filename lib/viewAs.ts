// lib/viewAs.ts
// "View as admin": a platform admin looking at a league they do not run, as
// its admins see it, without joining it and without being able to change it.
//
// The cookie names one entry in platform_audit_log, and the server only
// believes it if that entry is this person's, for this league, from the last
// hour (see readViewAs). So a league can never be opened without being logged.
//
// It only ever widens what pages show. The write routes ask the database
// (is_game_admin), which knows nothing about it and refuses.
import type { SupabaseClient } from '@supabase/supabase-js'
import { isPlatformAdmin } from '@/lib/platform'

// Not from lib/shareLinks, which would bring its signing code into the proxy.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const VIEW_AS_COOKIE = 'cf_view_as'
/** How long one press of View as admin lasts. */
export const VIEW_AS_SECONDS = 60 * 60
/** The platform_audit_log action for opening a league. */
export const VIEW_AS_ACTION = 'view_league'
export const VIEW_ONLY_MESSAGE = 'You are viewing this league as admin, so nothing can be changed.'

export function viewAsCookieValue(leagueId: string, entryId: string): string {
  return `${leagueId}.${entryId}`
}

/** The league and log entry a cookie names, or null when it is missing or malformed. Not proof of anything. */
export function parseViewAsCookie(value: string | undefined): { leagueId: string; entryId: string } | null {
  const [leagueId, entryId, ...rest] = (value ?? '').split('.')
  if (rest.length > 0 || !UUID_RE.test(leagueId) || !UUID_RE.test(entryId ?? '')) return null
  return { leagueId, entryId }
}

/** True when this person may see this league as its admins do. Any doubt, a failed read included, is a no. */
export async function readViewAs(
  service: Pick<SupabaseClient, 'from'>,
  cookie: string | undefined,
  userId: string,
  leagueId: string,
): Promise<boolean> {
  if (!isPlatformAdmin(userId)) return false
  const named = parseViewAsCookie(cookie)
  if (!named || named.leagueId !== leagueId) return false
  const { data, error } = await service
    .from('platform_audit_log')
    .select('id')
    .eq('id', named.entryId)
    .eq('action', VIEW_AS_ACTION)
    .eq('actor_id', userId)
    .eq('game_id', leagueId)
    .gte('created_at', new Date(Date.now() - VIEW_AS_SECONDS * 1000).toISOString())
    .maybeSingle()
  if (error) console.error('[viewAs] log read failed', error)
  return !error && data !== null
}

/** True for a request that would change the league its cookie says is only being viewed. */
export function isViewOnlyWrite(method: string, pathname: string, cookie: string | undefined): boolean {
  if (method === 'GET' || method === 'HEAD') return false
  const named = parseViewAsCookie(cookie)
  return named !== null && pathname.toLowerCase().startsWith(`/api/league/${named.leagueId.toLowerCase()}/`)
}
