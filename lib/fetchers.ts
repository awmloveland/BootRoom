// lib/fetchers.ts
import { cache } from 'react'
import { cookies } from 'next/headers'
import { unstable_cache } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getSessionUser, type SessionUser } from '@/lib/supabase/session'
import { createServiceClient } from '@/lib/supabase/service'
import { sortWeeks, seasonOfDate, getMostRecentExpectedGameDate, getNextWeekNumber, isPastDeadline, parseWeekDate, startOfLeagueDay } from '@/lib/utils'
import type { AccountData } from '@/lib/appTypes'
import { DEFAULT_FEATURES } from '@/lib/defaults'
import { isPlatformAdmin } from '@/lib/platform'
import type { GameRole, LeagueFeature, NavSession, Player, Week, JoinRequestStatus, PendingJoinRequest, PendingRequestSummary, PlayerClaimStatus, LeagueMember, PlayerAttribute, PlayerClaim } from '@/lib/types'
import { ratingToStrength } from '@/lib/strength'
import { resolveVisibilityTier, type VisibilityTier } from '@/lib/roles'
import { parseLineupMetadata } from '@/lib/lineupMetadata'
import { LEAGUE_CACHE_SECONDS, leagueTag, leagueSlugTag } from '@/lib/leagueCache'
import { UUID_RE } from '@/lib/shareLinks'
import { VIEW_AS_COOKIE, readViewAs } from '@/lib/viewAs'

// ── Game ─────────────────────────────────────────────────────────────────────

const GAME_COLUMNS = 'id, name, slug, location, day, kickoff_time, bio, created_at'

// Like the reads below, these throw on a failed query (see readFailed): a null
// would be cached as "no such league" and 404 every league page.
async function readGame(leagueId: string) {
  const { data, error } = await createServiceClient().from('games').select(GAME_COLUMNS).eq('id', leagueId).maybeSingle()
  if (error) readFailed('game', error)
  return data
}

async function readGameBySlug(slug: string) {
  const { data, error } = await createServiceClient().from('games').select(GAME_COLUMNS).eq('slug', slug).maybeSingle()
  if (error) readFailed('game', error)
  return data
}

// Cached across requests under the league's tag (see lib/leagueCache.ts), and
// within a request by React cache(). Legacy URLs pass whatever was in the
// path: an id that is not a UUID is no league, not a query Postgres rejects.
export const getGame = cache(async (leagueId: string) =>
  UUID_RE.test(leagueId)
    ? unstable_cache(readGame, ['game', leagueId], { tags: [leagueTag(leagueId)], revalidate: LEAGUE_CACHE_SECONDS })(leagueId)
    : null
)

export const getGameBySlug = cache((slug: string) =>
  unstable_cache(readGameBySlug, ['game-by-slug', slug], { tags: [leagueSlugTag(slug)], revalidate: LEAGUE_CACHE_SECONDS })(slug)
)

// ── Auth client + user ────────────────────────────────────────────────────────

// One cookie-backed auth client per request. Creating it is cheap, but sharing
// it keeps every auth-dependent fetcher on the same instance.
export const getAuthClient = cache(async () => createClient())

// One session check per request. Every fetcher that needs the current user
// goes through here. Verified locally from the JWT; see lib/supabase/session.ts.
export const getUser = cache(async (): Promise<SessionUser | null> => {
  try {
    const authSupabase = await getAuthClient()
    return await getSessionUser(authSupabase)
  } catch {
    return null
  }
})

// ── Auth + role ───────────────────────────────────────────────────────────────

/**
 * The viewer and their role in this league. `viewOnly` is a platform admin
 * using View league as (lib/viewAs.ts): the rest is then that of whoever they
 * are viewing as, a signed-out visitor included, so pages show what that
 * person sees. Pages must not write on their behalf, and nothing may use this
 * to allow a change: that is requireLeagueAdmin's job.
 */
