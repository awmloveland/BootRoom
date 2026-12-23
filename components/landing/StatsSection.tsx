import { FORM } from '@/components/landing/demo-data'
import { BodyText, CARD, FeatureSection, FormBars, Label } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

const PLAYERS = [
  { name: 'Marcus Reid', games: 58, winRate: '65.5' },
  { name: 'Sofia Marsh', games: 55, winRate: '60.0' },
  { name: 'Rav Singh', games: 56, winRate: '51.8' },
  { name: 'Callum Shaw', games: 54, winRate: '50.0' },
]

const TEAMMATES = [
  { name: 'Rav', winRate: 75 },
  { name: 'Sofia', winRate: 70 },
  { name: 'Sam', winRate: 64 },
  { name: 'Callum', winRate: 58 },
  { name: 'Priya', winRate: 50 },
  { name: 'Dylan', winRate: 42 },
]

const HEAD = 'bg-[#0c1728] py-3 font-plex text-[11px] font-semibold uppercase tracking-[.1em] text-[#8ba4c4]'
const CELL = 'border-t border-[#17263c] py-[15px]'

export function StatsSection() {
  return (
    <FeatureSection
      id="stats"
      band
      label="All week long"
      labelClass="text-[#38bdf8]"
      title="Records that settle it."
      copy={
        <>
          <BodyText>
            Every appearance counted, every run of form kept. Anyone with the link can look up results and players
            without an account.
          </BodyText>
          <BodyText>Then there is the one everybody checks: who you actually win with.</BodyText>
        </>
      }
    >
      <div className={CARD}>
        <table className="w-full table-fixed border-separate border-spacing-0 text-left">
          <thead>
            <tr>
              <th scope="col" className={cn(HEAD, 'w-[14%] text-center')}>#</th>
              <th scope="col" className={cn(HEAD, 'w-[42%]')}>Player</th>
              <th scope="col" className={cn(HEAD, 'w-[24%]')}>Last 5</th>
              <th scope="col" className={cn(HEAD, 'w-[20%]')}>Win %</th>
            </tr>
          </thead>
          <tbody>
            {PLAYERS.map((player, i) => (
              <tr key={player.name}>
                <td className={cn(CELL, 'text-center font-plex text-lg font-bold text-[#8ba4c4]', i === 0 && 'text-[#38bdf8]')}>{i + 1}</td>
                <th scope="row" className={cn(CELL, 'font-inter-body text-[15px] font-bold text-[#f4f9ff]')}>
                  {player.name}
                  <span className="mt-0.5 block text-xs font-normal text-[#8ba4c4]">{player.games} games</span>
                </th>
                <td className={CELL}><FormBars form={FORM[player.name]} /></td>
                <td className={cn(CELL, 'font-plex text-lg font-bold text-[#eaf2ff]', i === 0 && 'text-[#38bdf8]')}>{player.winRate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={cn(CARD, 'mt-3.5 px-5 py-[18px]')}>
        <Label className="tracking-[.08em]">Marcus Reid · Win % with teammates</Label>
        <div className="mt-4 flex h-[150px] items-end gap-2 text-center text-xs sm:gap-4">
          {TEAMMATES.map((mate, i) => (
            <div key={mate.name} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1.5">
              <span className={cn('font-plex font-bold', i === 0 ? 'text-[#7dd3fc]' : 'text-[#cfe0f4]')}>{mate.winRate}</span>
              <span className={cn('rounded-[3px]', i === 0 ? 'bg-[#38bdf8]' : 'bg-[#22405f]')} style={{ height: mate.winRate * 1.35 }} />
              <span className="font-inter-body text-[#8ba4c4]">{mate.name}</span>
            </div>
          ))}
        </div>
      </div>
    </FeatureSection>
  )
}
