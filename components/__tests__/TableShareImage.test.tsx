/**
 * @jest-environment jsdom
 */
import { render, screen } from '@testing-library/react'
import { championRecord, TableImage } from '@/components/og/TableShareImage'
import type { SharedTable } from '@/lib/types'

const QUARTER: SharedTable = {
  leagueName: 'The Boot Room',
  slug: 'the-boot-room',
  year: 2026,
  q: 3,
  seasonName: 'Summer',
  dateRange: { from: '07 Jul 2026', to: '29 Sep 2026' },
  live: false,
  crowned: true,
  gamesPlayed: 12,
  gamesLeft: 0,
  leaders: [
    { name: 'Jordan Hale', played: 10, won: 8, drew: 0, lost: 2, goalDiff: 9, points: 24 },
    { name: 'Sam Okafor', played: 11, won: 7, drew: 0, lost: 4, goalDiff: 3, points: 21 },
    { name: 'Kit Marsh', played: 12, won: 6, drew: 1, lost: 5, goalDiff: -2, points: 19 },
  ],
}

describe('TableImage', () => {
  it('crowns the champion with their record and the podium', () => {
    render(<TableImage table={QUARTER} />)
    expect(screen.getByText('The Boot Room')).toBeInTheDocument()
    expect(screen.getByText('07 Jul – 29 Sep · 12 games')).toBeInTheDocument()
    expect(screen.getByText('Q3 2026 · Summer champion')).toBeInTheDocument()
    expect(screen.getByText('Jordan Hale')).toBeInTheDocument()
    expect(screen.getByText('24 pts · 8 wins')).toBeInTheDocument()
    expect(screen.getByText('Sam Okafor · 21')).toBeInTheDocument()
    expect(screen.getByText('Kit Marsh · 19')).toBeInTheDocument()
  })

  it('leaves out the podium line for a one-player table', () => {
    render(<TableImage table={{ ...QUARTER, leaders: QUARTER.leaders.slice(0, 1) }} />)
    expect(screen.queryByText('Sam Okafor · 21')).not.toBeInTheDocument()
  })

  it('crowns the Champion of the Year', () => {
    render(<TableImage table={{ ...QUARTER, q: null, seasonName: null, dateRange: null, gamesPlayed: 48 }} />)
    expect(screen.getByText('2026 · Champion of the Year')).toBeInTheDocument()
    expect(screen.getByText('48 games played')).toBeInTheDocument()
  })

  it('shows the standings while there is no champion', () => {
    render(<TableImage table={{ ...QUARTER, live: true, crowned: false, gamesPlayed: 8, gamesLeft: 3 }} />)
    expect(screen.getByText('Q3 2026 table so far')).toBeInTheDocument()
    expect(screen.getByText('8 of 11 games played')).toBeInTheDocument()
    expect(screen.getByText('Jordan Hale')).toBeInTheDocument()
    expect(screen.getByText('+9')).toBeInTheDocument()
    expect(screen.queryByText(/champion/i)).not.toBeInTheDocument()
  })
})

describe('championRecord', () => {
  it('mentions draws only when there are some', () => {
    expect(championRecord({ name: 'x', points: 10, won: 3, drew: 1 })).toBe('10 pts · 3 wins · 1 draw')
    expect(championRecord({ name: 'x', points: 3, won: 1, drew: 0 })).toBe('3 pts · 1 win')
  })
})
