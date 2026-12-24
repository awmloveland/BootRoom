// lib/usageSummary.ts
// Reads the usage counts back from PostHog for the platform dashboard.
import 'server-only'
import { formatWeekDate, leagueNow } from '@/lib/dates'

const POSTHOG_APP = 'https://eu.posthog.com'

/** One kind of event, with how many people did it. PostHog knows a person for one day, so someone back on three days counts three times. */
export interface UsageRow {
  event: string
  page: string
  audience: string
  kind: string
  week: number
  month: number
}

/** How many people were on the site on one day. */
export interface UsageDay {
  date: string
  people: number
}

export type UsageResult = { status: 'ok'; rows: UsageRow[]; days: UsageDay[]; url: string } | { status: 'not set up' | 'failed' }

// Whole days on the league's clock, so the counts and the daily chart cover the same time.
const DAY = "toDate(toTimeZone(timestamp, 'Europe/London'))"
const TODAY = "toDate(toTimeZone(now(), 'Europe/London'))"

const COUNTS = `
SELECT
  event,
  ifNull(toString(properties.page), '') AS page,
  ifNull(toString(properties.audience), '') AS audience,
  ifNull(toString(properties.kind), '') AS kind,
  uniqIf(distinct_id, ${DAY} >= ${TODAY} - 6) AS week,
  uniq(distinct_id) AS month
FROM events
WHERE ${DAY} >= ${TODAY} - 29
GROUP BY event, page, audience, kind
LIMIT 2000`

const DAILY = `
SELECT toString(${DAY}) AS day, uniq(distinct_id) AS people
FROM events
WHERE ${DAY} >= ${TODAY} - 29
GROUP BY day`

async function ask<Row>(project: string, key: string, name: string, query: string): Promise<Row[]> {
  const res = await fetch(`${POSTHOG_APP}/api/projects/${encodeURIComponent(project)}/query/`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, query: { kind: 'HogQLQuery', query } }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) throw new Error(`PostHog answered ${res.status}`)
  return ((await res.json()) as { results: Row[] }).results
}

/** The last 30 days, oldest first. PostHog leaves out days when nobody came, so they are filled in as 0. */
function fillDays(results: [string, number][]): UsageDay[] {
  const people = new Map(results)
  return Array.from({ length: 30 }, (_, i) => {
    const date = leagueNow()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - 29 + i)
    const [d, m, y] = [date.getDate(), date.getMonth() + 1, date.getFullYear()].map((n) => String(n).padStart(2, '0'))
    return { date: formatWeekDate(date), people: people.get(`${y}-${m}-${d}`) ?? 0 }
  })
}

export async function getUsage(): Promise<UsageResult> {
  const project = process.env.POSTHOG_PROJECT_ID
  const key = process.env.POSTHOG_READ_KEY
  if (!project || !key) return { status: 'not set up' }
  try {
    const [counts, daily] = await Promise.all([
      ask<[string, string, string, string, number, number]>(project, key, 'platform usage counts', COUNTS),
      ask<[string, number]>(project, key, 'platform usage by day', DAILY),
    ])
    return {
      status: 'ok',
      rows: counts.map(([event, page, audience, kind, week, month]) => ({ event, page, audience, kind, week, month })),
      days: fillDays(daily),
      url: `${POSTHOG_APP}/project/${encodeURIComponent(project)}`,
    }
  } catch (error) {
    console.error('[platform] usage read failed', error)
    return { status: 'failed' }
  }
}

type Match = Partial<Pick<UsageRow, 'event' | 'page' | 'audience' | 'kind'>>

/** The rows that match every given field, added up. */
export function countUsage(rows: UsageRow[], match: Match): { week: number; month: number } {
  const hits = rows.filter((row) => (Object.keys(match) as (keyof Match)[]).every((field) => row[field] === match[field]))
  return { week: hits.reduce((sum, r) => sum + r.week, 0), month: hits.reduce((sum, r) => sum + r.month, 0) }
}
