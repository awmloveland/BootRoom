import { getGameBySlug, getPendingBadgeCount, getWeeks } from '@/lib/fetchers'
import { leagueShareTokenFor, loadSharedAnnual, loadSharedLeague, loadSharedLineup, loadSharedQuarter, loadSharedResult } from '@/lib/shareLinksServer'
import type { SharedLeague, SharedLineup, SharedResult, SharedTable } from '@/lib/types'

jest.mock('@/lib/fetchers', () => ({
  getGameBySlug: jest.fn(),
  getWeeks: jest.fn(),
  getPendingBadgeCount: jest.fn(),
}))
jest.mock('@/lib/shareLinksServer', () => ({ ...jest.requireActual('@/lib/shareLinksServer'), leagueShareTokenFor: jest.fn(), loadSharedLineup: jest.fn(), loadSharedResult: jest.fn(), loadSharedQuarter: jest.fn(), loadSharedAnnual: jest.fn(), loadSharedLeague: jest.fn() }))

import { leaguePageLabel, leaguePageMetadata } from '@/lib/metadata'

const LINEUP: SharedLineup = {
  leagueName: 'The Boot Room',
  slug: 'the-boot-room',
  week: 13,
  date: '06 Oct 2026',
  format: '6-a-side',
  teamA: ['Marcus Reid'],
  teamB: ['Callum Shaw'],
  location: null,
  kickoffTime: '19:00',
}

beforeEach(() => {
  jest.resetAllMocks()
  ;(getGameBySlug as jest.Mock).mockResolvedValue({ id: 'game-1', name: 'The Boot Room', slug: 'the-boot-room', day: null })
  ;(getWeeks as jest.Mock).mockResolvedValue([])
  ;(getPendingBadgeCount as jest.Mock).mockResolvedValue(0)
  ;(leagueShareTokenFor as jest.Mock).mockReturnValue('own.tok')
})

describe('leaguePageMetadata with a lineup token', () => {
  it('adds the preview tags for a valid token', async () => {
    const plain = await leaguePageMetadata('the-boot-room', 'results')
    ;(loadSharedLineup as jest.Mock).mockResolvedValue(LINEUP)
    const meta = await leaguePageMetadata('the-boot-room', 'results', { lineup: 'tok.sig' })
    expect(loadSharedLineup).toHaveBeenCalledWith('tok.sig')
    expect(meta.title).toEqual(plain.title)
    expect(meta.openGraph?.title).toBe('Week 13 lineups · The Boot Room')
    expect(meta.openGraph?.description).toBe('Tue 06 Oct · 19:00')
    expect(meta.openGraph?.images).toEqual([expect.objectContaining({ url: '/api/og/lineup?t=tok.sig' })])
    expect(meta.twitter).toEqual(expect.objectContaining({ card: 'summary_large_image' }))
  })

  it('works on the Overview tab too', async () => {
    ;(loadSharedLineup as jest.Mock).mockResolvedValue(LINEUP)
    const meta = await leaguePageMetadata('the-boot-room', 'overview', { lineup: 'tok.sig' })
    expect(meta.openGraph?.title).toBe('Week 13 lineups · The Boot Room')
  })

  it('ignores a token that does not resolve', async () => {
    ;(loadSharedLineup as jest.Mock).mockResolvedValue(null)
    const meta = await leaguePageMetadata('the-boot-room', 'results', { lineup: 'bad' })
    expect(meta.openGraph?.title).toBe('Results · The Boot Room')
  })

  it('ignores a token for another league', async () => {
    ;(loadSharedLineup as jest.Mock).mockResolvedValue({ ...LINEUP, slug: 'other-league' })
    const meta = await leaguePageMetadata('the-boot-room', 'results', { lineup: 'tok.sig' })
    expect(meta.openGraph?.title).toBe('Results · The Boot Room')
  })

  it('ignores tokens on other tabs', async () => {
    const meta = await leaguePageMetadata('the-boot-room', 'players', { lineup: 'tok.sig' })
    expect(meta.openGraph?.title).toBe('Players · The Boot Room')
    expect(loadSharedLineup).not.toHaveBeenCalled()
  })
})