export const getAuthAndRole = cache(async (leagueId: string) => {
  try {
    const user = await getUser()
    if (!user) return { user: null, userRole: null as GameRole | null, isAuthenticated: false, viewOnly: false }
    // Sequential by necessity: user.id is required to look up the league role.
    const service = createServiceClient()
    const as = await viewingAs(service, user.id, leagueId)
    if (as === 'public') return { user: null, userRole: null as GameRole | null, isAuthenticated: false, viewOnly: true }
    if (as) return { user, userRole: as as GameRole | null, isAuthenticated: true, viewOnly: true }
    const { data: memberRow } = await service
      .from('game_members')
      .select('role')
      .eq('game_id', leagueId)
      .eq('user_id', user.id)
      .maybeSingle()
    return { user, userRole: (memberRow?.role ?? null) as GameRole | null, isAuthenticated: true, viewOnly: false }
  } catch {
    return { user: null, userRole: null as GameRole | null, isAuthenticated: false, viewOnly: false }
  }
})

async function viewingAs(service: ReturnType<typeof createServiceClient>, userId: string, leagueId: string): Promise<VisibilityTier | null> {
  // Checked first so everyone else's pages do no extra work.
  if (!isPlatformAdmin(userId)) return null
  try {
    return await readViewAs(service, (await cookies()).get(VIEW_AS_COOKIE)?.value, userId, leagueId)
  } catch {
    return null
  }
}

// ── Navbar session ────────────────────────────────────────────────────────────

type MembershipRow = { role: GameRole; games: { slug: string; name: string } | null }

// The viewer's name and league roles for the navbar. One profile read and one
// memberships read per request, both via the service client because the
// result is only ever rendered for the viewer themself.
export const getNavSession = cache(async (): Promise<NavSession | null> => {
  const user = await getUser()
  if (!user) return null
  const service = createServiceClient()
  const [profileRes, membershipsRes] = await Promise.all([
    service.from('profiles').select('first_name, last_name').eq('id', user.id).maybeSingle(),
    service
      .from('game_members')
      .select('role, games(slug, name)')
      .eq('user_id', user.id)
      .overrideTypes<MembershipRow[], { merge: false }>(),
  ])
  if (profileRes.error) console.error('[getNavSession] profiles read failed', profileRes.error)
  if (membershipsRes.error) console.error('[getNavSession] game_members read failed', membershipsRes.error)
  const profile = profileRes.data
  const memberships = membershipsRes.data ?? []
  const first = profile?.first_name ?? ''
  const last = profile?.last_name ?? ''
  const fullName = `${first} ${last}`.trim()
  return {
    userId: user.id,
    email: user.email ?? null,
    displayName: fullName || user.email || null,
    leagues: memberships.flatMap((m) => (m.games ? [{ ...m.games, role: m.role }] : [])),
    platformAdmin: isPlatformAdmin(user.id),
  }
})

// ── Features ──────────────────────────────────────────────────────────────────

export const getFeatures = cache(async (leagueId: string): Promise<LeagueFeature[]> => {
  if (DEFAULT_FEATURES.length === 0) return []
  const { data } = await createServiceClient().from('league_features').select('*').eq('game_id', leagueId)
  const featureMap = Object.fromEntries((data ?? []).map((f) => [f.feature, f]))
  return DEFAULT_FEATURES.map((def) => (featureMap[def.feature] ?? def) as LeagueFeature)
})

// ── Player stats ──────────────────────────────────────────────────────────────

// The cached reads below throw on a failed query rather than return an empty
// list: unstable_cache stores whatever resolves, so an empty list would show
// every visitor "0 players" until the entry expired. A throw is not cached;
// the page shows its error boundary and the next request reads again.
function readFailed(what: string, error: { message: string }): never {
  console.error(`[${what}] read failed`, error)
  throw new Error(`${what} read failed: ${error.message}`)
}

