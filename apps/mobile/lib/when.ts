// How a game's day and time are written on cards and in the bar above the tabs.
import { DAY_LONG, daysAwayLabel, formatKickoffTime, formatLongFixtureDate, formatWeekDate, leagueNow, parseWeekDate } from '@/lib/dates'

const join = (day: string, kickoff: string | null | undefined) => [day, formatKickoffTime(kickoff)].filter(Boolean).join(', ')

/** 'Today, 8pm', 'Thursday, 8pm' within the week, then 'Thursday 18 June, 8pm'. */
export function gameDay(date: string, kickoff: string | null | undefined): string {
  const today = leagueNow()
  today.setHours(0, 0, 0, 0)
  const days = Math.round((parseWeekDate(date).getTime() - today.getTime()) / 86_400_000)
  if (days === 0 || days === 1) return join(daysAwayLabel(date)!, kickoff)
  return join(days > 1 && days < 7 ? DAY_LONG[parseWeekDate(date).getDay()] : formatLongFixtureDate(date), kickoff)
}

/** 'Thursday 18 June, 8pm'. */
export const fullGameDay = (date: string, kickoff: string | null | undefined) => join(formatLongFixtureDate(date), kickoff)

/** The same weekday a week on. */
export function weekAfter(date: string): string {
  const next = parseWeekDate(date)
  next.setDate(next.getDate() + 7)
  return formatWeekDate(next)
}
