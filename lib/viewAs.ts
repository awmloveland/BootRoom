// lib/viewAs.ts
// "View league as": a platform admin looking at a league as the public, its
// members or its admins see it, without joining it and without being able to
// change it. It replaces their own role, so it works on leagues they run too.
//
// The cookie names one entry in platform_audit_log, and the server only
// believes it if that entry is this person's, for this league, from the last
// hour (see readViewAs). The entry says which view was opened. So a league can
// never be opened this way without being logged.
//
// It only changes what pages show. The write routes ask the database
// (is_game_admin), which knows nothing about it, and requireLeagueAdmin also
// refuses while the cookie names the league.
import type { SupabaseClient } from '@supabase/supabase-js'
import { isPlatformAdmin } from '@/lib/platform'
import type { VisibilityTier } from '@/lib/roles'

// Not from lib/shareLinks, which would bring its signing code into the proxy.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const VIEW_AS_COOKIE = 'cf_view_as'
/** How long one visit lasts. */
export const VIEW_AS_SECONDS = 60 * 60
/** The platform_audit_log action for opening a league as each audience. */
export const VIEW_AS_ACTIONS: Record<VisibilityTier, string> = {
  public: 'view_league_public',
  member: 'view_league_member',
  admin: 'view_league_admin',
}
export const VIEW_ONLY_MESSAGE = 'You are only viewing this league, so nothing can be changed.'

export function isViewAs(value: unknown): value is VisibilityTier {
  return typeof value === 'string' && Object.hasOwn(VIEW_AS_ACTIONS, value)
}

/** Which view a log entry's action opened, or null when it is not a visit. */
export function viewOfAction(action: string): VisibilityTier | null {
  return (Object.keys(VIEW_AS_ACTIONS) as VisibilityTier[]).find((as) => VIEW_AS_ACTIONS[as] === action) ?? null
}

export function viewAsCookieValue(leagueId: string, entryId: string): string {
  return `${leagueId}.${entryId}`
}

/** The league and log entry a cookie names, or null when it is missing or malformed. Not proof of anything. */
export function parseViewAsCookie(value: string | undefined): { leagueId: string; entryId: string } | null {
  const [leagueId, entryId, ...rest] = (value ?? '').split('.')
  if (rest.length > 0 || !UUID_RE.test(leagueId) || !UUID_RE.test(entryId ?? '')) return null
  return { leagueId, entryId }
}

/** Who this person is viewing this league as, or null when they are not. Any doubt, a failed read included, is null. */
export async function readViewAs(
  service: Pick<SupabaseClient, 'from'>,
  cookie: string | undefined,
  userId: string,
  leagueId: string,
): Promise<VisibilityTier | null> {
  if (!isPlatformAdmin(userId)) return null
  const named = parseViewAsCookie(cookie)
  if (!named || named.leagueId !== leagueId) return null
  const { data, error } = await service
    .from('platform_audit_log')
    .select('action')
    .eq('id', named.entryId)
    .eq('actor_id', userId)
    .eq('game_id', leagueId)
    .gte('created_at', new Date(Date.now() - VIEW_AS_SECONDS * 1000).toISOString())
    .maybeSingle()
  if (error) console.error('[viewAs] log read failed', error)
  return error || !data ? null : viewOfAction(data.action)
}

/** True for a request that would change the league its cookie says is only being viewed. */
export function isViewOnlyWrite(method: string, pathname: string, cookie: string | undefined): boolean {
  if (method === 'GET' || method === 'HEAD') return false
  const named = parseViewAsCookie(cookie)
  return named !== null && pathname.toLowerCase().startsWith(`/api/league/${named.leagueId.toLowerCase()}/`)
}
