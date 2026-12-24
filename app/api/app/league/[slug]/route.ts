import { notFoundJson, privateJson } from '@/lib/appApi'
import type { AppLeague } from '@/lib/appTypes'
import {
  ensureUnrecordedWeek, getAuthAndRole, getGameBySlug, getMyClaimInfo, getMyJoinRequestStatus, getPendingRequests,
  getPlayerStats, getWeeks,
} from '@/lib/fetchers'
import { resolveVisibilityTier } from '@/lib/roles'
import { annualShareUrls, leagueShareTokenFor, quarterShareUrls, resultShareUrlFor } from '@/lib/shareLinksServer'
import { celebratedFrom, computeAllQuarters, computeQuarterlyTable, seasonTablesFrom } from '@/lib/sidebar-stats'
import { dayNameToIndex, getLatestResultWeek, leagueNow } from '@/lib/utils'

/**
 * GET: everything the league tabs show, in one answer. The app works out its
 * tables, records and stats from it with the same lib/ code as the website.
 * Open to signed-out callers, like the league pages; the fetchers keep player
 * strengths from everyone but admins.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const game = await getGameBySlug((await params).slug)
  if (!game) return notFoundJson()

  const [{ userRole, isAuthenticated }, players, rawWeeks, claim, joinStatus, pendingRequests] = await Promise.all([
    getAuthAndRole(game.id),
    getPlayerStats(game.id),
    getWeeks(game.id),
    getMyClaimInfo(game.id),
    getMyJoinRequestStatus(game.id),
    getPendingRequests(game.id),
  ])
  const inLeague = resolveVisibilityTier(userRole) !== 'public'
  const dayIndex = dayNameToIndex(game.day ?? null) ?? undefined
  // As the Overview and Results tabs do: a passed game day gets its row, but never on an outsider's visit.
  const weeks = inLeague ? await ensureUnrecordedWeek(game.id, rawWeeks, dayIndex, game.created_at) : rawWeeks

  const now = leagueNow()
  const honours = computeAllQuarters(weeks, now, dayIndex)
  const tables = inLeague ? seasonTablesFrom(honours, computeQuarterlyTable(weeks, now, dayIndex)) : []

  return privateJson<AppLeague>({
    league: {
      id: game.id,
      name: game.name,
      slug: game.slug,
      location: game.location ?? null,
      day: game.day ?? null,
      kickoff_time: game.kickoff_time ?? null,
      bio: game.bio ?? null,
      created_at: game.created_at ?? null,
    },
    isAuthenticated,
    role: userRole,
    players,
    weeks,
    claim,
    joinStatus,
    pendingRequests,
    share: {
      leagueToken: inLeague ? leagueShareTokenFor(game.id) : null,
      latestResultUrl: resultShareUrlFor(game.slug, getLatestResultWeek(weeks)),
      tableUrls: {
        ...quarterShareUrls(game.slug, game.id, celebratedFrom(honours)),
        ...quarterShareUrls(game.slug, game.id, tables.flatMap(({ year, q }) => (q === null ? [] : [{ year, q }]))),
        ...annualShareUrls(game.slug, game.id, tables.filter((t) => t.q === null).map((t) => t.year)),
      },
    },
  })
}
