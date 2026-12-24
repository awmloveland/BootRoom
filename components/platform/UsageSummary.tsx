// components/platform/UsageSummary.tsx
// The main usage counts on /platform. Anything deeper is explored in PostHog.
import { ExternalLink } from 'lucide-react'
import { CARD, LABEL, Section } from '@/components/platform/ui'
import { countUsage, getUsage } from '@/lib/usageSummary'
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

const AUDIENCES = [['Visitors', 'visitor'], ['Members', 'member'], ['Admins', 'admin']] as const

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

const NOTE = 'font-inter-body text-[13px] leading-normal text-[#8ba4c4]'
const HEAD = cn(LABEL, 'px-2 pb-2 pt-3 text-right')
const NAME = 'py-2.5 pl-4 pr-2 text-left font-inter-body text-[13px] font-normal text-[#f4f9ff]'
const NUMBER = 'px-2 py-2.5 text-right font-plex text-xs font-bold text-[#f4f9ff] last:pr-4'

function Table({ title, columns, rows }: { title: string; columns: readonly string[]; rows: [string, number[]][] }) {
  return (
    <div className={CARD}>
      <table className="w-full">
        <thead className="bg-[#0c1728]">
          <tr>
            <th scope="col" className={cn(LABEL, 'pb-2 pl-4 pt-3 text-left text-[#cfe0f4]')}>{title}</th>
            {columns.map((c) => <th key={c} scope="col" className={cn(HEAD, 'last:pr-4')}>{c}</th>)}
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
    </div>
  )
}

const PERIODS = ['7 days', '30 days'] as const

export async function UsageSummary() {
  const usage = await getUsage()
  if (usage.status !== 'ok') {
    return (
      <Section title="Usage">
        <p className={cn(CARD, 'px-4 py-3', NOTE)}>
          {usage.status === 'failed'
            ? 'Could not load the usage counts from PostHog. Try again in a minute.'
            : 'Usage counts are not connected yet. Set POSTHOG_PROJECT_ID and POSTHOG_READ_KEY in Vercel, then deploy.'}
        </p>
      </Section>
    )
  }

  const { rows, url } = usage
  const lines = (list: Line[]): [string, number[]][] =>
    list.map(([label, match]) => {
      const { week, month } = countUsage(rows, match)
      return [label, [week, month]]
    })
  const tabs = TABS.map(([label, tab]): [string, number[]] => [
    label,
    AUDIENCES.map(([, audience]) => countUsage(rows, { event: '$pageview', page: `/[league]/${tab}`, audience }).month),
  ])

  return (
    <Section title="Usage">
      <div className="flex flex-col gap-2.5">
        <Table title="Starting a league" columns={PERIODS} rows={lines(SIGN_UP)} />
        <Table title="League tabs, 30 days" columns={AUDIENCES.map(([label]) => label)} rows={tabs} />
        <Table title="What people do" columns={PERIODS} rows={lines(ACTIONS)} />
      </div>
      <p className={cn('mt-3', NOTE)}>
        Someone who comes back on three days counts three times. People already signed in skip the code steps. Browsers
        that have opened this page are left out.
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
    </Section>
  )
}
