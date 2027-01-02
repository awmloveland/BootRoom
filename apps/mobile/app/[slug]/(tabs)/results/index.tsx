import { DAY_LONG, getMonthKey, isPastDeadline, parseWeekDate } from '@/lib/dates'
import { buildQuarterShareText, quarterShareKey, withShareLink } from '@/lib/shareText'
import { celebratedFrom, celebratedQuarterStartingAt, computeAllQuarters, crownedYearStartingAt, crownedYearsFrom } from '@/lib/sidebar-stats'
import type { Week } from '@/lib/types'
import { getLastSeason, getResultsSeasons, resolveSelectedYear } from '@/lib/utils'
import { router, useLocalSearchParams } from 'expo-router'
import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { monthOf } from '~/lib/when'
import { useNextGame } from '~/providers/GameProvider'
import { Button, Chips, color, H, radius, Row, T } from '~/ui'
import { QuarterCelebration, YearCelebration } from '~/ui/Celebration'
import { DateTile } from '~/ui/DateTile'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { matchKey, matchPath, MatchCard } from '~/ui/MatchCard'
import { send } from '~/ui/share'
import { RuleLabel } from '~/ui/Widget'

export default function Results() {
  return <LeaguePage title="Results" gap={8}>{(view) => <Body view={view} />}</LeaguePage>
}

function Body({ view }: { view: LeagueView }) {
  const { league, weeks, isAdmin, share, dayIndex } = view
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

  const game = useNextGame()
  const opens = game && game.date.endsWith(year) ? game.date : null

  const seasonsTab = (open: string) => () => router.navigate({ pathname: '/[slug]/honours', params: { slug: league.slug, open } })
  // A week with no teams has nothing to open, except for an admin putting it right.
  const openable = (w: Week) => isAdmin || w.teamA.length > 0

  // Months, broken where a champion was crowned.
  const blocks: { key: string; before: ReactNode; divide: boolean; month: string; weeks: Week[] }[] = []
  list.forEach((week, i) => {
    const quarter = celebratedQuarterStartingAt(list, i, quarters)
    const crowned = crownedYearStartingAt(list, i, years)
    const last = blocks[blocks.length - 1]
    if (last && !quarter && !crowned && getMonthKey(week.date) === getMonthKey(list[i - 1].date)) {
      last.weeks.push(week)
      return
    }
    blocks.push({
      key: matchKey(week), month: `${monthOf(week.date)} ${week.date.slice(-4)}`, weeks: [week],
      // Only the latest results go without their month, when nothing sits between them and the years.
      divide: i > 0 || !!crowned || !!quarter || !!lastSeason,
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
      {seasons.length > 1 && <View style={{ marginBottom: 4 }}><Chips options={seasons.map((y) => ({ value: y, label: y }))} value={year} onChange={setPicked} /></View>}
      {lastSeason ? (
        <Row gap={14} style={s.opening}>
            <DateTile date={opens} on />
            <View style={{ flex: 1, gap: 3 }}>
              <H size={17}>{`${year} starts ${opens ? `on ${DAY_LONG[parseWeekDate(opens).getDay()]}` : 'soon'}`}</H>
              <T tone="muted">The first result will show here.</T>
            </View>
          </Row>
      ) : list.length === 0 && <T tone="muted" center style={{ paddingVertical: 20 }}>No results yet.</T>}
      {blocks.map((block) => (
        <Fragment key={block.key}>
          {block.before}
          {block.divide && <RuleLabel>{block.month}</RuleLabel>}
          {block.weeks.map((w) => <MatchCard key={w.id ?? matchKey(w)} week={w} onPress={openable(w) ? () => router.push(matchPath(league.slug, w)) : undefined} />)}
        </Fragment>
      ))}
      {lastSeason && (
        <>
          <RuleLabel>Last season</RuleLabel>
          {lastCrowned && <YearCelebration annual={lastCrowned} onOpen={seasonsTab(lastSeason)} />}
          <Button kind="outline" title={`See all ${lastSeason} results`} onPress={() => setPicked(lastSeason)} />
        </>
      )}
    </>
  )
}

const s = StyleSheet.create({
  opening: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, padding: 16 },
})
