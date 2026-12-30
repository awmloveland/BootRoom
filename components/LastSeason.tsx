import { MonthDivider } from '@/components/MonthDivider'
import { YearCelebration } from '@/components/YearCelebration'
import type { ResultsCelebration } from '@/lib/sidebar-stats'

interface Props {
  /** The season just finished, e.g. '2026'. */
  season: string
  celebration: ResultsCelebration | null
  onOpen: () => void
}

/** Fills a new season's Results until its first result: last season's champion, and the way back to its games. */
export function LastSeason({ season, celebration, onOpen }: Props) {
  const crowned = celebration?.years?.find((y) => String(y.year) === season)
  return (
    <>
      <MonthDivider label="Last season" />
      {celebration && crowned && <YearCelebration annual={crowned} leagueSlug={celebration.leagueSlug} />}
      <button
        type="button"
        onClick={onOpen}
        className="h-[38px] w-full rounded border border-[#223a5c] text-[13px] font-bold text-[#f4f9ff] hover:border-[#38bdf8] transition-colors"
      >
        See all {season} results
      </button>
    </>
  )
}