async function readPlayerStats(leagueId: string): Promise<Player[]> {
  const service = createServiceClient()
  const { data, error } = await service.rpc('get_player_stats_public', { p_game_id: leagueId })
  if (error) readFailed('player stats', error)
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    // Roster players are identified by name since the public RPC doesn't expose
    // a DB id. Two identical-name players on the roster would collide here;
    // preferred fix is to switch to `roster|<row.id>` once the RPC returns it.
    playerId: `roster|${String(row.name)}`,
    name: String(row.name),
    played: Number(row.played),
    won: Number(row.won),
    drew: Number(row.drew),
    lost: Number(row.lost),
    timesTeamA: Number(row.timesTeamA ?? 0),
    timesTeamB: Number(row.timesTeamB ?? 0),
    winRate: Number(row.winRate),
    qualified: Boolean(row.qualified),
    points: Number(row.points ?? 0),
    // DB keeps a legacy `goalkeeper` boolean column alongside `mentality`.
    // On read, collapse to the single source of truth: mentality.
    mentality: (row.goalkeeper
      ? 'goalkeeper'
      : String(row.mentality ?? 'balanced')) as Player['mentality'],
    strength: ratingToStrength(Number(row.rating ?? 0)),
    recentForm: String(row.recentForm ?? ''),
  }))
}

const cachedPlayerStats = (leagueId: string): Promise<Player[]> =>
  unstable_cache(readPlayerStats, ['player-stats', leagueId], { tags: [leagueTag(leagueId)], revalidate: LEAGUE_CACHE_SECONDS })(leagueId)

/**
 * Whether the person making this request is a creator or admin of the league.
 * Strength labels are for admins only, so the readers below hide them from
 * everyone else before the data can reach a page or a browser.
 */
async function viewerIsAdmin(leagueId: string): Promise<boolean> {
  const { userRole } = await getAuthAndRole(leagueId)
  return resolveVisibilityTier(userRole) === 'admin'
}

/** The league's players and stats. Only admins get each player's strength; everyone else gets null (unrated). */
export const getPlayerStats = cache(async (leagueId: string): Promise<Player[]> => {
  const [players, isAdmin] = await Promise.all([cachedPlayerStats(leagueId), viewerIsAdmin(leagueId)])
  return isAdmin ? players : players.map((p) => ({ ...p, strength: null }))
})

// ── Weeks ─────────────────────────────────────────────────────────────────────

type WeekRow = {
  id: string
  season: string
  week: number
  date: string
  status: string
  format: string | null
  team_a: string[] | null
  team_b: string[] | null
  winner: string | null
  notes: string | null
  goal_difference: number | null
  team_a_rating: number | null
  team_b_rating: number | null
  lineup_metadata: Record<string, unknown> | null
}

function mapWeekRow(row: WeekRow): Week {
  return {
    id: row.id,
    season: row.season,
    week: row.week,
    date: row.date,
    status: row.status as Week['status'],
    format: row.format ?? undefined,
    teamA: row.team_a ?? [],
    teamB: row.team_b ?? [],
    winner: (row.winner as Week['winner']) ?? null,
    notes: row.notes ?? undefined,
    goal_difference: row.goal_difference ?? null,
    team_a_rating: row.team_a_rating ?? null,
    team_b_rating: row.team_b_rating ?? null,
    lineupMetadata: parseLineupMetadata(row.lineup_metadata),
  }
}

// ── Join request status ───────────────────────────────────────────────────────

// Not wrapped in cache() — depends on userId which is derived from auth,
// not just leagueId.
export async function getJoinRequestStatus(
  leagueId: string,
  userId: string
): Promise<JoinRequestStatus> {
  const service = createServiceClient()
  const { data } = await service
    .from('game_join_requests')
    .select('status')
    .eq('game_id', leagueId)
    .eq('user_id', userId)
    .maybeSingle()
  if (!data) return 'none'
  return data.status as JoinRequestStatus
}

// The join/share button state for the current visitor, resolved entirely from
// the request's cached auth state so pages can run it in their parallel batch.
//   null      → signed out (page shows Join → AuthDialog)
//   'member'  → has a league role (page shows Share)
//   otherwise → the visitor's join request status
export const getMyJoinRequestStatus = cache(async (
  leagueId: string
): Promise<JoinRequestStatus | 'member' | null> => {
  const { user, userRole, isAuthenticated } = await getAuthAndRole(leagueId)
  if (!isAuthenticated || !user) return null
  if (userRole !== null) return 'member'
  return getJoinRequestStatus(leagueId, user.id)
})

