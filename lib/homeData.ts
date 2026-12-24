// lib/homeData.ts
// The signed-in home screen: the viewer's leagues as cards, and the leagues
// they have asked to join. Read by app/page.tsx and by the iOS app's home route.
import 'server-only'
import { getAuthClient, getMyClaimInfo, getPendingBadgeCount, getPlayerStats, getWeeks } from '@/lib/fetchers'
import { createServiceClient } from '@/lib/supabase/service'
import { getNextMatchSeed } from '@/lib/utils'
import { dayNameToIndex, formatKickoffTime, formatWeekDate, getNextMatchDate, leagueNow, parseWeekDate } from '@/lib/dates'
import { computeQuarterlyTable, getQuarterStanding } from '@/lib/sidebar-stats'
import { lastGameResult } from '@/lib/standings'
import type { HomeLeague, HomePendingLeague } from '@/lib/appTypes'
import type { GameRole, Week } from '@/lib/types'

type GameRow = { id: string; name: string; slug: string; location: string | null; day: string | null; kickoff_time: string | null }
export type MyLeague = GameRow & { role: GameRole }

/** The leagues this user belongs to, and the ones still considering their request. */
export async function getMyLeagues(userId: string): Promise<{ leagues: MyLeague[]; pending: HomePendingLeague[] }> {
  const supabase = await getAuthClient()
  const [{ data: memberships }, { data: requests }] = await Promise.all([
    supabase
      .from('game_members')
      .select('game_id, role, games(id, name, slug, location, day, kickoff_time)')
      .eq('user_id', userId),
    // Leagues this user has asked to join. Service client, as in
    // getJoinRequestStatus, so the league's name resolves for a non-member.
    createServiceClient()
      .from('game_join_requests')
      .select('games(id, name, slug)')
      .eq('user_id', userId)
      .eq('status', 'pending'),
  ])
  return {
    leagues: (memberships ?? []).flatMap((m) => {
      const game = m.games as unknown as GameRow | null
      return game ? [{ ...game, role: m.role as GameRole }] : []
    }),
    pending: (requests ?? []).flatMap((r) => {
      const game = r.games as unknown as HomePendingLeague | null
      return game ? [{ id: game.id, name: game.name, slug: game.slug }] : []
    }),
  }
}

/**
 * The date on a league's card: the scheduled (line-up set) week if there is
 * one, otherwise the next game day, skipping weeks already cancelled. Null
 * while the league has neither a game day nor a played game to infer one from.
 */
function nextMatchDate(weeks: Week[], scheduledDate: string | null, dayIndex?: number): string | null {
  if (scheduledDate) return scheduledDate
  if (dayIndex === undefined && !weeks.some((w) => w.status === 'played')) return null
  const cancelled = new Set(weeks.filter((w) => w.status === 'cancelled').map((w) => w.date))
  const candidate = parseWeekDate(getNextMatchDate(weeks, dayIndex))
  for (let i = 0; i < 8 && cancelled.has(formatWeekDate(candidate)); i++) {
    candidate.setDate(candidate.getDate() + 7)
  }
  return formatWeekDate(candidate)
}

/** One card per league, from the same cached reads the league's own Overview tab makes. */
export function getLeagueCards(leagues: MyLeague[]): Promise<HomeLeague[]> {
  return Promise.all(leagues.map(async (league): Promise<HomeLeague> => {
    const [weeks, players, claim, pendingCount] = await Promise.all([
      getWeeks(league.id),
      getPlayerStats(league.id),
      getMyClaimInfo(league.id),
      getPendingBadgeCount(league.id), // 0 for non-admins, no query
    ])
    const dayIndex = dayNameToIndex(league.day) ?? undefined
    const seed = getNextMatchSeed(weeks, league.kickoff_time)
    const scheduled = seed?.status === 'scheduled' ? seed : null
    const linked = claim.playerName ? players.find((p) => p.name === claim.playerName) ?? null : null
    const table = computeQuarterlyTable(weeks, leagueNow(), dayIndex)

    return {
      id: league.id,
      slug: league.slug,
      name: league.name,
      meta: [formatKickoffTime(league.kickoff_time), league.location].filter(Boolean).join(' · ') || null,
      nextDate: nextMatchDate(weeks, scheduled?.date ?? null, dayIndex),
      lineupsSet: scheduled !== null,
      team: !scheduled || !linked ? null
        : scheduled.teamA.includes(linked.name) ? 'A'
        : scheduled.teamB.includes(linked.name) ? 'B'
        : null,
      pendingCount,
      hasResults: weeks.some((w) => w.status === 'played'),
      isAdmin: league.role === 'admin' || league.role === 'creator',
      you: linked && {
        position: getQuarterStanding(table.allEntries, linked.name)?.position ?? null,
        quarterLabel: `Q${table.displayQ}`,
        form: linked.recentForm,
        lastGame: lastGameResult(weeks, linked.name),
      },
    }
  }))
}
