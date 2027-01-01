import { formatMonthYear, getMonthKey, isPastDeadline } from '@/lib/dates'
import { findRecordBreaks } from '@/lib/records'
import { buildDnfShareText, buildQuarterShareText, buildResultShareText, playerStatsAsOf, quarterShareKey, weeksUpTo, withShareLink } from '@/lib/shareText'
import { celebratedFrom, celebratedQuarterStartingAt, computeAllQuarters, crownedYearStartingAt, crownedYearsFrom } from '@/lib/sidebar-stats'
import type { ScheduledWeek, Week } from '@/lib/types'
import { getLastSeason, getLatestResultWeek, getResultsSeasons, resolveSelectedYear } from '@/lib/utils'
import { router, useLocalSearchParams } from 'expo-router'
import { Fragment, useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { Button, Chips, Label, type ScrollHandle, T } from '~/ui'
import { QuarterCelebration, YearCelebration } from '~/ui/Celebration'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { ListDivider, MatchCard } from '~/ui/MatchCard'
import { NextMatch } from '~/ui/NextMatch'
import { NameGuest } from '~/ui/PlayerEditor'
import { ResultSheet } from '~/ui/ResultSheet'
import { send } from '~/ui/share'
import { WeekEditor } from '~/ui/WeekEditor'

export default function Results() {
  const scroll = useRef<ScrollHandle>(null)
  return (
    <LeagueScreen claimBanner scrollRef={scroll}>
      {(view) => <Body view={view} onJump={(y) => scroll.current?.scrollTo({ y, animated: true })} />}
    </LeagueScreen>
  )
}

const keyOf = (w: Week) => w.id ?? `${w.season}-${w.week}`

const asScheduled = (w: Week): ScheduledWeek => ({
  id: w.id ?? '', season: w.season, week: w.week, date: w.date, format: w.format ?? null,
  teamA: w.teamA, teamB: w.teamB, status: 'scheduled', lineupMetadata: w.lineupMetadata ?? null,
  team_a_rating: w.team_a_rating ?? null, team_b_rating: w.team_b_rating ?? null,
})

function Body({ view, onJump }: { view: LeagueView; onJump: (y: number) => void }) {
  const { league, weeks, players, claim, isAdmin, isAuthenticated, share, reload, dayIndex } = view
  const [picked, setPicked] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState<Week | null>(null)
  const [resulting, setResulting] = useState<Week | null>(null)
  const [naming, setNaming] = useState<{ week: Week; guest: string } | null>(null)

  // Records links to its biggest win as '2025-14': show that year with the week open.
  const { week: linked } = useLocalSearchParams<{ week?: string }>()
  const jumpTo = useRef<string | null>(null)
  useEffect(() => {
    const target = weeks.find((w) => `${w.season}-${w.week}` === linked)
    if (!target) return
    setPicked(target.season)
    setOpen(keyOf(target))
    jumpTo.current = keyOf(target)
    // Not on `weeks`: a reload must not reopen it.
  }, [linked])

  const seasons = getResultsSeasons(weeks, dayIndex)
  const year = resolveSelectedYear(seasons, picked)
  // A scheduled game still ahead belongs to the next match card, not the list.
  const list = weeks.filter((w) => w.season === year && (w.status !== 'scheduled' || isPastDeadline(w.date, league.kickoff_time)))
  const latest = getLatestResultWeek(weeks)
  const firstOpen = getLatestResultWeek(list)
  const openKey = open ?? (firstOpen && keyOf(firstOpen))
  const honours = computeAllQuarters(weeks, undefined, dayIndex)
  const quarters = celebratedFrom(honours)
  const years = crownedYearsFrom(honours)
  // A new season shows last season's champion until its first result.
  const lastSeason = year === seasons[0] ? getLastSeason(weeks, seasons, year) : null
  const lastCrowned = years.find((y) => String(y.year) === lastSeason)
  const goalkeepers = players.filter((p) => p.mentality === 'goalkeeper').map((p) => p.name)

  const seasonsTab = (open: string) => () => router.navigate({ pathname: '/[slug]/honours', params: { slug: league.slug, open } })

  async function shareWeek(week: Week) {
    const base = {
      leagueName: league.name, leagueSlug: league.slug, week: week.week, date: week.date, format: week.format ?? '',
      teamA: week.teamA, teamB: week.teamB,
      teamARating: week.team_a_rating ?? null, teamBRating: week.team_b_rating ?? null,
    }
    if (week.status === 'dnf') return send(buildDnfShareText({ ...base, notes: week.notes ?? '' }))
    const asOf = weeksUpTo(weeks, week.id ?? '')
    const { shareText } = buildResultShareText({
      ...base, winner: week.winner, goalDifference: week.goal_difference ?? 0,
      teamARating: base.teamARating ?? 0, teamBRating: base.teamBRating ?? 0,
      players: playerStatsAsOf(asOf.slice(0, -1)) as typeof players, weeks: asOf,
      recordLines: findRecordBreaks(weeks, week),
    })
    await send(withShareLink(shareText, share.latestResultUrl))
  }

  return (
    <>
      {seasons.length > 1 && <Chips options={seasons.map((y) => ({ value: y, label: y }))} value={year} onChange={(v) => { setPicked(v); setOpen(null) }} />}
      {(year === seasons[0] || seasons.length === 0) && <NextMatch view={view} on="results" />}
      {list.length === 0 && !lastSeason && <T tone="muted">No results yet.</T>}
      {list.map((week, i) => {
        const key = keyOf(week)
        const quarter = celebratedQuarterStartingAt(list, i, quarters)
        const crowned = crownedYearStartingAt(list, i, years)
        const newMonth = i > 0 && getMonthKey(week.date) !== getMonthKey(list[i - 1].date)
        const shareable = (week.status === 'played' && !!week.winner) || week.status === 'dnf'
        return (
          <Fragment key={key}>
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
            {newMonth && <ListDivider label={formatMonthYear(week.date)} />}
            {/* Opening the linked week lays it out again, which is when its place is known. */}
            <View onLayout={(e) => {
              if (jumpTo.current !== key) return
              jumpTo.current = null
              onJump(Math.max(0, e.nativeEvent.layout.y - 12))
            }}>
              <MatchCard
                week={week}
                open={key === openKey}
                onToggle={() => setOpen(key === openKey ? '' : key)}
                me={claim.playerName}
                goalkeepers={goalkeepers}
                onEdit={isAdmin && week.status !== 'scheduled' ? () => setEditing(week) : undefined}
                onRecord={isAdmin && week.status === 'scheduled' ? () => setResulting(week) : undefined}
                onNameGuest={isAdmin && week.id ? (guest) => setNaming({ week, guest }) : undefined}
                onShare={shareable && latest && key === keyOf(latest) ? () => shareWeek(week) : undefined}
              />
            </View>
          </Fragment>
        )
      })}
      {lastSeason && (
        <>
          <ListDivider label="Last season" />
          {lastCrowned && <YearCelebration annual={lastCrowned} onOpen={seasonsTab(lastSeason)} />}
          <Button kind="outline" title={`See all ${lastSeason} results`} onPress={() => { setPicked(lastSeason); setOpen(null) }} />
        </>
      )}
      {!isAuthenticated && <Label weight="monoRegular" track={0.14} tone="ghost" style={{ textAlign: 'center', paddingTop: 8 }}>Sign in for full access to your league.</Label>}
      {editing && <WeekEditor leagueId={league.id} week={editing} players={players} onClose={() => { setEditing(null); reload() }} />}
      {naming && <NameGuest leagueId={league.id} week={naming.week} guest={naming.guest} existing={players.map((p) => p.name)} onClose={() => { setNaming(null); reload() }} />}
      {resulting &&<ResultSheet league={view} game={asScheduled(resulting)} onClose={() => { setResulting(null); reload() }} />}
    </>
  )
}
