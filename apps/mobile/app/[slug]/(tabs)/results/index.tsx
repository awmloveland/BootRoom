import { getMonthKey, isPastDeadline } from '@/lib/dates'
import { buildQuarterShareText, quarterShareKey, withShareLink } from '@/lib/shareText'
import { celebratedFrom, celebratedQuarterStartingAt, computeAllQuarters, crownedYearStartingAt, crownedYearsFrom } from '@/lib/sidebar-stats'
import type { Week } from '@/lib/types'
import { getLastSeason, getResultsSeasons, resolveSelectedYear } from '@/lib/utils'
import { router, useLocalSearchParams } from 'expo-router'
import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { Button, Chips, Panel, T } from '~/ui'
import { QuarterCelebration, YearCelebration } from '~/ui/Celebration'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { matchKey, matchPath, MatchRow } from '~/ui/MatchCard'
import { send } from '~/ui/share'

export default function Results() {
  return <LeaguePage title="Results">{(view) => <Body view={view} />}</LeaguePage>
}

const MONTHS: Record<string, string> = {
  Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June',
  Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December',
}

function Body({ view }: { view: LeagueView }) {
  const { league, weeks, claim, isAdmin, share, dayIndex } = view
  const [picked, setPicked] = useState<string | null>(null)

  // The website's links name a week as '?week=2025-14', which has a page of its own here.
  const { week: linked } = useLocalSearchParams<{ week?: string }>()
  useEffect(() => {
    if (!linked || !/^\d{4}-\d+$/.test(linked)) return
    router.setParams({ week: undefined })
    setPicked(linked.slice(0, 4))
    router.push(matchPath(league.slug, { season: linked.slice(0, 4), week: Number(linked.slice(5)) }))
  }, [linked, league.slug])

  const seasons = getResultsSeasons(weeks, dayIndex)
  const year = resolveSelectedYear(seasons, picked)
  // A scheduled game still ahead belongs to the next game, not the list.
  const list = weeks.filter((w) => w.season === year && (w.status !== 'scheduled' || isPastDeadline(w.date, league.kickoff_time)))
  const honours = computeAllQuarters(weeks, undefined, dayIndex)
  const quarters = celebratedFrom(honours)
  const years = crownedYearsFrom(honours)
  // A new season shows last season's champion until its first result.
  const lastSeason = year === seasons[0] ? getLastSeason(weeks, seasons, year) : null
  const lastCrowned = years.find((y) => String(y.year) === lastSeason)

  const seasonsTab = (open: string) => () => router.navigate({ pathname: '/[slug]/honours', params: { slug: league.slug, open } })
  // A week with no teams has nothing to open, except for an admin putting it right.
  const openable = (w: Week) => isAdmin || w.teamA.length > 0

  // Months, broken where a champion was crowned.
  const blocks: { key: string; before: ReactNode; month: string; weeks: Week[] }[] = []
  list.forEach((week, i) => {
    const quarter = celebratedQuarterStartingAt(list, i, quarters)
    const crowned = crownedYearStartingAt(list, i, years)
    const last = blocks[blocks.length - 1]
    if (last && !quarter && !crowned && getMonthKey(week.date) === getMonthKey(list[i - 1].date)) {
      last.weeks.push(week)
      return
    }
    blocks.push({
      key: matchKey(week), month: MONTHS[week.date.slice(3, 6)], weeks: [week],
      before: (
        <>
          {crowned && <YearCelebration annual={crowned} onOpen={seasonsTab(String(crowned.year))} />}
          {quarter && (
            <QuarterCelebration
              quarter={quarter}
              onOpen={seasonsTab(`${quarter.year}-${quarter.q}`)}
              onShare={() => send(withShareLink(
                buildQuarterShareText({ leagueName: league.name, leagueSlug: league.slug, quarter }),
                share.tableUrls[quarterShareKey(quarter)],
              ))}
            />
          )}
        </>
      ),
    })
  })

  return (
    <>
      {seasons.length > 1 && <Chips options={seasons.map((y) => ({ value: y, label: y }))} value={year} onChange={setPicked} />}
      {list.length === 0 && <T tone="muted" center style={{ paddingVertical: 20 }}>{lastSeason ? `No ${year} results yet.` : 'No results yet.'}</T>}
      {blocks.map((block) => (
        <Fragment key={block.key}>
          {block.before}
          <Panel title={block.month}>
            {block.weeks.map((w) => <MatchRow key={w.id ?? matchKey(w)} week={w} me={claim.playerName} onPress={openable(w) ? () => router.push(matchPath(league.slug, w)) : undefined} />)}
          </Panel>
        </Fragment>
      ))}
      {lastSeason && (
        <>
          {lastCrowned && <YearCelebration annual={lastCrowned} onOpen={seasonsTab(lastSeason)} />}
          <Button kind="outline" title={`See all ${lastSeason} results`} onPress={() => setPicked(lastSeason)} />
        </>
      )}
    </>
  )
}
