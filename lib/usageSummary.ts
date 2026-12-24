// lib/usageSummary.ts
// Reads the usage counts back from PostHog for the platform dashboard.
import 'server-only'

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

export type UsageResult = { status: 'ok'; rows: UsageRow[]; url: string } | { status: 'not set up' | 'failed' }

const QUERY = `
SELECT
  event,
  ifNull(toString(properties.page), '') AS page,
  ifNull(toString(properties.audience), '') AS audience,
  ifNull(toString(properties.kind), '') AS kind,
  uniqIf(distinct_id, timestamp >= now() - INTERVAL 7 DAY) AS week,
  uniq(distinct_id) AS month
FROM events
WHERE timestamp >= now() - INTERVAL 30 DAY
GROUP BY event, page, audience, kind
LIMIT 2000`

export async function getUsage(): Promise<UsageResult> {
  const project = process.env.POSTHOG_PROJECT_ID
  const key = process.env.POSTHOG_READ_KEY
  if (!project || !key) return { status: 'not set up' }
  try {
    const res = await fetch(`${POSTHOG_APP}/api/projects/${encodeURIComponent(project)}/query/`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'platform usage summary', query: { kind: 'HogQLQuery', query: QUERY } }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) throw new Error(`PostHog answered ${res.status}`)
    const { results } = (await res.json()) as { results: [string, string, string, string, number, number][] }
    return {
      status: 'ok',
      rows: results.map(([event, page, audience, kind, week, month]) => ({ event, page, audience, kind, week, month })),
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
