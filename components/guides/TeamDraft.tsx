import { cn } from '@/lib/utils'
import { CARD } from '@/components/landing/ui'

/** Which side takes each ranked player, strongest first. */
const TURNS = 'ABABABAB'
const SNAKE = 'ABBAABBA'

const total = (order: string, side: string) =>
  order.split('').reduce((sum, s, i) => (s === side ? sum + i + 1 : sum), 0)

function Picks({ order, large }: { order: string; large?: boolean }) {
  return (
    <div className={cn('flex gap-1', large && 'sm:gap-2')}>
      {order.split('').map((side, i) => (
        <span
          key={i}
          className={cn(
            'flex flex-1 flex-col items-center gap-[3px] rounded border py-[9px] font-bold',
            large && 'sm:py-3',
            side === 'A'
              ? 'border-[#38bdf8] bg-[rgba(8,47,73,.75)] text-[#dff1ff]'
              : 'border-[#a78bfa] bg-[rgba(46,16,101,.65)] text-[#efeaff]',
          )}
        >
          <span className={cn('text-lg leading-[1.1]', large && 'sm:text-[22px]')}>{i + 1}</span>
          <span className="font-plex text-xs font-semibold">{side}</span>
        </span>
      ))}
    </div>
  )
}

/** The snake order alone, for the guide's card. */
export function SnakePicture() {
  return <Picks order={SNAKE} />
}

/** Eight ranked players split by taking turns, then in a snake. */
export function TeamDraft() {
  const drafts = [
    { title: 'Taking turns', order: TURNS, verdict: 'Team A is stronger', colour: 'text-[#fbbf24]' },
    { title: 'Picking in a snake', order: SNAKE, verdict: 'Level', colour: 'text-[#bef264]' },
  ]
  return (
    <figure className={cn(CARD, 'my-2 shadow-none')}>
      <div className="flex flex-col gap-[30px] px-4 py-5 sm:p-[26px]">
        {drafts.map(({ title, order, verdict, colour }) => (
          <div key={title} className="flex flex-col gap-3">
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[17px] font-bold text-[#f4f9ff]">
              <span>{title}</span>
              <span className={colour}>{verdict}</span>
            </div>
            <Picks order={order} large />
            <div className="flex justify-between font-plex text-[13px] font-semibold">
              <span className="text-[#7dd3fc]">Team A adds up to {total(order, 'A')}</span>
              <span className="text-[#c4b5fd]">Team B {total(order, 'B')}</span>
            </div>
          </div>
        ))}
      </div>
      <figcaption className="border-t border-[#17263c] bg-[#0c1728] px-4 py-3.5 font-inter-body text-sm leading-[1.55] text-[#8ba4c4] sm:px-[26px]">
        Numbers are player rankings, 1 being the strongest, so a lower total means a stronger side.
      </figcaption>
    </figure>
  )
}