const RESULT: SharedResult = {
  leagueName: 'The Boot Room', slug: 'the-boot-room', week: 41, date: '06 Oct 2026',
  winner: 'teamB', goalDifference: 2, teamA: [], teamB: [], highlights: [],
}
const QUARTER: SharedTable = {
  leagueName: 'The Boot Room', slug: 'the-boot-room', year: 2026, q: 3, seasonName: 'Summer',
  dateRange: { from: '07 Jul 2026', to: '29 Sep 2026' }, gamesPlayed: 12, gamesLeft: 0, live: false, crowned: true,
  leaders: [{ name: 'Jordan Hale', played: 10, won: 8, drew: 0, lost: 2, goalDiff: 9, points: 24 }],
}
const LEAGUE: SharedLeague = { leagueName: 'The Boot Room', slug: 'the-boot-room', gamesPlayed: 142, playerCount: 38, nextGame: null }

describe('leaguePageMetadata with other share tokens', () => {
  it('adds a result preview on Results and Overview', async () => {
    ;(loadSharedResult as jest.Mock).mockResolvedValue(RESULT)
    for (const page of ['results', 'overview'] as const) {
      const meta = await leaguePageMetadata('the-boot-room', page, { result: 'r.tok' })
      expect(meta.openGraph?.title).toBe('Week 41 result · The Boot Room')
      expect(meta.openGraph?.images).toEqual([expect.objectContaining({ url: '/api/og/result?t=r.tok' })])
      expect(meta.openGraph?.description).toBe('Team B won by 2 · Tue 06 Oct')
      expect(meta.twitter).toEqual(expect.objectContaining({ card: 'summary_large_image' }))
    }
  })

  it('adds a quarter preview on Seasons only', async () => {
    ;(loadSharedQuarter as jest.Mock).mockResolvedValue(QUARTER)
    const honours = await leaguePageMetadata('the-boot-room', 'honours', { quarter: 'q.tok' })
    expect(honours.openGraph?.title).toBe('Q3 2026 champion · The Boot Room')
    expect(honours.openGraph?.description).toBe('Jordan Hale wins the Summer quarter with 24 pts')
    expect(honours.openGraph?.images).toEqual([expect.objectContaining({ url: '/api/og/quarter?t=q.tok' })])
    const results = await leaguePageMetadata('the-boot-room', 'results', { quarter: 'q.tok' })
    expect(results.openGraph?.title).toBe('Results · The Boot Room')
  })

  it('adds a full-year preview on Seasons only', async () => {
    ;(loadSharedAnnual as jest.Mock).mockResolvedValue({ ...QUARTER, q: null, seasonName: null, dateRange: null, live: true, crowned: false })
    const honours = await leaguePageMetadata('the-boot-room', 'honours', { annual: 'a.tok' })
    expect(honours.openGraph?.title).toBe('2026 table so far · The Boot Room')
    expect(honours.openGraph?.description).toBe('12 games played · 1. Jordan Hale')
    expect(honours.openGraph?.images).toEqual([expect.objectContaining({ url: '/api/og/annual?t=a.tok' })])
    const results = await leaguePageMetadata('the-boot-room', 'results', { annual: 'a.tok' })
    expect(results.openGraph?.title).toBe('Results · The Boot Room')
  })

  it('adds a league preview on any tab', async () => {
    ;(loadSharedLeague as jest.Mock).mockResolvedValue(LEAGUE)
    const meta = await leaguePageMetadata('the-boot-room', 'players', { league: 'l.tok' })
    expect(meta.openGraph?.description).toBe('142 games played')
    expect(meta.openGraph?.images).toEqual([expect.objectContaining({ url: '/api/og/league?t=l.tok' })])
  })

  it('prefers a lineup over a result over a league', async () => {
    ;(loadSharedLineup as jest.Mock).mockResolvedValue(LINEUP)
    ;(loadSharedResult as jest.Mock).mockResolvedValue(RESULT)
    ;(loadSharedLeague as jest.Mock).mockResolvedValue(LEAGUE)
    const all = await leaguePageMetadata('the-boot-room', 'results', { lineup: 'a', result: 'b', league: 'c' })
    expect(all.openGraph?.title).toBe('Week 13 lineups · The Boot Room')
    const noLineup = await leaguePageMetadata('the-boot-room', 'results', { result: 'b', league: 'c' })
    expect(noLineup.openGraph?.title).toBe('Week 41 result · The Boot Room')
  })

  it('falls through to a valid result when the lineup is for another league', async () => {
    ;(loadSharedLineup as jest.Mock).mockResolvedValue({ ...LINEUP, slug: 'other' })
    ;(loadSharedResult as jest.Mock).mockResolvedValue(RESULT)
    const meta = await leaguePageMetadata('the-boot-room', 'results', { lineup: 'a', result: 'b' })
    expect(meta.openGraph?.title).toBe('Week 41 result · The Boot Room')
  })

  it('prefers a quarter over a league on Seasons', async () => {
    ;(loadSharedQuarter as jest.Mock).mockResolvedValue(QUARTER)
    ;(loadSharedLeague as jest.Mock).mockResolvedValue(LEAGUE)
    const meta = await leaguePageMetadata('the-boot-room', 'honours', { quarter: 'q', league: 'l' })
    expect(meta.openGraph?.title).toBe('Q3 2026 champion · The Boot Room')
  })

  it('ignores tokens for another league and array params', async () => {
    ;(loadSharedLeague as jest.Mock).mockResolvedValue({ ...LEAGUE, slug: 'other' })
    expect((await leaguePageMetadata('the-boot-room', 'players', { league: 'c' })).openGraph?.title).toBe('Players · The Boot Room')
    expect((await leaguePageMetadata('the-boot-room', 'players', { league: ['c', 'd'] })).openGraph?.title).toBe('Players · The Boot Room')
  })
})

