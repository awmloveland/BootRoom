// lib/metadata.ts
import type { Metadata } from 'next'
import { buildLeagueTitle, dayNameToIndex, getLeagueTitleStatus, leagueNow } from '@/lib/utils'
import { getGameBySlug, getWeeks, getPendingBadgeCount } from '@/lib/fetchers'
import {
  buildLeaguePageShareMetadata,
  buildLeagueShareMetadata,
  buildLineupShareMetadata,
  buildResultShareMetadata,
  buildTableShareMetadata,
} from '@/lib/shareLinks'
import {
  leagueShareTokenFor,
  loadSharedAnnual,
  loadSharedLeague,
  loadSharedLineup,
  loadSharedQuarter,
  loadSharedResult,
  sharedLeagueFrom,
} from '@/lib/shareLinksServer'

// Matches the labels in LeagueTabNav (a client module, so not importable here).
const PAGE_LABELS = {
  overview: 'Overview',
  results: 'Results',
  players: 'Players',
  honours: 'Seasons',
  records: 'Records',
  'lineup-lab': 'Lineup Lab',
  admin: 'Admin',
  settings: 'Settings',
} as const

export type LeaguePage = keyof typeof PAGE_LABELS

/** The tab's label for a page key from a URL. Undefined for anything that isn't a league page. */
export function leaguePageLabel(key: string | null): string | undefined {
  return key && Object.hasOwn(PAGE_LABELS, key) ? PAGE_LABELS[key as LeaguePage] : undefined
}

export type PageSearchParams = Record<string, string | string[] | undefined>

/**
 * Tab title for a league page. Overview and Results, the league's landing
 * tabs, swap their label for what is happening today ("Match day",
 * "Full time: Team A won"). Admins get their pending join requests and claims
 * as a leading count.
 *
 * Shares the request-cached fetchers with the page and tabs layout, so it adds
 * no queries. The Open Graph tags preview what a share token in the query
 * string points at (see sharePreview), or else the league and tab.
 */
export async function leaguePageMetadata(
  slug: string,
  page: LeaguePage,
  searchParams: PageSearchParams = {}
): Promise<Metadata> {
  const game = await getGameBySlug(slug)
  if (!game) return {}

  const [weeks, pendingCount, preview] = await Promise.all([
    getWeeks(game.id),
    getPendingBadgeCount(game.id), // 0 for non-admins
    sharePreview(slug, page, searchParams),
  ])

  const status = page === 'overview' || page === 'results'
    ? getLeagueTitleStatus(weeks, leagueNow(), dayNameToIndex(game.day ?? null) ?? undefined)
    : null

  const title = {
    absolute: buildLeagueTitle({ page: status ?? PAGE_LABELS[page], leagueName: game.name, pendingCount }),
  }
  return {
    title,
    ...(preview ?? buildLeaguePageShareMetadata(
      sharedLeagueFrom({ ...game, slug }, weeks),
      page === 'overview' ? null : { key: page, label: PAGE_LABELS[page] },
      leagueShareTokenFor(game.id)
    )),
  }
}

/**
 * Open Graph tags for the first share token in the query string that
 * resolves to this league. Lineup and result links land on Overview or
 * Results, quarter and annual links on Seasons, and league links on any tab.
 */
async function sharePreview(slug: string, page: LeaguePage, searchParams: PageSearchParams): Promise<Metadata | null> {
  const param = (key: string) => {
    const value = searchParams[key]
    return typeof value === 'string' && value ? value : undefined
  }
  const landing = page === 'overview' || page === 'results'
  const lineupToken = landing ? param('lineup') : undefined
  const resultToken = landing ? param('result') : undefined
  const quarterToken = page === 'honours' ? param('quarter') : undefined
  const annualToken = page === 'honours' ? param('annual') : undefined
  const leagueToken = param('league')

  const [lineup, result, quarter, annual, league] = await Promise.all([
    lineupToken ? loadSharedLineup(lineupToken) : null,
    resultToken ? loadSharedResult(resultToken) : null,
    quarterToken ? loadSharedQuarter(quarterToken) : null,
    annualToken ? loadSharedAnnual(annualToken) : null,
    leagueToken ? loadSharedLeague(leagueToken) : null,
  ])

  if (lineupToken && lineup?.slug === slug) return buildLineupShareMetadata(lineup, lineupToken)
  if (resultToken && result?.slug === slug) return buildResultShareMetadata(result, resultToken)
  if (quarterToken && quarter?.slug === slug) return buildTableShareMetadata(quarter, quarterToken)
  if (annualToken && annual?.slug === slug) return buildTableShareMetadata(annual, annualToken)
  if (leagueToken && league?.slug === slug) return buildLeagueShareMetadata(league, leagueToken)
  return null
}
