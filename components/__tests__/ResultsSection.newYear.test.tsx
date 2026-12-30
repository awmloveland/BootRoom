/**
 * @jest-environment jsdom
 */
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { ResultsSection } from '@/components/ResultsSection'
import { PublicResultsSection } from '@/components/PublicResultsSection'
import type { ResultsCelebration } from '@/lib/sidebar-stats'
import type { Week } from '@/lib/types'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}))
jest.mock('@/components/NextMatchCard', () => ({ NextMatchCard: () => <div data-testid="next-match" /> }))
jest.mock('@/components/YearCelebration', () => ({
  YearCelebration: ({ annual }: { annual: { year: number } }) => <div data-testid={`champion-${annual.year}`} />,
}))
jest.mock('@/components/MatchCard', () => ({
  MatchCard: ({ week }: { week: Week }) => <div data-testid={`week-${week.season}-${week.week}`} />,
}))

const last: Week = { id: 'a', season: '2026', week: 52, date: '28 Dec 2026', status: 'played', teamA: [], teamB: [], winner: 'teamA' }
const first: Week = { ...last, id: 'b', season: '2027', week: 1, date: '04 Jan 2027' }
const celebration = { quarters: [], years: [{ year: 2026 }], leagueName: 'L', leagueSlug: 'l' } as unknown as ResultsCelebration

const member = (weeks: Week[]) => (
  <ResultsSection gameId="g" leagueSlug="l" weeks={weeks} goalkeepers={[]} initialScheduledWeek={null} canAutoPick
    allPlayers={[]} leagueDayIndex={1} isAdmin celebration={celebration} />
)
const visitor = (weeks: Week[]) => (
  <PublicResultsSection gameId="g" leagueSlug="l" leagueName="L" weeks={weeks} nextWeek={null} celebration={celebration}
    resultShareUrl={null} kickoffTime={null} leagueDayIndex={1} />
)

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date('2026-12-30T12:00:00Z'))
  window.history.replaceState(null, '', '/l/results')
})
afterEach(() => jest.useRealTimers())

describe('Results at the turn of the year', () => {
  it('opens on the new year with the next match and last season’s champion', () => {
    render(member([last]))
    expect(screen.getByRole('tab', { name: '2027' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByTestId('next-match')).toBeVisible()
    expect(screen.getByTestId('champion-2026')).toBeInTheDocument()
    expect(screen.queryByTestId('week-2026-52')).not.toBeInTheDocument()
  })

  it('goes back to last season’s results from the button', () => {
    render(member([last]))
    fireEvent.click(screen.getByRole('button', { name: 'See all 2026 results' }))
    expect(screen.getByTestId('week-2026-52')).toBeInTheDocument()
    expect(screen.queryByText('Last season')).not.toBeInTheDocument()
    expect(window.location.search).toBe('?year=2026')
  })

  it('stays on the new year once teams are picked', () => {
    render(member([{ ...first, status: 'scheduled' }, last]))
    expect(screen.getByRole('tab', { name: '2027' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByTestId('champion-2026')).toBeInTheDocument()
  })

  it('drops last season once the new year has a result', () => {
    render(member([first, last]))
    expect(screen.getByTestId('week-2027-1')).toBeInTheDocument()
    expect(screen.queryByText('Last season')).not.toBeInTheDocument()
  })

  it('stays on the old year while its last game has no result', () => {
    render(member([{ ...last, status: 'unrecorded' }]))
    expect(screen.queryByRole('tab', { name: '2027' })).not.toBeInTheDocument()
    expect(screen.getByTestId('week-2026-52')).toBeInTheDocument()
  })

  it('tells visitors when the new season starts', () => {
    render(visitor([last]))
    expect(screen.getByText('Week 1')).toBeInTheDocument()
    expect(screen.getByText('04 Jan 2027')).toBeInTheDocument()
    expect(screen.getByTestId('champion-2026')).toBeInTheDocument()
  })
})