// ── Admin settings reads ──────────────────────────────────────────────────────
// All three are admin-only. get_league_members and get_player_claims deny
// non-admins themselves. getRosterPlayers reads player_attributes through the
// service client; that table holds nothing get_player_stats_public doesn't
// already publish, and the member link (which carries emails) comes from
// get_league_members, so a non-admin caller gets an unlinked roster, not a leak.
//
// The database functions go by the caller's real role, not the one a platform
// admin is viewing as. For them the same rows are read with the service
// client when viewing as admin, and are empty for the other views.

type ProfileNameRow = { id: string; email: string; display_name: string | null }

async function readProfiles(userIds: string[]): Promise<Map<string, ProfileNameRow>> {
  const { data, error } = await createServiceClient().from('profiles').select('id, email, display_name').in('id', userIds)
  if (error) console.error('[viewAs] profiles read failed', error)
  return new Map(((data ?? []) as ProfileNameRow[]).map((p) => [p.id, p]))
}

/** get_player_claims, for View as admin. */
async function viewPlayerClaims(leagueId: string): Promise<PlayerClaim[]> {
  const { data, error } = await createServiceClient().from('player_claims').select('*').eq('game_id', leagueId).order('created_at')
  if (error) console.error('[viewAs] player_claims read failed', error)
  const claims = (data ?? []) as PlayerClaim[]
  const profiles = await readProfiles(claims.map((c) => c.user_id))
  return claims.map((c) => ({ ...c, display_name: profiles.get(c.user_id)?.display_name ?? null, email: profiles.get(c.user_id)?.email }))
}

const ROLE_ORDER: Record<GameRole, number> = { creator: 0, admin: 1, member: 2 }

/** get_league_members, for View as admin. */
async function viewLeagueMembers(leagueId: string): Promise<LeagueMember[]> {
  const [{ data, error }, claims] = await Promise.all([
    createServiceClient().from('game_members').select('user_id, role, joined_at').eq('game_id', leagueId).order('joined_at'),
    getAllPlayerClaims(leagueId),
  ])
  if (error) console.error('[viewAs] game_members read failed', error)
  const rows = (data ?? []) as Pick<LeagueMember, 'user_id' | 'role' | 'joined_at'>[]
  const profiles = await readProfiles(rows.map((m) => m.user_id))
  const linked = new Map(claims.filter((c) => c.status === 'approved').map((c) => [c.user_id, c.admin_override_name ?? c.player_name]))
  return rows
    .flatMap((m) => {
      const profile = profiles.get(m.user_id)
      return profile
        ? [{ ...m, email: profile.email, display_name: profile.display_name, linked_player_name: linked.get(m.user_id) ?? null }]
        : []
    })
    .sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role])
}

/** get_join_requests, for View as admin. */
async function viewJoinRequests(leagueId: string): Promise<PendingJoinRequest[]> {
  const { data, error } = await createServiceClient()
    .from('game_join_requests')
    .select('id, user_id, email, display_name, message, status, created_at, player_name, played_before')
    .eq('game_id', leagueId)
    .eq('status', 'pending')
    .order('created_at')
  if (error) console.error('[viewAs] game_join_requests read failed', error)
  return (data ?? []) as PendingJoinRequest[]
}

export const getLeagueMembers = cache(async (leagueId: string): Promise<LeagueMember[]> => {
  try {
    const { viewOnly, userRole } = await getAuthAndRole(leagueId)
    if (viewOnly) return userRole === 'admin' ? await viewLeagueMembers(leagueId) : []
    const authSupabase = await getAuthClient()
    const { data, error } = await authSupabase.rpc('get_league_members', { p_game_id: leagueId })
    if (error) {
      if (!/Access denied|permission denied/.test(error.message ?? '')) console.error('[getLeagueMembers] get_league_members failed', error)
      return []
    }
    return (data ?? []) as LeagueMember[]
  } catch {
    return []
  }
})

