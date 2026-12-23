import Link from 'next/link'
import { Trophy } from 'lucide-react'
import { cn, formatChampionRecord } from '@/lib/utils'
import type { AnnualSummary } from '@/lib/sidebar-stats'

interface YearCelebrationProps {
  annual: AnnualSummary
  leagueSlug: string
}

const QUARTERS = [1, 2, 3, 4]

/**
 * Champion of the Year card in the results list, above the year's last quarter
 * card. It has no Share button: the full year is shared from the Seasons tab.
 */
export function YearCelebration({ annual, leagueSlug }: YearCelebrationProps) {
  const champion = annual.entries[0]
  if (!champion) return null

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#1b2c46] bg-[#101d31] shadow-[0_18px_44px_rgba(0,0,0,.42)]">
      {/* Same sheen as the quarter card: decorative, non-interactive */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(190,242,100,.14)_0,transparent_42%),radial-gradient(circle_at_85%_0%,rgba(56,189,248,.14)_0,transparent_40%)]"
      />

      <div className="relative flex items-center justify-between gap-4 px-[22px] pt-5 pb-[18px]">
        <div className="min-w-0">
          <p className="font-plex text-[9px] font-bold uppercase tracking-[.2em] text-[#bef264]">
            {annual.year} · Champion of the Year
          </p>
          <p className="mt-2 text-[26px] leading-none font-bold tracking-[-.03em] text-[#f4f9ff]">
            {champion.name}
          </p>
          <p className="mt-[7px] font-plex text-[10px] uppercase tracking-[.14em] text-[#8ba4c4]">
            {formatChampionRecord(champion)}
          </p>
        </div>
        <span
          aria-hidden
          className="inline-flex size-[52px] shrink-0 items-center justify-center rounded-full border border-[#bef264]/40 bg-[#bef264]/12 text-[#bef264]"
        >
          <Trophy className="size-6" strokeWidth={1.8} />
        </span>
      </div>

      <ul aria-label="Quarter champions" className="relative grid grid-cols-4 gap-1.5 px-3.5 pb-3.5">
        {QUARTERS.map((q) => {
          const name = annual.quarterChampions.find((c) => c.q === q)?.name
          return (
            <li key={q} className="min-w-0 rounded-lg border border-[#1b2c46] bg-[#0a1421] px-1 py-2 text-center">
              <p className="font-plex text-[10px] font-bold text-[#8ba4c4]">Q{q}</p>
              <p title={name} className={cn('mt-1 truncate text-[13px] font-bold', name ? 'text-[#f4f9ff]' : 'text-[#6f88a8]')}>
                {name ? name.split(' ')[0] : annual.unfinishedQuarters.includes(q) ? 'DNF' : 'N/A'}
              </p>
            </li>
          )
        })}
      </ul>

      <div className="relative border-t border-[#1b2c46]">
        <Link
          href={`/${leagueSlug}/honours#y-${annual.year}`}
          className="block py-3.5 text-center font-plex text-[9.5px] font-bold uppercase tracking-[.14em] text-[#8ba4c4] hover:text-[#f4f9ff]"
        >
          See the full year →
        </Link>
      </div>
    </div>
  )
}
