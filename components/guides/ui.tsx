import { cn } from '@/lib/utils'
import { CARD } from '@/components/landing/ui'

/** Building blocks for the guides' articles. */

export function P({ children }: { children: React.ReactNode }) {
  return <p className="text-pretty font-inter-body text-[17px] leading-[1.7] text-[#b4c7de]">{children}</p>
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2.5 pl-[22px] font-inter-body text-[17px] leading-[1.65] text-[#b4c7de]">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  )
}

export function Strong({ children }: { children: React.ReactNode }) {
  return <strong className="font-semibold text-[#f4f9ff]">{children}</strong>
}

export function Steps({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ol className="flex flex-col gap-[18px]">
      {items.map((item, i) => (
        <li key={item.title} className="flex gap-4">
          <span aria-hidden="true" className="flex size-[34px] shrink-0 items-center justify-center rounded border border-[#223a5c] bg-[#0c1728] font-bold text-[#7dd3fc]">
            {i + 1}
          </span>
          <div className="min-w-0 pt-[5px]">
            <h3 className="text-lg font-bold leading-[1.35] text-[#f4f9ff]">{item.title}</h3>
            <p className="mt-0.5 font-inter-body text-base leading-[1.65] text-[#b4c7de]">{item.body}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

/** The first column names each row. */
export function DataTable({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="my-2 overflow-x-auto rounded-xl border border-[#1b2c46] bg-[#0a1421]">
      <table className="w-full text-left font-inter-body text-sm leading-normal sm:text-[15px]">
        <thead className="bg-[#0c1728] text-[#8ba4c4]">
          <tr>{head.map((cell) => <th key={cell} scope="col" className="px-2.5 py-3 align-bottom font-semibold sm:px-5">{cell}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[#17263c] border-t border-[#17263c]">
          {rows.map(([name, ...cells]) => (
            <tr key={name} className="align-top text-[#b4c7de]">
              <th scope="row" className="px-2.5 py-3 font-semibold text-[#f4f9ff] sm:px-5">{name}</th>
              {cells.map((cell, i) => <td key={i} className="px-2.5 py-3 sm:px-5">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** How the people behind Craft Football run their own weekly game. */
export function OurGame({ children }: { children: React.ReactNode }) {
  return (
    <aside className="my-2 rounded-xl border border-[#2c4a72] bg-[#101d31] px-5 py-[18px]">
      <p className="font-bold text-[#7dd3fc]">How our own game does it</p>
      <p className="mt-1.5 text-pretty font-inter-body text-base leading-[1.65] text-[#dff1ff]">{children}</p>
    </aside>
  )
}

const WEEK = [
  { day: 'Thu', title: 'Put up a poll', body: 'In, out or maybe. Do it the day after the last game, while people are still talking about it.' },
  { day: 'Mon', title: 'Cut-off, 6pm', body: 'Count the yes replies. Nobody gets a place by default.' },
  { day: 'Tue', title: 'Fill the gaps', body: 'Go down the reserve list in order.' },
  { day: 'Wed', title: 'Share the teams', body: 'Send them at lunchtime, with the time and place.' },
]

export function WeekPlan() {
  return (
    <ol className={cn(CARD, 'my-2 divide-y divide-[#17263c] shadow-none')}>
      {WEEK.map((item) => (
        <li key={item.day} className="flex gap-4 px-4 py-[18px] sm:gap-6 sm:px-[26px]">
          <span className="w-[50px] shrink-0 text-xl font-bold leading-[1.3] text-[#7dd3fc]">{item.day}</span>
          <div className="min-w-0">
            <h3 className="text-lg font-bold leading-[1.4] text-[#f4f9ff]">{item.title}</h3>
            <p className="mt-[3px] font-inter-body text-[15px] leading-[1.6] text-[#8ba4c4]">{item.body}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function WeekPicture() {
  return (
    <div className="flex gap-1.5">
      {WEEK.map(({ day }) => (
        <span
          key={day}
          className={cn('flex-1 rounded border py-3 text-center font-bold text-[#dff1ff]', day === 'Wed' ? 'border-[#38bdf8] bg-[rgba(8,47,73,.75)]' : 'border-[#223a5c] bg-[#0a1421]')}
        >
          {day}
        </span>
      ))}
    </div>
  )
}

const TABS = [
  { name: 'Dylan, 3 games', amount: '£21' },
  { name: 'Leon, with a guest', amount: '£14' },
  { name: 'Priya', amount: 'Paid' },
]

export function MoneyPicture() {
  return (
    <div className="flex flex-col gap-2 font-inter-body text-sm font-semibold text-[#cfe0f4]">
      {TABS.map(({ name, amount }) => (
        <span key={name} className="flex justify-between">
          {name}
          <span className={cn('font-plex', amount === 'Paid' ? 'text-[#bef264]' : 'text-[#e2686f]')}>{amount}</span>
        </span>
      ))}
    </div>
  )
}