export const getAllPlayerClaims = cache(async (leagueId: string): Promise<PlayerClaim[]> => {
  try {
    const { viewOnly, userRole } = await getAuthAndRole(leagueId)
    if (viewOnly) return userRole === 'admin' ? await viewPlayerClaims(leagueId) : []
    const authSupabase = await getAuthClient()
    const { data, error } = await authSupabase.rpc('get_player_claims', { p_game_id: leagueId })
    if (error) {
      if (!/Access denied|permission denied/.test(error.message ?? '')) console.error('[getAllPlayerClaims] get_player_claims failed', error)
      return []
    }
    return (data ?? []) as PlayerClaim[]
  } catch {
    return []
  }
})

// The roster with each player's strength, played count and linked member,
// as the Settings → Players tab and the review cards show it.
export const getRosterPlayers = cache(async (leagueId: string): Promise<PlayerAttribute[]> => {
  const service = createServiceClient()
  const [attributes, members, stats] = await Promise.all([
    service.from('player_attributes').select('name, rating, mentality').eq('game_id', leagueId).order('name', { ascending: true }),
    getLeagueMembers(leagueId),
    getPlayerStats(leagueId),
  ])
  if (attributes.error) console.error('[getRosterPlayers] player_attributes read failed', attributes.error)
  const linked = new Map(
    members
      .filter((m) => m.linked_player_name)
      .map((m) => [m.linked_player_name as string, { linked_user_id: m.user_id, linked_display_name: m.display_name || m.email }])
  )
  const played = new Map(stats.map((s) => [s.name, s.played]))
  return ((attributes.data ?? []) as { name: string; rating: number | null; mentality: PlayerAttribute['mentality'] }[]).map((p) => ({
    name: p.name,
    strength: ratingToStrength(Number(p.rating ?? 0)),
    mentality: p.mentality,
    played: played.get(p.name) ?? 0,
    ...(linked.get(p.name) ?? { linked_user_id: null, linked_display_name: null }),
  }))
})

// ── Pending join requests ─────────────────────────────────────────────────────

// Fetches all pending join requests for a league. Returns [] if the caller
// is not an admin (the RPC raises 'Access denied' which the catch swallows).
export const getPendingJoinRequests = cache(async (leagueId: string): Promise<PendingJoinRequest[]> => {
  try {
    const { user, userRole, viewOnly } = await getAuthAndRole(leagueId)
    if (!user) return []
    if (viewOnly) return userRole === 'admin' ? await viewJoinRequests(leagueId) : []
    const authSupabase = await getAuthClient()
    const { data, error } = await authSupabase.rpc('get_join_requests', {
      p_game_id: leagueId,
    })
    if (error) return []
    return (data ?? []) as PendingJoinRequest[]
  } catch {
    return []
  }
})

// Pending player claims only; shares the cached get_player_claims read with
// the settings page.
const getPendingClaims = cache(async (leagueId: string) =>
  (await getAllPlayerClaims(leagueId)).filter((c) => c.status === 'pending'))

// Everything an admin has waiting: join requests, plus player claims from
// users without a pending join request (a claim made while asking to join is
// reviewed on that request). Only admins can review, and both RPCs deny
// non-admins anyway, so skip the two round trips unless the cached role says
// admin or creator.
export const getPendingRequests = cache(async (leagueId: string): Promise<PendingRequestSummary> => {
  const { userRole } = await getAuthAndRole(leagueId)
  if (userRole !== 'admin' && userRole !== 'creator') return { joinNames: [], claimNames: [] }
  const [requests, claims] = await Promise.all([
    getPendingJoinRequests(leagueId),
    getPendingClaims(leagueId),
  ])
  const requestUserIds = new Set(requests.map((r) => r.user_id))
  return {
    joinNames: requests.map((r) => r.display_name),
    claimNames: claims
      .filter((c) => !requestUserIds.has(c.user_id))
      .map((c) => c.display_name ?? 'A member'),
  }
})

