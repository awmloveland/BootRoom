/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'

const push = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: jest.fn(), refresh: jest.fn() }),
  usePathname: () => '/new/hackney/players',
}))

import { TeamPicker } from '@/components/team-picker/TeamPicker'
import { RosterWizard, type RosterPlayer } from '@/components/new-league/RosterWizard'
import { DRAFT_KEY } from '@/components/new-league/useSessionState'

const LIST = '1. Will Loveland\n2. Bob (GK)\n3. Carl\n4. Dan (GK)\n5. Eve\n6. Fay'
const column = (side: 'A' | 'B') => screen.getByRole('heading', { name: `Team ${side}` }).parentElement as HTMLElement
const team = (side: 'A' | 'B') => within(column(side)).getAllByRole('button').map((b) => (b.textContent ?? '').replace(/GK$/, ''))

function pick(list = LIST) {
  render(<TeamPicker />)
  fireEvent.change(screen.getByLabelText('Who is playing?'), { target: { value: list } })
  fireEvent.click(screen.getByRole('button', { name: /^Pick teams/ }))
}

beforeEach(() => {
  push.mockReset()
  sessionStorage.clear()
  window.scrollTo = jest.fn()
})

describe('TeamPicker', () => {
  it('needs four names', () => {
    render(<TeamPicker />)
    fireEvent.change(screen.getByLabelText('Who is playing?'), { target: { value: 'A\nB\nC' } })
    expect(screen.getByRole('button', { name: 'Add at least 4 names' })).toBeDisabled()
  })

  it('splits the list evenly with a keeper on each side', () => {
    pick()
    expect(team('A')).toHaveLength(3)
    expect(team('B')).toHaveLength(3)
    expect(team('A').filter((n) => n === 'Bob' || n === 'Dan')).toHaveLength(1)
  })

  it('puts two players marked above average on opposite sides', () => {
    pick()
    for (const name of ['Carl', 'Eve']) {
      fireEvent.click(within(screen.getByRole('radiogroup', { name: `Strength of ${name}` })).getByRole('radio', { name: 'Above average' }))
    }
    expect(team('A').filter((n) => n === 'Carl' || n === 'Eve')).toHaveLength(1)
    expect(screen.getByText('Even on paper')).toBeInTheDocument()
  })

  it('says when the split is the most level one, and calls a favourite after a swap', () => {
    pick()
    for (const [name, label] of [['Carl', 'Above average'], ['Eve', 'Above average'], ['Fay', 'Below average']]) {
      fireEvent.click(within(screen.getByRole('radiogroup', { name: `Strength of ${name}` })).getByRole('radio', { name: label }))
    }
    expect(screen.getByText('As even as these players get')).toBeInTheDocument()
    const strong = team('A').includes('Carl') ? 'Carl' : 'Eve'
    const weaker = team('B').find((n) => n !== 'Carl' && n !== 'Eve') as string
    fireEvent.click(within(column('A')).getByRole('button', { name: strong }))
    fireEvent.click(within(column('B')).getByRole('button', { name: new RegExp(`^${weaker}`) }))
    expect(screen.queryByText('As even as these players get')).toBeNull()
  })

  it('swaps two tapped players and undoes it', () => {
    pick()
    const [a, b] = [team('A')[2], team('B')[2]]
    fireEvent.click(within(column('A')).getByRole('button', { name: a }))
    fireEvent.click(within(column('B')).getByRole('button', { name: b }))
    expect(team('A')).toContain(b)
    expect(team('B')).toContain(a)
    fireEvent.click(screen.getByRole('button', { name: 'Undo swaps' }))
    expect(team('A')).toContain(a)
  })

  it('gives the smaller side the stronger players when numbers are odd', () => {
    pick('Al\nBo\nCy\nDi\nEd\nFi\nGus')
    for (const name of ['Al', 'Bo']) {
      fireEvent.click(within(screen.getByRole('radiogroup', { name: `Strength of ${name}` })).getByRole('radio', { name: 'Above average' }))
    }
    const smaller = team('A').length < team('B').length ? team('A') : team('B')
    expect(smaller).toHaveLength(3)
    expect(smaller).toEqual(expect.arrayContaining(['Al', 'Bo']))
  })

  it('carries the players into Who plays once, matching the creator to their own row', async () => {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ name: 'Old', created: { id: 'g0', slug: 'old' } }))
    pick()
    fireEvent.click(within(screen.getByRole('radiogroup', { name: 'Strength of Eve' })).getByRole('radio', { name: 'Above average' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save these players' }))
    expect(push).toHaveBeenCalledWith('/new')
    expect(sessionStorage.getItem(DRAFT_KEY)).toBeNull()

    const you: RosterPlayer = { id: 'Will Loveland', name: 'Will Loveland', you: true, mentality: 'balanced', strength: 'average' }
    const first = render(<RosterWizard leagueId="g1" slug="hackney" initial={[you]} stepOffset={0} />)
    await waitFor(() => expect(first.getByDisplayValue('Bob')).toBeInTheDocument())
    expect(first.getByText(/^6 players/)).toBeInTheDocument()
    const stored = JSON.parse(sessionStorage.getItem('new-league:roster:hackney') as string).players as RosterPlayer[]
    expect(stored.find((p) => p.name === 'Bob')?.mentality).toBe('goalkeeper')
    expect(stored.find((p) => p.name === 'Eve')?.strength).toBe('above')
    first.unmount()

    const second = render(<RosterWizard leagueId="g2" slug="other" initial={[you]} stepOffset={0} />)
    expect(second.queryByDisplayValue('Bob')).toBeNull()
  })
})
