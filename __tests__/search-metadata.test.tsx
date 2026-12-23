/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { getGameBySlug, getPendingBadgeCount, getWeeks } from '@/lib/fetchers'
import { loadSharedLeague } from '@/lib/shareLinksServer'

jest.mock('@/lib/fetchers', () => ({ getGameBySlug: jest.fn(), getWeeks: jest.fn(), getPendingBadgeCount: jest.fn() }))
jest.mock('@/lib/shareLinksServer', () => ({ ...jest.requireActual('@/lib/shareLinksServer'), loadSharedLeague: jest.fn() }))

import { leaguePageMetadata } from '@/lib/metadata'
import { metadata as leagueLayoutMetadata } from '@/app/[slug]/layout'
import { FaqAccordion } from '@/components/landing/FaqAccordion'

beforeEach(() => {
  jest.resetAllMocks()
  ;(getGameBySlug as jest.Mock).mockResolvedValue({ id: 'game-1', name: 'The Boot Room', slug: 'the-boot-room', day: null })
  ;(getWeeks as jest.Mock).mockResolvedValue([])
  ;(getPendingBadgeCount as jest.Mock).mockResolvedValue(0)
})

it('gives each public league tab its own description and canonical URL', async () => {
  const results = await leaguePageMetadata('the-boot-room', 'results')
  const players = await leaguePageMetadata('the-boot-room', 'players')
  expect(results.description).toContain('The Boot Room')
  expect(players.description).not.toBe(results.description)
  expect(results.alternates?.canonical).toBe('/the-boot-room/results')
  expect(players.alternates?.canonical).toBe('/the-boot-room/players')
})

it('leaves the canonical URL off a shared link, so its preview survives', async () => {
  ;(loadSharedLeague as jest.Mock).mockResolvedValue({
    leagueName: 'The Boot Room', slug: 'the-boot-room', gamesPlayed: 142, playerCount: 38, nextGame: null,
  })
  const meta = await leaguePageMetadata('the-boot-room', 'results', { league: 'l.tok' })
  expect(meta.openGraph).toBeDefined()
  expect(meta.alternates).toBeUndefined()
})

it('keeps closed FAQ answers in the page, hidden until opened', () => {
  render(<FaqAccordion />)
  const answer = screen.getByText(/It keeps track of who has paid/)
  expect(answer).not.toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Can people pay me through it?' }))
  expect(answer).toBeVisible()
})

it('keeps league pages out of search results on every tab', async () => {
  expect(leagueLayoutMetadata.robots).toEqual({ index: false })
  // A tab that set its own robots would replace the layout's.
  expect(await leaguePageMetadata('the-boot-room', 'results')).not.toHaveProperty('robots')
})
