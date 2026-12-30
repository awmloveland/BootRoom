import { createServiceClient } from '@/lib/supabase/service'
import { getGame, getWeeks } from '@/lib/fetchers'
import { computeAllQuarters, computeQuarterlyTable, seasonTablesFrom } from '@/lib/sidebar-stats'
import {
  computeResultHighlights,
  dayNameToIndex,
  leagueNow,
  nextLeagueGame,
  playerStatsAsOf,
  quarterShareKey,
  resultImageHighlights,
  tableShareKey,
  weeksUpTo,
} from '@/lib/utils'
import {
  annualShareUrl,
  getShareSecret,
  isValidQuarter,
  isValidYear,
  parseAnnualToken,
  parseLeagueToken,
  parseLineupToken,
  parseQuarterToken,
  parseResultToken,
  quarterShareUrl,
  resultShareUrl,
  signAnnualToken,
  signLeagueToken,
  signQuarterToken,
  signResultToken,
  verifyAnnualSignature,
  verifyLeagueSignature,
  verifyLineupSignature,
  verifyQuarterSignature,
  verifyResultSignature,
  resultFieldsOf,
  UUID_RE,
} from '@/lib/shareLinks'
import type { SharedInvite, SharedLeague, SharedLineup, SharedResult, SharedTable, Week } from '@/lib/types'

// Loaders resolve a share token to the data its preview shows. Each returns
// null when the token is malformed, signing is not configured, the data is
// gone or no longer matches the signature, and never throws. They use the
// service client: the token itself is the authorisation.

/** Resolves a lineup token to the lineup it was signed for. */
export async function loadSharedLineup(token: string | null | undefined): Promise<SharedLineup | null> {
  const secret = getShareSecret()
  const parsed = token ? parseLineupToken(token) : null
  if (!secret || !parsed) return null

  try {
    const service = createServiceClient()
    const { data: week } = await service
      .from('weeks')
      .select('game_id, week, date, format, team_a, team_b')
      .eq('id', parsed.weekId)
      .maybeSingle()
    if (!week) return null

    const teamA: string[] = week.team_a ?? []
    const teamB: string[] = week.team_b ?? []
    if (!verifyLineupSignature(secret, parsed, { teamA, teamB })) return null

    const { data: game } = await service
      .from('games')
      .select('name, slug, location, kickoff_time')
      .eq('id', week.game_id)
      .maybeSingle()
    if (!game) return null

    return {
      leagueName: game.name,
      slug: game.slug,
      week: week.week,
      date: week.date,
      format: week.format ?? null,
      teamA,
      teamB,
      location: game.location ?? null,
      kickoffTime: game.kickoff_time ?? null,
    }
  } catch {
    return null
  }
}

/** Resolves a result token, with highlights worked out as of that game. */
export async function loadSharedResult(token: string | null | undefined): Promise<SharedResult | null> {
  const secret = getShareSecret()
  const parsed = token ? parseResultToken(token) : null
  if (!secret || !parsed) return null

  try {
    const { data: row } = await createServiceClient()
      .from('weeks')
      .select('game_id, status, winner, goal_difference, team_a, team_b')
      .eq('id', parsed.weekId)
      .maybeSingle()
    if (!row || row.status !== 'played' || !row.winner) return null

    const fields = resultFieldsOf({
      winner: row.winner,
      goal_difference: row.goal_difference,
      teamA: row.team_a ?? [],
      teamB: row.team_b ?? [],
    })
    if (!fields) return null
    if (!verifyResultSignature(secret, parsed, fields)) return null

    const [game, weeks] = await Promise.all([getGame(row.game_id), getWeeks(row.game_id)])
    const asOf = weeksUpTo(weeks, parsed.weekId)
    const shared = asOf[asOf.length - 1]
    if (!game?.slug || !shared) return null

    const highlights = computeResultHighlights({
      date: shared.date,
      teamA: fields.teamA,
      teamB: fields.teamB,
      winner: fields.winner,
      teamARating: shared.team_a_rating ?? 0,
      teamBRating: shared.team_b_rating ?? 0,
      players: playerStatsAsOf(asOf.slice(0, -1)),
      weeks: asOf,
    })

    return {
      leagueName: game.name,
      slug: game.slug,
      week: shared.week,
      date: shared.date,
      ...fields,
      highlights: resultImageHighlights(highlights),
    }
  } catch {
    return null
  }
}

/** Resolves a quarter token to that quarter's table, live or finished. */
export async function loadSharedQuarter(token: string | null | undefined): Promise<SharedTable | null> {
  const secret = getShareSecret()
  const parsed = token ? parseQuarterToken(token) : null
  if (!secret || !parsed || !verifyQuarterSignature(secret, parsed)) return null
  return loadTable(parsed.gameId, parsed.year, parsed.q)
}

/** Resolves an annual token to that year's table, live or finished. */
export async function loadSharedAnnual(token: string | null | undefined): Promise<SharedTable | null> {
  const secret = getShareSecret()
  const parsed = token ? parseAnnualToken(token) : null
  if (!secret || !parsed || !verifyAnnualSignature(secret, parsed)) return null
  return loadTable(parsed.gameId, parsed.year, null)
}