describe('leaguePageMetadata without a share token', () => {
  it('previews the league and tab with their own image', async () => {
    const meta = await leaguePageMetadata('the-boot-room', 'honours')
    expect(meta.openGraph?.title).toBe('Seasons · The Boot Room')
    expect(meta.openGraph?.description).toBe('0 games played')
    expect(meta.openGraph?.images).toEqual([expect.objectContaining({ url: '/api/og/league?t=own.tok&page=honours' })])
    expect(meta.twitter).toEqual(expect.objectContaining({ card: 'summary_large_image', title: 'Seasons · The Boot Room' }))
    for (const loader of [loadSharedLineup, loadSharedResult, loadSharedQuarter, loadSharedAnnual, loadSharedLeague]) {
      expect(loader).not.toHaveBeenCalled()
    }
  })

  it('uses just the league name on Overview', async () => {
    const meta = await leaguePageMetadata('the-boot-room', 'overview')
    expect(meta.openGraph?.title).toBe('The Boot Room')
    expect(meta.openGraph?.images).toEqual([expect.objectContaining({ url: '/api/og/league?t=own.tok' })])
  })

  it('keeps the league name but the default image when signing is not configured', async () => {
    ;(leagueShareTokenFor as jest.Mock).mockReturnValue(null)
    const meta = await leaguePageMetadata('the-boot-room', 'results')
    expect(meta.openGraph?.title).toBe('Results · The Boot Room')
    expect(meta.openGraph?.images).toEqual([expect.objectContaining({ url: '/api/og/default' })])
  })

  it('adds nothing for an unknown league', async () => {
    ;(getGameBySlug as jest.Mock).mockResolvedValue(null)
    expect(await leaguePageMetadata('nope', 'results')).toEqual({})
  })
})

describe('leaguePageLabel', () => {
  it('names league pages and nothing else', () => {
    expect(leaguePageLabel('honours')).toBe('Seasons')
    for (const key of [null, '', 'toString', 'Buy now']) expect(leaguePageLabel(key)).toBeUndefined()
  })
})
