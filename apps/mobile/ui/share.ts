import { api } from '~/lib/api'
import { Share } from 'react-native'
import { SITE_URL } from '~/lib/env'
import { findRecordBreaks } from '@/lib/records'
import { buildDnfShareText, buildResultShareText, playerStatsAsOf, weeksUpTo, withShareLink } from '@/lib/shareText'
import type { AppLeague } from '@/lib/appTypes'
import type { Player, ShareLinkRequest, Week } from '@/lib/types'

export async function send(text: string): Promise<void> {
  // Cancelling the share sheet is not an error.
  await Share.share({ message: text }).catch(() => {})
}

/** Shares `text`, swapping its final link for a signed one with a preview when the server gives one. */
export async function sendWithLink(text: string, leagueId: string, request: ShareLinkRequest): Promise<void> {
  const link = await api<{ url?: string }>(`/api/league/${leagueId}/share-link`, 'POST', request).catch(() => null)
  await send(withShareLink(text, link?.url))
}

export const leagueUrl = (slug: string, token: string | null) => `${SITE_URL}/${slug}${token ? `?league=${token}` : ''}`

/** Shares a league's page, signed for its preview picture when the server can be reached. */
export async function shareLeague(slug: string, name: string): Promise<void> {
  const league = await api<AppLeague>(`/api/app/league/${slug}`).catch(() => null)
  await send(`${name} on Craft Football\n${leagueUrl(slug, league?.share.leagueToken ?? null)}`)
}

/** Shares a finished week, as it stood when it was played. */
export async function shareMatch({ league, weeks, players }: AppLeague, week: Week): Promise<void> {
  const base = {
    leagueName: league.name, leagueSlug: league.slug, week: week.week, date: week.date, format: week.format ?? '',
    teamA: week.teamA, teamB: week.teamB,
  }
  if (week.status === 'dnf') return send(buildDnfShareText({ ...base, teamARating: week.team_a_rating ?? null, teamBRating: week.team_b_rating ?? null, notes: week.notes ?? '' }))
  const asOf = weeksUpTo(weeks, week.id ?? '')
  const { shareText } = buildResultShareText({
    ...base, winner: week.winner, goalDifference: week.goal_difference ?? 0,
    teamARating: week.team_a_rating ?? 0, teamBRating: week.team_b_rating ?? 0,
    players: playerStatsAsOf(asOf.slice(0, -1)) as Player[], weeks: asOf,
    recordLines: findRecordBreaks(asOf, week),
  })
  return sendWithLink(shareText, league.id, { kind: 'result', weekId: week.id ?? '' })
}
