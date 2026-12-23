import { computeAllQuarters, crownedYearsFrom } from '../sidebar-stats'
import type { Week, WeekStatus } from '@/lib/types'

/** Weekly Fridays from `from`, all won by Team A unless `winner` says otherwise. */
function fridays(from: Date, count: number, firstWeek: number, winner: 'teamA' | 'teamB' = 'teamA'): Week[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i * 7)
    return week(firstWeek + i, d, 'played', winner)
  })
}

function week(num: number, d: Date, status: WeekStatus, winner: 'teamA' | 'teamB' | null = null): Week {
  const month = d.toLocaleString('en-GB', { month: 'short' }).slice(0, 3)
  return {
    id: `w${num}-${d.getFullYear()}`, season: String(d.getFullYear()), week: num,
    date: `${d.getDate()} ${month} ${d.getFullYear()}`, status,
    teamA: ['Ann'], teamB: ['Bob'], winner, goal_difference: 1,
  }
}

const Q3 = fridays(new Date(2026, 7, 28), 5, 34)            // 28 Aug to 25 Sep, Ann wins 5
const Q4_START = fridays(new Date(2026, 9, 2), 12, 39, 'teamB') // 2 Oct to 18 Dec, Bob wins 12
const FINAL = week(51, new Date(2026, 11, 25), 'played', 'teamB') // the last Friday of 2026

const annualOf = (weeks: Week[], now: Date, year = 2026) =>
  computeAllQuarters(weeks, now).find(y => y.year === year)!.annual

describe('annual table', () => {
  it('adds every quarter together and counts the games left', () => {
    const annual = annualOf([...Q3, ...Q4_START], new Date(2026, 11, 22))
    expect(annual.status).toBe('in_progress')
    expect(annual.gamesPlayed).toBe(17)
    expect(annual.gamesLeft).toBe(1)
    expect(annual.champion).toBeUndefined()
    expect(annual.entries.map(e => [e.name, e.played, e.won, e.points])).toEqual([['Bob', 17, 12, 36], ['Ann', 17, 5, 15]])
  })

  it('counts games left across the quarters still to come', () => {
    // From Wed 16 Sep 2026: 18 and 25 Sep, then 13 Fridays in Q4.
    expect(annualOf(Q3.slice(0, 3), new Date(2026, 8, 16)).gamesLeft).toBe(15)
  })

  it('crowns the champion on the final result, before the year is out', () => {
    const annual = annualOf([...Q3, ...Q4_START, FINAL], new Date(2026, 11, 25))
    expect(annual).toMatchObject({
      status: 'completed', champion: 'Bob', gamesLeft: 0,
      quarterChampions: [{ q: 3, name: 'Ann' }, { q: 4, name: 'Bob' }],
    })
  })

  it('keeps a past year crowned', () => {
    const years = computeAllQuarters([...Q3, ...Q4_START, FINAL], new Date(2027, 1, 1))
    expect(crownedYearsFrom(years).map(a => [a.year, a.champion])).toEqual([[2026, 'Bob']])
  })

  it('crowns nobody while a week still needs a result', () => {
    const weeks = [...Q3, week(33, new Date(2026, 7, 21), 'unrecorded'), ...Q4_START, FINAL]
    expect(annualOf(weeks, new Date(2027, 1, 1)).champion).toBeUndefined()
  })

  it('crowns nobody when only one quarter had a champion', () => {
    const annual = annualOf([...Q4_START, FINAL], new Date(2027, 1, 1))
    expect(annual.status).toBe('completed')
    expect(annual.champion).toBeUndefined()
  })
})
