// The next game on Overview and Results, in every state: not yet picked, line-up
// set, awaiting its result, or cancelled. Admins run the match from here.
import {
  formatKickoffTime, getNextMatchDate, isPastDeadline,
} from '@/lib/dates'
import { winCopy, winProbability, manAdvantage } from '@/lib/rating'
import { buildShareText, withShareLink } from '@/lib/shareText'
import { useLineupBuilder } from '@/lib/useLineupBuilder'
import { getNextMatchSeed, getNextWeekNumber, seasonOfDate } from '@/lib/utils'
import { useState } from 'react'
import { Alert } from 'react-native'
import { api, errorText } from '~/lib/api'
import type { LeagueView } from '~/ui/LeagueScreen'
import { Button, Card, Label, Notice, Row, Sheet, T } from '~/ui'
import { ResultSheet } from '~/ui/ResultSheet'
import { send } from '~/ui/share'
import { TeamBuilder } from '~/ui/TeamBuilder'
import { Teams } from '~/ui/TeamList'

export function NextMatch(view: LeagueView) {
  const { league, players, weeks, claim, isAdmin, dayIndex, reload } = view
  const builder = useLineupBuilder({ allPlayers: players, weeks })
  const [building, setBuilding] = useState(false)
  const [resulting, setResulting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const game = getNextMatchSeed(weeks, league.kickoff_time)
  const date = game?.date ?? getNextMatchDate(weeks, dayIndex)
  const season = game?.season ?? seasonOfDate(date)
  const number = game?.week ?? getNextWeekNumber(weeks, season)
  const cancelled = game?.status === 'cancelled'
  const lineup = game?.status === 'scheduled' ? game : null
  const awaiting = !!lineup && isPastDeadline(lineup.date, league.kickoff_time)
  const base = `/api/league/${league.id}`

  async function write(path: string, method: string, body?: unknown) {
    setBusy(true)
    setError(null)
    try {
      await api(path, method, body)
      await reload()
      setBusy(false)
      return true
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
      return false
    }
  }

  async function confirm() {
    const next = builder.toLineup()
    if (!next) return setError('No suggestion available')
    const ok = await write(`${base}/lineup`, 'POST', {
      season, week: number, date, format: builder.format || null,
      teamA: next.teamA, teamB: next.teamB,
      lineupMetadata: next.lineupMetadataForDB, teamARating: next.teamARating, teamBRating: next.teamBRating,
    })
    if (ok) setBuilding(false)
  }

  const cancelGame = () => Alert.alert(`Cancel week ${number}?`, `The game on ${date} will show as cancelled.`, [
    { text: 'Keep game', style: 'cancel' },
    { text: 'Cancel game', style: 'destructive', onPress: () => write(`${base}/weeks/cancel`, 'POST', { season, week: number, date }) },
  ])

  async function share() {
    if (!lineup) return
    const text = buildShareText({
      leagueName: league.name, leagueSlug: league.slug, week: number, date, format: lineup.format ?? '',
      teamA: lineup.teamA, teamB: lineup.teamB,
      teamARating: lineup.team_a_rating ?? null, teamBRating: lineup.team_b_rating ?? null,
    })
    const link = await api<{ url?: string }>(`${base}/lineup-share`, 'POST', { weekId: lineup.id }).catch(() => null)
    await send(withShareLink(text, link?.url))
  }

  const odds = lineup && lineup.team_a_rating != null && lineup.team_b_rating != null
    ? winCopy(winProbability(lineup.team_a_rating, lineup.team_b_rating, manAdvantage(lineup.teamA.length, lineup.teamB.length)))
    : null

  return (
    <Card>
      <Label tone={cancelled ? 'red' : awaiting ? 'amber' : 'faint'}>
        {cancelled ? 'Cancelled' : awaiting ? 'Awaiting result' : 'Next game'}
      </Label>
      <T weight="heading" size={20} tone="text">{`Week ${number} · ${date}`}</T>
      <T tone="faint" size={13}>{[formatKickoffTime(league.kickoff_time), league.location, lineup?.format].filter(Boolean).join(' · ')}</T>

      {lineup && <Teams teamA={lineup.teamA} teamB={lineup.teamB} me={claim.playerName} />}
      {odds && <T tone="muted" size={13}>{odds.text}</T>}
      {lineup && !awaiting && <Button kind="outline" title="Share line-ups" onPress={share} />}

      {isAdmin && !cancelled && (
        <>
          {lineup ? (
            <>
              <Button title="Record result" onPress={() => setResulting(true)} />
              <Row>
                <Button small kind="outline" title="Edit line-ups" style={{ flex: 1 }} onPress={() => { builder.loadLineup(lineup); setBuilding(true) }} />
                <Button small kind="danger" title="Cancel game" disabled={busy} onPress={cancelGame} />
              </Row>
            </>
          ) : (
            <Row>
              <Button title="Build teams" style={{ flex: 1 }} onPress={() => setBuilding(true)} />
              <Button kind="danger" title="Cancel" disabled={busy} onPress={cancelGame} />
            </Row>
          )}
        </>
      )}
      {isAdmin && cancelled && game && !isPastDeadline(game.date, league.kickoff_time) && (
        <Button kind="outline" title="Reactivate" busy={busy} onPress={() => write(`${base}/lineup/${game.id}`, 'DELETE')} />
      )}
      {!building && <Notice tone="red">{error}</Notice>}

      <Sheet visible={building} title={`Week ${number} · ${date}`} onClose={() => setBuilding(false)}>
        <TeamBuilder builder={builder} players={players} saving={busy} error={error} onConfirm={confirm} />
      </Sheet>
      {resulting && lineup && (
        <ResultSheet
          league={view}
          game={lineup}
          onClose={() => { setResulting(false); builder.clearAddedPlayers(); reload() }}
        />
      )}
    </Card>
  )
}
