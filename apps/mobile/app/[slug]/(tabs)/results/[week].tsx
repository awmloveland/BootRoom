import { formatLongFixtureDate } from '@/lib/dates'
import { findRecordBreaks } from '@/lib/records'
import { buildDnfShareText, buildResultShareText, playerStatsAsOf, weeksUpTo } from '@/lib/shareText'
import type { ScheduledWeek, Week } from '@/lib/types'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useNextGame } from '~/providers/GameProvider'
import { useLeague } from '~/providers/LeagueProvider'
import { alpha, Button, cardShadow, color, H, Label, Num, Panel, radius, Row, ShareButton, T } from '~/ui'
import { FormCircles } from '~/ui/FormDots'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { MarginBar, matchKey } from '~/ui/MatchCard'
import { send, sendWithLink } from '~/ui/share'
import { FaceOff } from '~/ui/TeamList'
import { WeekEditor } from '~/ui/WeekEditor'

const find = (weeks: Week[] | undefined, key: string) => weeks?.find((w) => matchKey(w) === key)

export default function Match() {
  const { week: key = '' } = useLocalSearchParams<{ week: string }>()
  const { view } = useLeague()
  const week = find(view?.weeks, key)
  return (
    <LeaguePage title={`Week ${key.split('-')[1] ?? ''}`} back bar={false}
      meta={week && <Label>{[formatLongFixtureDate(week.date), view?.league.location].filter(Boolean).join(', ')}</Label>}>
      {(league) => (week ? <Body view={league} week={week} /> : <T tone="muted">This week isn’t in the league’s results.</T>)}
    </LeaguePage>
  )
}

const asScheduled = (w: Week): ScheduledWeek => ({
  id: w.id ?? '', season: w.season, week: w.week, date: w.date, format: w.format ?? null,
  teamA: w.teamA, teamB: w.teamB, status: 'scheduled', lineupMetadata: w.lineupMetadata ?? null,
  team_a_rating: w.team_a_rating ?? null, team_b_rating: w.team_b_rating ?? null,
})

const HEADLINE = {
  scheduled: 'Waiting for the result', dnf: 'Didn’t finish', cancelled: 'Cancelled', unrecorded: 'No result recorded', played: 'No result',
}

function Body({ view, week }: { view: LeagueView; week: Week }) {
  const { league, weeks, players, claim, isAdmin, reload } = view
  const game = useNextGame()
  const [editing, setEditing] = useState(false)
  const me = claim.playerName
  const winner = week.status === 'played' ? week.winner : null
  const margin = winner && winner !== 'draw' ? Math.abs(week.goal_difference ?? 0) : 0
  const won = winner === 'teamA' || winner === 'teamB'
  const mine = !!me && won && week[winner].includes(me)
  const by = margin ? ` by ${margin}` : ''
  const title = won ? `${winner === 'teamA' ? 'Team A' : 'Team B'} won` : winner === 'draw' ? 'Honours even' : HEADLINE[week.status]
  const asOf = weeksUpTo(weeks, week.id ?? '')
  const myForm = me && winner && [...week.teamA, ...week.teamB].includes(me) ? playerStatsAsOf(asOf).find((p) => p.name === me)?.recentForm : null
  const shareable = !!winner || week.status === 'dnf'
  const notes = week.notes?.trim()

  function share() {
    const base = {
      leagueName: league.name, leagueSlug: league.slug, week: week.week, date: week.date, format: week.format ?? '',
      teamA: week.teamA, teamB: week.teamB,
    }
    if (week.status === 'dnf') return send(buildDnfShareText({ ...base, teamARating: week.team_a_rating ?? null, teamBRating: week.team_b_rating ?? null, notes: week.notes ?? '' }))
    const { shareText } = buildResultShareText({
      ...base, winner: week.winner, goalDifference: week.goal_difference ?? 0,
      teamARating: week.team_a_rating ?? 0, teamBRating: week.team_b_rating ?? 0,
      players: playerStatsAsOf(asOf.slice(0, -1)) as typeof players, weeks: asOf,
      recordLines: findRecordBreaks(asOf, week),
    })
    return sendWithLink(shareText, league.id, { kind: 'result', weekId: week.id ?? '' })
  }

  const edit = isAdmin && week.status !== 'scheduled'
  const record = isAdmin && week.status === 'scheduled'
  return (
    <>
      <View style={s.card}>
        <View style={{ padding: 16, gap: 16 }}>
          <Row style={{ minHeight: 50 }}>
            <View style={{ flex: 1, gap: 6 }}>
              <Label>Result</Label>
              <H size={22} tone={winner === 'teamA' ? 'skyLight' : winner === 'teamB' ? 'violetLight' : 'text'} style={{ letterSpacing: -0.44 }}>{title}</H>
            </View>
            {margin > 0 && (
              <View style={{ alignItems: 'flex-end', gap: 3 }}>
                <Num size={40} tone="lime" style={{ lineHeight: 42 }}>{`+${margin}`}</Num>
                <Label size={10}>{margin === 1 ? 'Goal' : 'Goals'}</Label>
              </View>
            )}
          </Row>
          {week.teamA.length > 0 && (
            <FaceOff teamA={week.teamA} teamB={week.teamB} ratingA={week.team_a_rating} ratingB={week.team_b_rating} winner={winner} me={me}
              goalkeepers={players.filter((p) => p.mentality === 'goalkeeper').map((p) => p.name)} />
          )}
          {winner && <MarginBar winner={winner} goalDifference={week.goal_difference} caption={won ? `${mine ? 'Your team' : winner === 'teamA' ? 'Team A' : 'Team B'} won${by}` : 'Honours even'} />}
        </View>
        {(edit || record || shareable) && (
          <Row style={s.actions}>
            {edit && <Button small kind="outline" title="Edit match" style={{ flex: 1 }} onPress={() => setEditing(true)} />}
            {record && <Button small title="Enter result" style={{ flex: 1 }} onPress={() => game?.enterResult(asScheduled(week))} />}
            {shareable && <ShareButton kind={edit ? 'primary' : 'outline'} title="Share result" style={{ flex: 1 }} onPress={share} />}
          </Row>
        )}
      </View>
      {notes ? (
        <Panel>
          <View style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 6 }}>
            <Label size={11}>Note</Label>
            <T size={15} tone="text3" style={{ fontStyle: 'italic', lineHeight: 21 }}>{notes}</T>
          </View>
        </Panel>
      ) : null}
      {myForm && (
        <Panel>
          <Row style={{ padding: 16, justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Label size={11}>Form after this game</Label>
            <FormCircles form={myForm} />
          </Row>
        </Panel>
      )}
      {editing && <WeekEditor leagueId={league.id} week={week} players={players} onClose={() => { setEditing(false); reload() }} />}
    </>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.borderActive, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden', boxShadow: cardShadow },
  actions: { borderTopWidth: 1, borderColor: color.border, backgroundColor: alpha(color.sky, 6), paddingHorizontal: 16, paddingVertical: 11 },
})
