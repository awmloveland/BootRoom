'use client'

import { LastSeason } from '@/components/LastSeason'
import { PublicMatchEntrySection } from '@/components/PublicMatchEntrySection'
import { PublicMatchList } from '@/components/PublicMatchList'
import { YearTabs, useResultsYear } from '@/components/YearTabs'
import { getNextMatchDate, getNextWeekNumber, hasListedWeek } from '@/lib/utils'
import type { ResultsCelebration } from '@/lib/sidebar-stats'
import type { ScheduledWeek, Week } from '@/lib/types'

interface Props {
  gameId: string
  leagueSlug: string
  leagueName: string
  weeks: Week[]
  nextWeek: ScheduledWeek | null
  celebration: ResultsCelebration | null
  resultShareUrl: string | null     // signed link for the most recent result's Share button
  kickoffTime: string | null        // league kick-off time, when a scheduled game starts awaiting its result
  leagueDayIndex?: number           // league game day (0=Sun…6=Sat), for when the next season opens
}

/** Public results: year tabs, the next match on the current year, then the selected year's results. */
export function PublicResultsSection({
  gameId,
  leagueSlug,
  leagueName,
  weeks,
  nextWeek,
  celebration,
  resultShareUrl,
  kickoffTime,
  leagueDayIndex,
}: Props) {
  const { seasons, year, isDefaultYear, lastSeason, selectYear } = useResultsYear(weeks, leagueDayIndex)
  const hasWeeks = hasListedWeek(weeks, year, kickoffTime)

  return (
    <>
      <YearTabs years={seasons} selected={year} onSelect={selectYear} />
      {nextWeek && (
        <div hidden={!isDefaultYear}>
          <PublicMatchEntrySection
            gameId={gameId}
            leagueSlug={leagueSlug}
            weeks={weeks}
            initialScheduledWeek={nextWeek}
            leagueName={leagueName}
            kickoffTime={kickoffTime}
          />
        </div>
      )}
      {/* A new season with nothing in it yet says when it starts. */}
      {lastSeason && !hasWeeks && !nextWeek && (
        <div className="rounded-xl border border-[#223a5c] bg-[#0a1421] px-[18px] py-3 shadow-[0_18px_44px_rgba(0,0,0,.42)]">
          <p className="text-sm font-bold tracking-[-.01em] text-[#f4f9ff]">Week {getNextWeekNumber(weeks, year)}</p>
          <p className="mt-[3px] font-plex text-[9.5px] uppercase tracking-[.14em] text-[#6f88a8]">
            {getNextMatchDate(weeks, leagueDayIndex)}
          </p>
        </div>
      )}
      {(hasWeeks || !lastSeason) && (
        <section>
          {/* Keyed by year so the open card resets to that year's latest result. */}
          <PublicMatchList
            key={year}
            weeks={weeks}
            season={year}
            celebration={celebration}
            leagueName={leagueName}
            leagueSlug={leagueSlug}
            resultShareUrl={resultShareUrl}
            kickoffTime={kickoffTime}
          />
        </section>
      )}
      {lastSeason && <LastSeason season={lastSeason} celebration={celebration} onOpen={() => selectYear(lastSeason)} />}
    </>
  )
}