/** The table as the Seasons tab shows it now, or null when it has no games. */
async function loadTable(gameId: string, year: number, q: number | null): Promise<SharedTable | null> {
  try {
    const [game, weeks] = await Promise.all([getGame(gameId), getWeeks(gameId)])
    if (!game?.slug) return null
    const now = leagueNow()
    const leagueDay = dayNameToIndex(game.day ?? null) ?? undefined
    const table = seasonTablesFrom(
      computeAllQuarters(weeks, now, leagueDay),
      computeQuarterlyTable(weeks, now, leagueDay)
    ).find((t) => t.year === year && t.q === q)
    if (!table) return null

    const { entries, champion, ...rest } = table
    return { leagueName: game.name, slug: game.slug, ...rest, crowned: Boolean(champion), leaders: entries.slice(0, 5) }
  } catch {
    return null
  }
}

/** Resolves a league token to the league card, drawn from live data. */
export async function loadSharedLeague(token: string | null | undefined): Promise<SharedLeague | null> {
  const secret = getShareSecret()
  const parsed = token ? parseLeagueToken(token) : null
  if (!secret || !parsed || !verifyLeagueSignature(secret, parsed)) return null

  try {
    const [game, weeks] = await Promise.all([getGame(parsed.gameId), getWeeks(parsed.gameId)])
    if (!game?.slug) return null
    return sharedLeagueFrom({ ...game, slug: game.slug }, weeks)
  } catch {
    return null
  }
}

/** The league card's data, from a league and its weeks. */
export function sharedLeagueFrom(
  game: { name: string; slug: string; day?: string | null; kickoff_time?: string | null; location?: string | null },
  weeks: Week[]
): SharedLeague {
  const played = weeks.filter((w) => w.status === 'played')
  const players = new Set(played.flatMap((w) => [...w.teamA, ...w.teamB]))
  return {
    leagueName: game.name,
    slug: game.slug,
    gamesPlayed: played.length,
    playerCount: players.size,
    nextGame: nextLeagueGame(weeks, {
      day: game.day ?? null,
      kickoff_time: game.kickoff_time ?? null,
      location: game.location ?? null,
    }),
  }
}

const INVITE_TOKEN_RE = /^[A-Za-z0-9_-]{16,128}$/

/** The league an invite is for, or null when it is unknown or expired. Never the role or email. */
export async function loadInvitePreview(token: string | null | undefined): Promise<SharedInvite | null> {
  const trimmed = token?.trim() ?? ''
  if (!INVITE_TOKEN_RE.test(trimmed)) return null
  try {
    const { data } = await createServiceClient().rpc('preview_invite', { invite_token: trimmed })
    const row = Array.isArray(data) ? (data[0] as { league_name?: string } | undefined) : undefined
    return row?.league_name ? { leagueName: row.league_name } : null
  } catch {
    return null
  }
}

// ── Signing for server-rendered pages ─────────────────────────────────────────

/**
 * Signed link for a played result, or null (not played, no winner, not configured). Never throws.
 * Names the result's year, so it still opens on that result once the next season has started.
 */
export function resultShareUrlFor(slug: string, week: Week | null | undefined): string | null {
  const secret = getShareSecret()
  if (!secret || !week?.id || !UUID_RE.test(week.id) || week.status !== 'played') return null
  const fields = resultFieldsOf(week)
  return fields ? `${resultShareUrl(slug, signResultToken(secret, week.id, fields))}&year=${week.season}` : null
}

/** Signed links for quarters, keyed by quarterShareKey. Empty when not configured. Never throws. */
export function quarterShareUrls(
  slug: string,
  gameId: string,
  quarters: { year: number; q: number }[]
): Record<string, string> {
  const secret = getShareSecret()
  if (!secret || !UUID_RE.test(gameId)) return {}
  return Object.fromEntries(
    quarters
      .filter(({ year, q }) => isValidQuarter(year, q))
      .map((q) => [quarterShareKey(q), quarterShareUrl(slug, signQuarterToken(secret, gameId, q.year, q.q), q.year, q.q)])
  )
}

/** Signed links for full years, keyed by tableShareKey. Empty when not configured. Never throws. */
export function annualShareUrls(slug: string, gameId: string, years: number[]): Record<string, string> {
  const secret = getShareSecret()
  if (!secret || !UUID_RE.test(gameId)) return {}
  return Object.fromEntries(
    years
      .filter(isValidYear)
      .map((year) => [tableShareKey({ year, q: null }), annualShareUrl(slug, signAnnualToken(secret, gameId, year), year)])
  )
}

/** The league's share token, or null when signing is not configured or the id is not a UUID. */
export function leagueShareTokenFor(gameId: string): string | null {
  const secret = getShareSecret()
  return secret && UUID_RE.test(gameId) ? signLeagueToken(secret, gameId) : null
}
