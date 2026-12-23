/**
 * @jest-environment jsdom
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { HonoursSection } from '@/components/HonoursSection'
import { YearCelebration } from '@/components/YearCelebration'
import { computeAllQuarters, computeQuarterlyTable } from '@/lib/sidebar-stats'
import type { Week } from '@/lib/types'

function games(year: number, month: number, day: number, count: number, winner: 'teamA' | 'teamB'): Week[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(year, month, day + i * 7)
    const mon = d.toLocaleString('en-GB', { month: 'short' }).slice(0, 3)
    return {
      id: `${year}-${month}-${i}`, season: String(year), week: month * 4 + i + 1, status: 'played', winner,
      date: `${d.getDate()} ${mon} ${year}`, teamA: ['Ann Lee'], teamB: ['Bob Hay'], goal_difference: 1,
    }
  })
}

const Q3 = games(2026, 7, 28, 5, 'teamA')
const Q4 = games(2026, 9, 2, 13, 'teamB') // every Friday to 25 Dec

function renderAt(weeks: Week[], now: Date, linked: string | null = null) {
  return render(
    <HonoursSection
      data={computeAllQuarters(weeks, now)}
      liveTable={computeQuarterlyTable(weeks, now)}
      linkedPlayerName={linked}
      leagueName="Test FC"
      leagueSlug="test-fc"
    />
  )
}

const tab = (name: RegExp | string) => screen.getByRole('button', { name })

beforeEach(() => {
  window.location.hash = ''
  Element.prototype.scrollIntoView = jest.fn()
})

describe('HonoursSection tabs', () => {
  it('opens on the live quarter, with a tab for each quarter and the year', () => {
    renderAt([...Q3, ...Q4.slice(0, 4)], new Date(2026, 9, 28))
    expect(tab('Q4 2026, Bob Hay leads')).toHaveAttribute('aria-pressed', 'true')
    expect(tab('Q4 2026, Bob Hay leads')).toHaveTextContent('Q4Bob')
    expect(tab('Q3 2026, Ann Lee won')).toHaveAttribute('aria-pressed', 'false')
    expect(tab('Q1 2026, no data')).toBeDisabled()
    expect(tab('Q1 2026, no data')).toHaveTextContent('N/A')
    expect(tab('Full year 2026, Ann Lee leads')).toBeEnabled()
    expect(screen.getByText('Autumn quarter')).toBeInTheDocument()
  })

  it('gives a quarter\'s dates without the year', () => {
    renderAt([...Q3, ...Q4], new Date(2027, 0, 2))
    expect(screen.getByText(/^Weeks 37–49 · 02 Oct – 25 Dec$/)).toBeInTheDocument()
  })

  it('marks a quarter with too few games DNF, and still opens its table', () => {
    renderAt([...games(2026, 3, 3, 3, 'teamA'), ...Q3, ...Q4.slice(0, 4)], new Date(2026, 9, 28))
    expect(tab('Q2 2026, did not finish')).toHaveTextContent('DNF')
    fireEvent.click(tab(/^Q2 2026/))
    expect(screen.getByText(/Only 3 games played/)).toBeInTheDocument()
  })

  it('shows a Live tag while the quarter has no leader', () => {
    renderAt(Q3, new Date(2026, 9, 1))
    expect(tab('Q4 2026, live')).toHaveTextContent('Q4Live')
  })

  it('marks a year with one crowned quarter DNF, and says what it was short of', () => {
    renderAt(Q4, new Date(2027, 0, 2))
    expect(tab('Full year 2026, did not finish')).toHaveTextContent('DNF')
    fireEvent.click(tab(/^Full year 2026/))
    expect(screen.getByText('Only 1 quarter had a champion. A year needs 2 quarters with at least 5 games each to crown one.')).toBeInTheDocument()
  })

  it('says when a year is only waiting on a missing result', () => {
    const unrecorded: Week = { ...games(2026, 4, 1, 1, 'teamA')[0], id: 'gap', status: 'unrecorded', winner: null }
    renderAt([unrecorded, ...Q3, ...Q4], new Date(2027, 0, 2))
    fireEvent.click(tab(/^Full year 2026/))
    expect(screen.getByText(/^A week is still missing its result/)).toBeInTheDocument()
  })

  it('has no banner on a crowned year', () => {
    renderAt([...Q3, ...Q4], new Date(2027, 0, 2))
    fireEvent.click(tab('Full year 2026, Bob Hay won'))
    expect(screen.queryByText(/A year needs|missing its result/)).not.toBeInTheDocument()
  })

  it('marks a past quarter DNF while one of its weeks has no result', () => {
    const unrecorded: Week = { ...games(2026, 4, 1, 1, 'teamA')[0], id: 'gap', status: 'unrecorded', winner: null }
    renderAt([...games(2026, 5, 5, 3, 'teamA'), unrecorded, ...Q3, ...Q4.slice(0, 4)], new Date(2026, 9, 28))
    expect(tab('Q2 2026, did not finish')).toBeDisabled()
  })

  it('shows the annual table so far, marking the viewer, with nothing to share', () => {
    renderAt([...Q3, ...Q4.slice(0, 4)], new Date(2026, 9, 28), 'Bob Hay')
    fireEvent.click(tab(/^Full year/))
    expect(screen.getByText('Full year so far')).toBeInTheDocument()
    expect(screen.getByText('9 of 18 played')).toBeInTheDocument()
    expect(screen.getByText('Bob Hay').parentElement).toHaveTextContent('You')
    expect(screen.queryByText('Share the glory')).not.toBeInTheDocument()
  })

  it('opens last year\'s Q4 until the new year has a result', () => {
    renderAt([...Q3, ...Q4], new Date(2027, 0, 2))
    const last = within(screen.getByRole('region', { name: '2026 season' }))
    expect(last.getByRole('button', { name: 'Q4 2026, Bob Hay won' })).toHaveAttribute('aria-pressed', 'true')
    expect(last.getByText('Share the glory')).toBeInTheDocument()
    const next = within(screen.getByRole('region', { name: '2027 season' }))
    expect(next.queryByText('Player')).not.toBeInTheDocument()
  })

  it('closes a season when its open tab is pressed again', () => {
    renderAt([...Q3, ...Q4], new Date(2027, 0, 2))
    fireEvent.click(tab(/^Q4 2026/))
    expect(screen.queryByText('Player')).not.toBeInTheDocument()
  })

  it.each([['#q-2026-3', 'Summer quarter'], ['#y-2026', 'Full year']])('opens the table linked by %s', async (hash, title) => {
    window.location.hash = hash
    renderAt([...Q3, ...Q4], new Date(2027, 0, 2))
    await waitFor(() => expect(screen.getByText(title)).toBeInTheDocument())
    await act(async () => { await new Promise(r => requestAnimationFrame(r)) })
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
  })
})

describe('YearCelebration', () => {
  it('names the champion of the year and each quarter\'s, and links to the annual table', () => {
    const { annual } = computeAllQuarters([...Q3, ...Q4], new Date(2027, 0, 2)).find(y => y.year === 2026)!
    render(<YearCelebration annual={annual} leagueSlug="test-fc" />)
    expect(screen.getByText('Bob Hay')).toBeInTheDocument()
    expect(screen.getByText('39 pts · 13 wins')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(['Q1N/A', 'Q2N/A', 'Q3Ann', 'Q4Bob'])
    expect(screen.getByRole('link')).toHaveAttribute('href', '/test-fc/honours#y-2026')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
