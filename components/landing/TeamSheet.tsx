import { cn } from '@/lib/utils'
import { FORM } from '@/components/landing/demo-data'
import { FormBars } from '@/components/landing/ui'

const SIDES = {
  A: { text: 'text-[#7dd3fc]', chip: 'border-[#38bdf8]/25 bg-[rgba(8,47,73,.55)] text-[#dff1ff]' },
  B: { text: 'text-[#c4b5fd]', chip: 'border-[#a78bfa]/25 bg-[rgba(46,16,101,.45)] text-[#efeaff]' },
}

export interface DemoTeam {
  rating: string
  players: string[]
}

/** Both teams side by side, with ratings and each player's form where there is room. */
export function TeamSheet({ a, b }: { a: DemoTeam; b: DemoTeam }) {
  return (
    <div className="grid grid-cols-2 gap-3.5">
      {([['A', a], ['B', b]] as const).map(([side, team]) => (
        <div key={side} className="flex min-w-0 flex-col gap-1.5">
          <div className={cn('mb-1 flex items-baseline justify-between border-b border-[#1b2c46] pb-[9px] text-sm font-bold', SIDES[side].text)}>
            <span>Team {side}</span>
            <span className="font-plex">{team.rating}</span>
          </div>
          {team.players.map((name) => (
            <div
              key={name}
              className={cn('flex h-[38px] items-center justify-between gap-2.5 rounded border px-[11px] font-inter-body text-[13px] font-semibold', SIDES[side].chip)}
            >
              <span className="truncate">{name}</span>
              <span className="hidden sm:block">
                <FormBars form={FORM[name]} side={side} />
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