// Badge count for the admin settings gear and the tab title.
export const getPendingBadgeCount = cache(async (leagueId: string): Promise<number> => {
  const { joinNames, claimNames } = await getPendingRequests(leagueId)
  return joinNames.length + claimNames.length
})

// Returns the current user's claim info for a league (status + linked player name).
// Uses the auth client — members can only read their own rows via RLS.
export const getMyClaimInfo = cache(async (leagueId: string): Promise<{
  status: PlayerClaimStatus | 'none'
  playerName: string | null
}> => {
  try {
    // Claims only exist for members. Non-members (public tier) skip the query.
    const { user, userRole } = await getAuthAndRole(leagueId)
    if (!user || userRole === null) return { status: 'none', playerName: null }
    const authSupabase = await getAuthClient()
    const { data } = await authSupabase
      .from('player_claims')
      .select('status, admin_override_name, player_name')
      .eq('game_id', leagueId)
      .eq('user_id', user.id)
      .maybeSingle()
    if (!data) return { status: 'none', playerName: null }
    const resolvedName = data.admin_override_name ?? data.player_name ?? null
    const playerName = data.status === 'approved' ? resolvedName : null
    return { status: (data.status ?? 'none') as PlayerClaimStatus | 'none', playerName }
  } catch {
    return { status: 'none', playerName: null }
  }
})

// ── Weeks ─────────────────────────────────────────────────────────────────────

const WEEK_COLUMNS = 'id, season, week, date, status, format, team_a, team_b, winner, notes, goal_difference, team_a_rating, team_b_rating, lineup_metadata'

// The uncached read. ensureUnrecordedWeek uses it directly when it finds the
// cache is behind a row it tried to create.
async function readWeeks(leagueId: string): Promise<Week[]> {
  const { data, error } = await createServiceClient()
    .from('weeks')
    .select(WEEK_COLUMNS)
    .eq('game_id', leagueId)
    .in('status', ['played', 'cancelled', 'unrecorded', 'scheduled', 'dnf'])
  if (error) readFailed('weeks', error)
  return sortWeeks(((data ?? []) as WeekRow[]).map(mapWeekRow))
}

// Fetches all weeks in all statuses — pages filter in-memory as needed.
// Includes 'scheduled' so the results page can derive nextWeek without a
// separate DB query.
//
// A saved line-up remembers each guest's and new player's strength, and every
// player's rating as the team builder saw it. Those are for admins only.
export const getWeeks = cache(async (leagueId: string): Promise<Week[]> => {
  const [weeks, isAdmin] = await Promise.all([
    unstable_cache(readWeeks, ['weeks', leagueId], { tags: [leagueTag(leagueId)], revalidate: LEAGUE_CACHE_SECONDS })(leagueId),
    viewerIsAdmin(leagueId),
  ])
  return isAdmin ? weeks : weeks.map(withoutStrengths)
})

/** The week without any one player's strength or rating. Team totals stay. */
function withoutStrengths(week: Week): Week {
  const meta = week.lineupMetadata
  if (!meta) return week
  return {
    ...week,
    lineupMetadata: {
      guests: meta.guests.map((g) => ({ ...g, strength: 'average' as const })),
      new_players: meta.new_players.map((p) => ({ ...p, strength: 'average' as const })),
      ...(meta.autoPick && { autoPick: meta.autoPick }),
    },
  }
}

// ── Unrecorded week ───────────────────────────────────────────────────────────

/**
 * Lazily create an 'unrecorded' row when the most recent expected game day has
 * passed its deadline with no row for it. Returns the weeks list with the new
 * row appended; the row is built locally from the id the RPC returns, so there
 * is no second fetch. Returns the same list when nothing needed creating, and a
 * fresh uncached read when another request created the row first.
 *
 * Game days before `createdAt` (the league's creation day) are history, never
 * missed games.
 *
 * Not cached: it writes. Callers skip it for the public tier; it skips itself
 * for View league as, which changes nothing.
 */
