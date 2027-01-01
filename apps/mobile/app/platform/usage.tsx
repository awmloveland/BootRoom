// How people use the site (components/platform/UsageSummary.tsx).
import type { UsageDay, UsageResult, UsageRow, UsageVisits } from '@/lib/usageSummary'
import * as WebBrowser from 'expo-web-browser'
import { useState } from 'react'
import { useApi } from '~/lib/useApi'
import { Button, Card, Chips, Pending, Screen, T } from '~/ui'
import { ChartCard, DailyChart, FunnelChart, OTHER, PlatformHeader, RankedChart, SplitChart } from '~/ui/Platform'

type Match = Partial<Pick<UsageRow, 'event' | 'page' | 'audience' | 'kind'>>
type Line = [label: string, match: Match]
type Period = 'week' | 'month'

const SIGN_UP: Line[] = [
  ['Opened league setup', { event: '$pageview', page: '/new' }],
  ['Asked for a code', { event: 'code_requested', page: '/new' }],
  ['Entered the code', { event: 'code_entered', page: '/new' }],
  ['Created a league', { event: 'league_created' }],
  ['Added players', { event: 'players_added' }],
  ['Added past results', { event: 'past_results_added' }],
  ['Reached the end', { event: '$pageview', page: '/new/[league]/live' }],
]

const TABS: [label: string, tab: string][] = [
  ['Overview', 'overview'], ['Results', 'results'], ['Players', 'players'], ['Seasons', 'honours'], ['Records', 'records'],
]

const AUDIENCES = [
  { label: 'Visitors', audience: 'visitor', tint: '#0ea5e9' },
  { label: 'Members', audience: 'member', tint: '#8b5cf6' },
  { label: 'Admins', audience: 'admin', tint: '#0d9488' },
]

const ACTIONS: Line[] = [
  ['Opened a match', { event: 'match_opened' }],
  ['Shared a result', { event: 'shared', kind: 'result' }],
  ['Shared a line-up', { event: 'shared', kind: 'lineup' }],
  ['Shared a table', { event: 'shared', kind: 'table' }],
  ['Shared the league link', { event: 'shared', kind: 'league link' }],
  ['Recorded a result', { event: 'result_recorded' }],
  ['Asked to join a league', { event: 'join_requested' }],
  ['Used the team picker', { event: 'teams_picked' }],
  ['Saved picker players', { event: 'picker_players_saved' }],
]

const DEVICES: Record<string, string> = { Mobile: 'Phone', Desktop: 'Computer' }

/** Everyday names for the pages. A page without one shows its address. */
const PAGES: Record<string, string> = {
  '/': 'Home page',
  '/new': 'League setup',
  '/new/[league]/players': 'Setup: players',
  '/new/[league]/results': 'Setup: past results',
  '/new/[league]/live': 'Setup: finished',
  '/team-picker': 'Team picker',
  '/guides': 'Guides list',
  '/guides/how-to-pick-fair-teams': 'Guide: fair teams',
  '/guides/how-to-collect-5-a-side-money': 'Guide: money',
  '/guides/how-to-deal-with-5-a-side-dropouts': 'Guide: dropouts',
  '/privacy': 'Privacy',
  '/sign-in': 'Sign in',
  '/settings': 'Account settings',
  '/invite': 'Invite',
  '/[league]/settings': 'League settings',
  ...Object.fromEntries(TABS.map(([label, tab]) => [`/[league]/${tab}`, `League: ${label}`])),
}

/** The rows that match every given field, added up. lib/usageSummary.ts has the same, but may only run on the server. */
function countUsage(rows: UsageRow[], match: Match, period: Period): number {
  return rows
    .filter((row) => (Object.keys(match) as (keyof Match)[]).every((field) => row[field] === match[field]))
    .reduce((sum, row) => sum + row[period], 0)
}

/** Adds up the counts that share a name, busiest first. Everything after the first `limit` becomes one last line. */
function ranked(counts: [string, number][], limit = 12): [string, number][] {
  const totals = new Map<string, number>()
  for (const [label, count] of counts) if (count > 0) totals.set(label, (totals.get(label) ?? 0) + count)
  const sorted = [...totals].sort((a, b) => b[1] - a[1])
  const other = sorted.slice(limit).reduce((sum, [, count]) => sum + count, 0)
  return other > 0 ? [...sorted.slice(0, limit), [OTHER, other]] : sorted
}

export default function Usage() {
  const { data, error, refresh, refreshing } = useApi<UsageResult>('/api/app/platform/usage')
  const [period, setPeriod] = useState<Period>('month')
  if (!data) return <Pending error={error} onRetry={refresh} />

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PlatformHeader active="usage" />
      {data.status !== 'ok' ? (
        <Card><T size={13} tone="muted" style={{ lineHeight: 20 }}>
          {data.status === 'failed' ? 'Could not load the usage counts from PostHog. Try again in a minute.' : 'Usage counts are not connected yet. Set POSTHOG_PROJECT_ID and POSTHOG_READ_KEY in Vercel, then deploy.'}
        </T></Card>
      ) : (
        <>
          <Chips options={[{ value: 'month', label: '30 days' }, { value: 'week', label: '7 days' }]} value={period} onChange={setPeriod} />
          <Charts rows={data.rows} days={period === 'week' ? data.days.slice(-7) : data.days} visits={data.visits} period={period} />
          <T size={13} tone="muted" style={{ lineHeight: 20 }}>
            Someone who comes back on three days counts three times. People already signed in skip the code steps, and past results are optional. Browsers that have opened the platform pages are left out.
          </T>
          <Button kind="outline" title="Explore in PostHog" onPress={() => WebBrowser.openBrowserAsync(data.url)} />
        </>
      )}
    </Screen>
  )
}

function Charts({ rows, days, visits, period }: { rows: UsageRow[]; days: UsageDay[]; visits: UsageVisits[]; period: Period }) {
  if (days.every((d) => d.people === 0)) return <Card><T size={13} tone="muted">No visits recorded in this period.</T></Card>
  const lines = (list: Line[]) => list.map(([label, match]): [string, number] => [label, countUsage(rows, match, period)])
  return (
    <>
      <ChartCard title="Visits" hint="One person on one day is one visit"><DailyChart days={days} /></ChartCard>
      <ChartCard title="Where people come from" hint="The site they were on before. Many apps hide this"><RankedChart items={ranked(visits.map((v) => [v.source, v[period]]))} /></ChartCard>
      <ChartCard title="Phone or computer" hint="Visits on each type of device"><RankedChart items={ranked(visits.map((v) => [DEVICES[v.device] ?? v.device, v[period]]))} /></ChartCard>
      <ChartCard title="Most visited pages" hint="Visits that opened each page">
        <RankedChart items={ranked(rows.filter((r) => r.event === '$pageview').map((r) => [PAGES[r.page] ?? r.page, r[period]]))} />
      </ChartCard>
      <ChartCard title="Starting a league" hint="How many got to each step, out of those who opened setup"><FunnelChart steps={lines(SIGN_UP)} /></ChartCard>
      <ChartCard title="League tabs" hint="Who opens which tab">
        <SplitChart splits={AUDIENCES} rows={TABS.map(([label, tab]) => [label, AUDIENCES.map(({ audience }) => countUsage(rows, { event: '$pageview', page: `/[league]/${tab}`, audience }, period))])} />
      </ChartCard>
      <ChartCard title="What people do"><RankedChart items={lines(ACTIONS)} /></ChartCard>
    </>
  )
}
