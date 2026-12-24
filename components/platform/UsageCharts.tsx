// components/platform/UsageCharts.tsx
// The charts in the usage summary. Sizes are SVG attributes, so no inline styles are needed.
import { CARD, LABEL } from '@/components/platform/ui'
import { cn } from '@/lib/utils'
import type { UsageDay } from '@/lib/usageSummary'

const NAME = 'font-inter-body text-[13px] leading-tight text-[#f4f9ff]'
const VALUE = 'text-right font-plex text-xs font-bold tabular-nums text-[#f4f9ff]'
const TRACK = 'h-2.5 w-full overflow-hidden rounded-full bg-[#17263c]'

const percent = (part: number, whole: number) => (whole > 0 ? Math.min(100, (part / whole) * 100) : 0)

export function ChartCard({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className={cn(CARD, 'p-4')}>
      <h3 className="text-[15px] font-bold leading-tight tracking-[-.02em] text-[#f4f9ff]">{title}</h3>
      {hint && <p className="mt-1 font-inter-body text-xs text-[#8ba4c4]">{hint}</p>}
      <div className="mt-4">{children}</div>
    </div>
  )
}

/** One column per day, with the total and the busiest day called out. */
export function DailyChart({ days }: { days: UsageDay[] }) {
  const total = days.reduce((sum, d) => sum + d.people, 0)
  const busiest = days.reduce((a, b) => (b.people > a.people ? b : a))
  const slot = 100 / days.length
  const day = (d: UsageDay) => d.date.slice(0, 6)
  return (
    <>
      <div className="flex items-end justify-between gap-4">
        <p className="text-[40px] font-bold leading-none tracking-[-.035em] text-[#f4f9ff]">{total}</p>
        <p className="text-right font-inter-body text-xs text-[#8ba4c4]">
          Busiest day: <span className="text-[#f4f9ff]">{day(busiest)}</span>, {busiest.people}
        </p>
      </div>
      <svg
        role="img"
        aria-label={`Visits per day, ${day(days[0])} to ${day(days[days.length - 1])}. ${total} in all, most on ${day(busiest)} with ${busiest.people}.`}
        width="100%"
        height="96"
        className="mt-4 block border-b border-[#223a5c]"
      >
        {days.map((d, i) => {
          const height = d.people === 0 ? 0 : Math.max(3, (d.people / busiest.people) * 92)
          return (
            <g key={d.date} className="group">
              <title>{`${day(d)}: ${d.people}`}</title>
              <rect x={`${i * slot}%`} y="0" width={`${slot}%`} height="96" className="fill-transparent group-hover:fill-[#17263c]" />
              {/* Runs below the edge of the chart so only the top corners look round. */}
              <rect
                x={`${(i + 0.14) * slot}%`}
                y={96 - height}
                width={`${slot * 0.72}%`}
                height={height && height + 4}
                rx="3"
                className="fill-[#0ea5e9] group-hover:fill-[#7dd3fc]"
              />
            </g>
          )
        })}
      </svg>
      <div className={cn(LABEL, 'mt-2 flex justify-between')}>
        <span>{day(days[0])}</span>
        <span>Today</span>
      </div>
    </>
  )
}

/** Each step as a share of the people who took the first one. */
export function FunnelChart({ steps }: { steps: [string, number][] }) {
  const start = steps[0][1]
  return (
    <ol className="flex flex-col gap-3.5">
      {steps.map(([label, count]) => (
        <li key={label}>
          <div className="mb-1.5 flex items-baseline gap-3">
            <span className={cn(NAME, 'min-w-0 flex-1')}>{label}</span>
            <span className={VALUE}>{count}</span>
            <span className="w-9 text-right font-plex text-[10px] font-bold tabular-nums text-[#8ba4c4]">
              {start > 0 && `${Math.round((count / start) * 100)}%`}
            </span>
          </div>
          <Bar value={percent(count, start)} />
        </li>
      ))}
    </ol>
  )
}

/** The line that gathers up everything too small to list. */
export const OTHER = 'Everything else'

/** Busiest first. Anything nobody did is named in one line rather than drawn as an empty bar. */
export function RankedChart({ items }: { items: [string, number][] }) {
  const used = items.filter(([, count]) => count > 0).sort((a, b) => Number(a[0] === OTHER) - Number(b[0] === OTHER) || b[1] - a[1])
  const unused = items.filter(([, count]) => count === 0).map(([label]) => label)
  return (
    <>
      <ul className="flex flex-col gap-3">
        {used.map(([label, count]) => (
          <li key={label} className="grid grid-cols-[9.5rem_1fr_2.25rem] items-center gap-3">
            <span className={cn(NAME, 'break-words')}>{label}</span>
            <Bar value={percent(count, Math.max(...used.map(([, n]) => n)))} />
            <span className={VALUE}>{count}</span>
          </li>
        ))}
      </ul>
      {unused.length > 0 && (
        <p className={cn('font-inter-body text-xs leading-normal text-[#8ba4c4]', used.length > 0 && 'mt-4')}>
          Nobody in this period: {unused.join(' · ')}
        </p>
      )}
    </>
  )
}

function Bar({ value }: { value: number }) {
  return (
    <svg aria-hidden width="100%" height="10" className={TRACK}>
      {value > 0 && <rect width={`${value}%`} height="10" rx="4" className="fill-[#0ea5e9]" />}
    </svg>
  )
}

export interface Split {
  label: string
  fill: string
  dot: string
}

/** One bar per row, divided between the groups in `splits`, longest bar for the largest row. */
export function SplitChart({ splits, rows }: { splits: Split[]; rows: [string, number[]][] }) {
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
  const largest = Math.max(...rows.map(([, values]) => sum(values)))
  return (
    <>
      <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1">
        {splits.map((s) => (
          <li key={s.label} className="flex items-center gap-1.5 font-inter-body text-xs text-[#8ba4c4]">
            <span className={cn('size-2 rounded-full', s.dot)} />
            {s.label}
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-3">
        {rows.map(([label, values]) => {
          const parts = splits.map((s, i) => `${s.label} ${values[i]}`).join(', ')
          return (
            <li key={label} className="grid grid-cols-[4.5rem_1fr_2.25rem] items-center gap-3">
              <span className={NAME}>{label}</span>
              <svg role="img" aria-label={`${label}: ${parts}`} width="100%" height="14" className="rounded bg-[#17263c]">
                {splits.map((s, i) => {
                  const x = percent(sum(values.slice(0, i)), largest)
                  if (values[i] === 0) return null
                  return (
                    <g key={s.label}>
                      <title>{`${s.label}: ${values[i]}`}</title>
                      <rect x={`${x}%`} width={`${percent(values[i], largest)}%`} height="14" className={s.fill} />
                      {x > 0 && <rect x={`${x}%`} width="2" height="14" className="fill-[#0a1421]" />}
                    </g>
                  )
                })}
              </svg>
              <span className={VALUE}>{sum(values)}</span>
            </li>
          )
        })}
      </ul>
    </>
  )
}
