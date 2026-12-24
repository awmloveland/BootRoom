// components/platform/UsageSummary.tsx
// The main usage charts on /platform/usage. Anything deeper is explored in PostHog.
import { ExternalLink } from 'lucide-react'
import { CARD, LABEL } from '@/components/platform/ui'
import { ChartCard, DailyChart, FunnelChart, OTHER, RankedChart, SplitChart } from '@/components/platform/UsageCharts'
import { UsagePeriod } from '@/components/platform/UsagePeriod'
import { countUsage, getUsage, type UsageDay, type UsageRow, type UsageVisits } from '@/lib/usageSummary'
import { cn } from '@/lib/utils'

type Line = [label: string, match: Parameters<typeof countUsage>[1]]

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
  ['Overview', 'overview'],
  ['Results', 'results'],
  ['Players', 'players'],
  ['Seasons', 'honours'],
  ['Records', 'records'],
]

const AUDIENCES = [
  { label: 'Visitors', audience: 'visitor', fill: 'fill-[#0ea5e9]', dot: 'bg-[#0ea5e9]' },
  { label: 'Members', audience: 'member', fill: 'fill-[#8b5cf6]', dot: 'bg-[#8b5cf6]' },
  { label: 'Admins', audience: 'admin', fill: 'fill-[#0d9488]', dot: 'bg-[#0d9488]' },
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

/** Adds up the counts that share a name, busiest first. Everything after the first `limit` becomes one last line. */
function ranked(counts: [string, number][], limit = 12): [string, number][] {
  const totals = new Map<string, number>()
  for (const [label, count] of counts) if (count > 0) totals.set(label, (totals.get(label) ?? 0) + count)
  const sorted = [...totals].sort((a, b) => b[1] - a[1])
  const other = sorted.slice(limit).reduce((sum, [, count]) => sum + count, 0)
  return other > 0 ? [...sorted.slice(0, limit), [OTHER, other]] : sorted
}

const NOTE = 'font-inter-body text-[13px] leading-normal text-[#8ba4c4]'
const HEAD = cn(LABEL, 'px-2 pb-2 pt-3 text-right last:pr-4')
const NAME = 'py-2 pl-4 pr-2 text-left font-inter-body text-[13px] font-normal text-[#f4f9ff]'
const NUMBER = 'px-2 py-2 text-right font-plex text-xs font-bold tabular-nums text-[#f4f9ff] last:pr-4'

function Table({ title, columns, rows }: { title: string; columns: string[]; rows: [string, number[]][] }) {
  return (
    <table className="w-full border-t border-[#17263c]">
      <thead className="bg-[#0c1728]">
        <tr>
          <th scope="col" className={cn(LABEL, 'pb-2 pl-4 pt-3 text-left text-[#cfe0f4]')}>{title}</th>
          {columns.map((c) => <th key={c} scope="col" className={HEAD}>{c}</th>)}
        </tr>
      </thead>
      <tbody className="divide-y divide-[#17263c]">
        {rows.map(([label, values]) => (
          <tr key={label}>
            <th scope="row" className={NAME}>{label}</th>
            {values.map((v, i) => <td key={columns[i]} className={cn(NUMBER, v === 0 && 'text-[#4f688a]')}>{v}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

interface ChartsProps {
  rows: UsageRow[]
  days: UsageDay[]
  visits: UsageVisits[]
  period: 'week' | 'month'
}

function Charts({ rows, days, visits, period }: ChartsProps) {
  if (days.every((d) => d.people === 0)) {
    return <p className={cn(CARD, 'px-4 py-3', NOTE)}>No visits recorded in this period.</p>
  }
  const lines = (list: Line[]) => list.map(([label, match]): [string, number] => [label, countUsage(rows, match)[period]])
  const tabs = TABS.map(([label, tab]): [string, number[]] => [
    label,
    AUDIENCES.map(({ audience }) => countUsage(rows, { event: '$pageview', page: `/[league]/${tab}`, audience })[period]),
  ])
  return (
    <div className="flex flex-col gap-2.5">
      <ChartCard title="Visits" hint="One person on one day is one visit">
        <DailyChart days={days} />
      </ChartCard>
      <ChartCard title="Where people come from" hint="The site they were on before. Many apps hide this">
        <RankedChart items={ranked(visits.map((v) => [v.source, v[period]]))} />
      </ChartCard>
      <ChartCard title="Phone or computer" hint="Visits on each type of device">
        <RankedChart items={ranked(visits.map((v) => [DEVICES[v.device] ?? v.device, v[period]]))} />
      </ChartCard>
      <ChartCard title="Most visited pages" hint="Visits that opened each page">
        <RankedChart
          items={ranked(rows.filter((r) => r.event === '$pageview').map((r) => [PAGES[r.page] ?? r.page, r[period]]))}
        />
      </ChartCard>
      <ChartCard title="Starting a league" hint="How many got to each step, out of those who opened setup">
        <FunnelChart steps={lines(SIGN_UP)} />
      </ChartCard>
      <ChartCard title="League tabs" hint="Who opens which tab">
        <SplitChart splits={AUDIENCES} rows={tabs} />
      </ChartCard>
      <ChartCard title="What people do">
        <RankedChart items={lines(ACTIONS)} />
      </ChartCard>
      <details className={CARD}>
        <summary className="cursor-pointer px-4 py-3 font-inter-body text-[13px] text-[#8ba4c4] hover:text-[#f4f9ff]">
          Show the exact numbers for visits and tabs
        </summary>
        <Table title="League tabs" columns={AUDIENCES.map(({ label }) => label)} rows={tabs} />
        <Table title="Day" columns={['Visits']} rows={days.map((d): [string, number[]] => [d.date, [d.people]]).reverse()} />
      </details>
    </div>
  )
}

export async function UsageSummary() {
  const usage = await getUsage()
  if (usage.status !== 'ok') {
    return (
      <p className={cn(CARD, 'px-4 py-3', NOTE)}>
        {usage.status === 'failed'
          ? 'Could not load the usage counts from PostHog. Try again in a minute.'
          : 'Usage counts are not connected yet. Set POSTHOG_PROJECT_ID and POSTHOG_READ_KEY in Vercel, then deploy.'}
      </p>
    )
  }

  const { rows, days, visits, url } = usage
  return (
    <>
      <UsagePeriod
        month={<Charts rows={rows} days={days} visits={visits} period="month" />}
        week={<Charts rows={rows} days={days.slice(-7)} visits={visits} period="week" />}
      />
      <p className={cn('mt-3', NOTE)}>
        Someone who comes back on three days counts three times. People already signed in skip the code steps, and past
        results are optional. Browsers that have opened the platform pages are left out.
      </p>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-flex h-11 items-center gap-1.5 font-inter-body text-[13px] text-[#38bdf8] hover:text-[#7dd3fc]"
      >
        Explore in PostHog
        <ExternalLink className="size-3.5" />
      </a>
    </>
  )
}