export async function ensureUnrecordedWeek(
  leagueId: string,
  weeks: Week[],
  leagueDayIndex?: number,
  createdAt?: string | null,
): Promise<Week[]> {
  const recentDate = getMostRecentExpectedGameDate(weeks, leagueDayIndex)
  if (!recentDate || !isPastDeadline(recentDate)) return weeks
  // Game days before the league existed are history, imported or not, never missed games.
  if (createdAt && parseWeekDate(recentDate) < startOfLeagueDay(createdAt)) return weeks
  if (weeks.some((w) => w.date === recentDate)) return weeks
  if ((await getAuthAndRole(leagueId)).viewOnly) return weeks

  const season = seasonOfDate(recentDate)
  const week = getNextWeekNumber(weeks, season)
  const service = createServiceClient()
  const { data: newId } = await service.rpc('create_unrecorded_week', {
    p_game_id: leagueId,
    p_season: season,
    p_week: week,
    p_date: recentDate,
  })
  // The RPC returns the new row's UUID, or null on ON CONFLICT DO NOTHING.
  // Null means another request created the row and the cached list is behind
  // it. Re-read once, uncached, for this request; the cache catches up within
  // LEAGUE_CACHE_SECONDS.
  if (!newId) {
    const fresh = await readWeeks(leagueId)
    return (await viewerIsAdmin(leagueId)) ? fresh : fresh.map(withoutStrengths)
  }

  return sortWeeks([
    ...weeks,
    { id: newId as string, season, week, date: recentDate, status: 'unrecorded', teamA: [], teamB: [], winner: null },
  ])
}

// ── Account page ──────────────────────────────────────────────────────────────

type AccountMembershipRow = { role: GameRole; games: { id: string; name: string } | null }

/** Names of the leagues where this user is the only creator or admin. */
async function soleAdminLeagues(userId: string, memberships: AccountMembershipRow[]): Promise<string[]> {
  const run = memberships.flatMap((m) => (m.games && (m.role === 'admin' || m.role === 'creator') ? [m.games] : []))
  if (run.length === 0) return []
  const { data, error } = await createServiceClient()
    .from('game_members')
    .select('game_id, user_id')
    .in('game_id', run.map((g) => g.id))
    .in('role', ['creator', 'admin'])
  if (error) console.error('[getAccountData] admins read failed', error)
  const shared = new Set((data ?? []).filter((m) => m.user_id !== userId).map((m) => m.game_id))
  return error ? [] : run.filter((g) => !shared.has(g.id)).map((g) => g.name)
}

// Everything the account page shows, in one batch.
export const getAccountData = cache(async (): Promise<AccountData | null> => {
  const user = await getUser()
  if (!user) return null
  const service = createServiceClient()
  const [profileRes, membershipsRes, claimsRes] = await Promise.all([
    service.from('profiles').select('first_name, last_name, created_at').eq('id', user.id).maybeSingle(),
    service.from('game_members').select('role, games(id, name)').eq('user_id', user.id).overrideTypes<AccountMembershipRow[], { merge: false }>(),
    service.from('player_claims').select('*').eq('user_id', user.id),
  ])
  if (profileRes.error) console.error('[getAccountData] profiles read failed', profileRes.error)
  if (membershipsRes.error) console.error('[getAccountData] game_members read failed', membershipsRes.error)
  if (claimsRes.error) console.error('[getAccountData] player_claims read failed', claimsRes.error)
  const profile = profileRes.data
  return {
    email: user.email ?? '',
    firstName: profile?.first_name ?? '',
    lastName: profile?.last_name ?? '',
    createdAt: profile?.created_at ?? null,
    leagues: (membershipsRes.data ?? []).flatMap((m) => (m.games ? [{ id: m.games.id, name: m.games.name }] : [])),
    soleAdminLeagues: await soleAdminLeagues(user.id, membershipsRes.data ?? []),
    claims: Object.fromEntries(((claimsRes.data ?? []) as PlayerClaim[]).map((c) => [c.game_id, c])),
  }
})
