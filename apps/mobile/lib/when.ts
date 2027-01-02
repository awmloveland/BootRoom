// How a game's day and time are written on cards and in the bar above the tabs.
import { DAY_LONG, daysAwayLabel, formatKickoffTime, formatWeekDate, leagueNow, parseWeekDate } from '@/lib/dates'

const MONTHS: Record<string, string> = {
  Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June',
  Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December',
}

/** 'June' */
export const monthOf = (date: string) => MONTHS[date.slice(3, 6)]

/** 'Thursday 11 June' */
export const longDate = (date: string) => `${DAY_LONG[parseWeekDate(date).getDay()]} ${parseInt(date, 10)} ${monthOf(date)}`

const join = (day: string, kickoff: string | null | undefined) => [day, formatKickoffTime(kickoff)].filter(Boolean).join(', ')

/** Whether a game's date is today, on the league's clock. */
export const isToday = (date: string) => date === formatWeekDate(leagueNow())

/** 'Today, 8pm', 'Thursday, 8pm' within the week, then 'Thursday 18 June, 8pm'. */
export function gameDay(date: string, kickoff: string | null | undefined): string {
  const today = leagueNow()
  today.setHours(0, 0, 0, 0)
  const days = Math.round((parseWeekDate(date).getTime() - today.getTime()) / 86_400_000)
  if (days === 0 || days === 1) return join(daysAwayLabel(date)!, kickoff)
  return join(days > 1 && days < 7 ? DAY_LONG[parseWeekDate(date).getDay()] : longDate(date), kickoff)
}

/** 'Thursday 18 June, 8pm'. */
export const fullGameDay = (date: string, kickoff: string | null | undefined) => join(longDate(date), kickoff)

/** '18 Jun, 8pm'. */
export const shortGameDay = (date: string, kickoff: string | null | undefined) => join(date.slice(0, 6).replace(/^0/, ''), kickoff)

/** The same weekday a week on. */
export function weekAfter(date: string): string {
  const next = parseWeekDate(date)
  next.setDate(next.getDate() + 7)
  return formatWeekDate(next)
}
