/**
 * @jest-environment jsdom
 */
import { act, fireEvent, render, screen } from '@testing-library/react'
import { HonoursSection } from '@/components/HonoursSection'
import type { HonoursYear } from '@/lib/sidebar-stats'

const writeText = jest.fn().mockResolvedValue(undefined)
beforeEach(() => {
  writeText.mockClear()
  Object.defineProperty(window, 'innerWidth', { value: 1024, configurable: true })
  Object.defineProperty(window.navigator, 'clipboard', { value: { writeText }, configurable: true })
})

const DATA: HonoursYear[] = [{
  year: 2026,
  completedCount: 1,
  quarters: [{
    q: 2, year: 2026, quarterLabel: 'Q2 26', seasonName: 'Spring', status: 'completed',
    weekRange: { from: 1, to: 6 }, dateRange: { from: '07 Apr 2026', to: '12 May 2026' }, champion: 'Marcus',
    entries: [{ name: 'Marcus', played: 6, won: 5, drew: 1, lost: 0, points: 16, goalDiff: 9 }],
    awards: [], gamesPlayed: 6,
  }],
  annual: { year: 2026, status: 'in_progress', entries: [], gamesPlayed: 6, gamesLeft: 0, quarterChampions: [{ q: 2, name: 'Marcus' }], unfinishedQuarters: [] },
}]

it('shares the signed quarter link from a completed quarter', async () => {
  render(
    <HonoursSection data={DATA} leagueName="Test FC" leagueSlug="test-fc"
      shareUrls={{ '2026-2': 'https://craft-football.com/test-fc/honours?quarter=tok#q-2026-2' }} />
  )
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Share the glory' }))
  })
  expect((writeText.mock.calls[0][0] as string).split('\n').pop()).toBe(
    '🔗 https://craft-football.com/test-fc/honours?quarter=tok#q-2026-2'
  )
})

it('shares the full-year table once it has games', async () => {
  const [season] = DATA
  const entries = season.quarters[0].entries!
  render(
    <HonoursSection
      data={[{ ...season, annual: { ...season.annual, entries, gamesLeft: 20 } }]}
      leagueName="Test FC" leagueSlug="test-fc"
      shareUrls={{ '2026': 'https://craft-football.com/test-fc/honours?annual=tok#y-2026' }}
    />
  )
  fireEvent.click(screen.getByRole('button', { name: /^Full year 2026/ }))
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Share this table' }))
  })
  expect(writeText.mock.calls[0][0]).toBe([
    '📊 2026 table so far',
    '⚽ Test FC · Full year',
    '📅 6 of 26 games played',
    '',
    '1. Marcus · 16pts (P6 W5 D1 L0)',
    '',
    '🔗 https://craft-football.com/test-fc/honours?annual=tok#y-2026',
  ].join('\n'))
})

it('has nothing to share from a table with no games', () => {
  render(<HonoursSection data={DATA} leagueName="Test FC" leagueSlug="test-fc" />)
  fireEvent.click(screen.getByRole('button', { name: /^Full year 2026/ }))
  expect(screen.queryByRole('button', { name: /^Share/ })).not.toBeInTheDocument()
})
