import { formatMonthYear, getMonthKey, isPastDeadline } from '@/lib/dates'
import { buildDnfShareText, buildQuarterShareText, buildResultShareText, playerStatsAsOf, quarterShareKey, weeksUpTo, withShareLink } from '@/lib/shareText'
import { celebratedFrom, celebratedQuarterStartingAt, computeAllQuarters, crownedYearStartingAt, crownedYearsFrom } from '@/lib/sidebar-stats'
import { formatGoalDiff, formatWinner } from '@/lib/standings'
import type { Week } from '@/lib/types'
import { getLatestResultWeek, getSeasons, resolveSelectedYear } from '@/lib/utils'
import { Fragment, useState } from 'react'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { NextMatch } from '~/ui/NextMatch'
import { Button, Card, Chips, Label, Row, T } from '~/ui'
import { send } from '~/ui/share'
import { Teams } from '~/ui/TeamList'
import { WeekEditor } from '~/ui/WeekEditor'

export default function Results() {
  return <LeagueScreen>{(view) => <Body {...view} />}</LeagueScreen>
}

function Body(view: LeagueView) {
  const { league, weeks, players, claim, isAdmin, share, reload, dayIndex } = view
  const [picked, setPicked] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState<Week | null>(null)

  const seasons = getSeasons(weeks)
  const year = resolveSelectedYear(seasons, picked)
  // A scheduled game still ahead belongs to the next match card, not the list.
  const list = weeks.filter((w) => w.season === year && (w.status !== 'scheduled' || isPastDeadline(w.date, league.kickoff_time)))
  const latest = getLatestResultWeek(weeks)
  const honours = computeAllQuarters(weeks, undefined, dayIndex)
  const quarters = celebratedFrom(honours)
  const years = crownedYearsFrom(honours)
  const keyOf = (w: Week) => w.id ?? `${w.season}-${w.week}`
  const openKey = open ?? (list[0] && keyOf(list[0]))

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
    })
    await send(withShareLink(shareText, share.latestResultUrl))
  }

  return (
    <>
      {seasons.length > 1 && <Chips options={seasons.map((s) => ({ value: s, label: s }))} value={year} onChange={(v) => { setPicked(v); setOpen(null) }} />}
      {year === seasons[0] || seasons.length === 0 ? <NextMatch {...view} /> : null}
      {list.length === 0 && <T tone="muted" center>No match data available yet.</T>}
      {list.map((week, i) => {
        const key = keyOf(week)
        const isOpen = key === openKey
        const newMonth = i === 0 || getMonthKey(week.date) !== getMonthKey(list[i - 1].date)
        const quarter = celebratedQuarterStartingAt(list, i, quarters)
        const crowned = crownedYearStartingAt(list, i, years)
        const shareable = week.status === 'played' || week.status === 'dnf'
        return (
          <Fragment key={key}>
            {crowned?.champion && (
              <Card style={{ borderColor: '#f5c04a' }}>
                <Label tone="amber">{`Champion of the Year ${crowned.year}`}</Label>
                <T weight="heading" size={24} tone="text">{crowned.champion}</T>
              </Card>
            )}
            {quarter?.champion && (
              <Card style={{ borderColor: '#f5c04a' }}>
                <Label tone="amber">{`${quarter.seasonName} champion · ${quarter.quarterLabel}`}</Label>
                <T weight="heading" size={24} tone="text">{quarter.champion}</T>
                {quarter.awards?.filter((a) => a.key !== 'champion').map((a) => (
                  <T key={a.key} tone="muted" size={13}>{`${a.icon} ${a.nickname}: ${a.player} · ${a.stat}`}</T>
                ))}
                <Button small kind="outline" title="Share" onPress={() => {
                  const text = buildQuarterShareText({ leagueName: league.name, leagueSlug: league.slug, quarter })
                  send(withShareLink(text, share.tableUrls[quarterShareKey(quarter)]))
                }} />
              </Card>
            )}
            {newMonth && <Label>{formatMonthYear(week.date)}</Label>}
            <Card onPress={() => setOpen(isOpen ? '' : key)} label={`Week ${week.week}, ${week.date}`}>
              <Row>
                <T weight="bold" style={{ flex: 1 }}>{`Week ${week.week} · ${week.date}`}</T>
                <Label tone={week.status === 'played' ? 'sky' : week.status === 'cancelled' ? 'red' : 'amber'}>
                  {week.status === 'played' ? `${formatWinner(week.winner)}${week.goal_difference ? ` ${formatGoalDiff(week.goal_difference)}` : ''}`
                    : week.status === 'scheduled' ? 'Awaiting result' : week.status === 'dnf' ? 'DNF' : week.status}
                </Label>
              </Row>
              {isOpen && (
                <>
                  {week.teamA.length > 0 && <Teams teamA={week.teamA} teamB={week.teamB} me={claim.playerName} winner={week.winner} />}
                  {week.format ? <T tone="faint" size={12}>{week.format}</T> : null}
                  {week.notes ? <T tone="muted">{week.notes}</T> : null}
                  <Row>
                    {shareable && key === (latest && keyOf(latest)) && <Button small kind="outline" title="Share" onPress={() => shareWeek(week)} />}
                    {isAdmin && week.status !== 'scheduled' && <Button small kind="outline" title="Edit week" onPress={() => setEditing(week)} />}
                  </Row>
                </>
              )}
            </Card>
          </Fragment>
        )
      })}
      {editing && <WeekEditor leagueId={league.id} week={editing} players={players} onClose={() => { setEditing(null); reload() }} />}
    </>
  )
}
