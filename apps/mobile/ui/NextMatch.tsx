// The next game on Overview and Results, in every state: not yet picked, line-up
// set, awaiting its result, or cancelled. Admins run the match from here.
// Mirrors components/NextMatchCard.tsx, overview/NextGameCard.tsx and LineupCard.tsx.
import { formatFixtureDate, getNextMatchDate, isPastDeadline } from '@/lib/dates'
import { buildShareText, withShareLink } from '@/lib/shareText'
import { useLineupBuilder } from '@/lib/useLineupBuilder'
import { getNextMatchSeed, getNextWeekNumber, getResultsNextMatchSeed, seasonOfDate } from '@/lib/utils'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import type { LeagueView } from '~/ui/LeagueScreen'
import { alpha, Button, cardShadow, color, Icon, Label, Notice, radius, Row, T } from '~/ui'
import { Dialog } from '~/ui/Dialog'
import { Format, WeekTitle } from '~/ui/MatchCard'
import { ResultSheet } from '~/ui/ResultSheet'
import { send } from '~/ui/share'
import { TeamBuilder } from '~/ui/TeamBuilder'
import { FaceOff, TeamColumn } from '~/ui/TeamList'
import { Badge } from '~/ui/Widget'

export function NextMatch({ view, on }: { view: LeagueView; on: 'overview' | 'results' }) {
  const { league, players, weeks, claim, isAdmin, dayIndex, reload } = view
  const builder = useLineupBuilder({ allPlayers: players, weeks })
  const [building, setBuilding] = useState(false)
  const [resulting, setResulting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const overview = on === 'overview'
  const kickoff = league.kickoff_time
  // Results lists a game awaiting its result as a week card, so it is not repeated here.
  const game = (overview ? getNextMatchSeed : getResultsNextMatchSeed)(weeks, kickoff)
  const date = game?.date ?? getNextMatchDate(weeks, dayIndex)
  const season = game?.season ?? seasonOfDate(date)
  const number = game?.week ?? getNextWeekNumber(weeks, season)
  const cancelled = game?.status === 'cancelled'
  const lineup = game?.status === 'scheduled' ? game : null
  const awaiting = !!lineup && isPastDeadline(lineup.date, kickoff)
  const hasTeams = !!lineup && lineup.teamA.length > 0 && lineup.teamB.length > 0
  const me = claim.playerName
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

  const cancelGame = () => { setError(null); setCancelling(true) }
  const closeCancel = () => { setError(null); setCancelling(false) }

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

  const edit = () => { if (lineup) { builder.loadLineup(lineup); setBuilding(true) } }
  const when = [date ? formatFixtureDate(date) : null, kickoff].filter(Boolean).join(' · ')

  const buildButton = <Button small title="Build Teams" onPress={() => setBuilding(true)} />
  const lineupActions = isAdmin && hasTeams && (
    <>
      <Button kind="accent" title="Edit Lineups" style={{ flex: 1, paddingHorizontal: 8 }} onPress={edit} />
      <Button title="Result Game" style={s.result} onPress={() => setResulting(true)} />
    </>
  )

  function body() {
    if (cancelled) {
      return (
        <Row style={s.line} gap={12}>
          <WeekTitle week={number} date={date} />
          <Badge kind="red">Cancelled</Badge>
          {isAdmin && game && !isPastDeadline(game.date, kickoff) && (
            <Button small kind="outline" title="Reactivate" busy={busy} onPress={() => write(`${base}/lineup/${game.id}`, 'DELETE')} />
          )}
        </Row>
      )
    }

    if (!lineup) {
      if (!overview) {
        return (
          <Row style={s.line}>
            <WeekTitle week={number} date={date} />
            {isAdmin && buildButton}
            {isAdmin && <Button small kind="outline" title="Cancel" disabled={busy} onPress={cancelGame} />}
          </Row>
        )
      }
      return (
        <Row style={s.line} gap={12}>
          <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 140, gap: 5 }}>
            <Label>Next game</Label>
            <T weight="heading" size={15} tone="text" style={{ letterSpacing: -0.3 }}>{`Week ${number}`}</T>
            {when ? <Label weight="monoRegular" track={0.12} tone="muted">{when}</Label> : null}
          </View>
          {isAdmin ? (
            <Row gap={6}>
              <Button small kind="danger" title="Cancel" disabled={busy} onPress={cancelGame} />
              {buildButton}
            </Row>
          ) : <Badge kind="dashed">No lineup</Badge>}
        </Row>
      )
    }

    if (!overview) {
      return (
        <>
          <Row style={[s.line, s.under]} gap={12}>
            <WeekTitle week={number} date={date} format={lineup.format} />
            <Badge kind="sky" dot>Upcoming</Badge>
          </Row>
          <View style={{ paddingHorizontal: 18, paddingVertical: 16 }}>
            <FaceOff teamA={lineup.teamA} teamB={lineup.teamB} ratingA={lineup.team_a_rating} ratingB={lineup.team_b_rating} winner={null}
              goalkeepers={players.filter((p) => p.mentality === 'goalkeeper').map((p) => p.name)} me={me} />
            {lineup.lineupMetadata?.autoPick?.edited && <Badge size={9.5} style={{ marginTop: 12, alignSelf: 'flex-start' }}>Adjusted by hand</Badge>}
            {hasTeams && (
              <Row style={s.resultsActions}>
                {isAdmin && <Button small kind="danger" title="Cancel Game" disabled={busy} onPress={cancelGame} />}
                <View style={{ flexGrow: 1 }} />
                {isAdmin && <Button small kind="outline" title="Edit" label="Edit lineups" onPress={edit} />}
                {isAdmin && <Button small title="Result" label="Result game" onPress={() => setResulting(true)} />}
                <Button small kind="outline" title="Share" onPress={share} />
              </Row>
            )}
          </View>
        </>
      )
    }

    return (
      <>
        <Row style={[s.head, s.under]} gap={12}>
          <View style={{ flex: 1, gap: 5 }}>
            <Label>{!awaiting ? 'Next game' : kickoff ? `Kicked off ${kickoff}` : 'Game day'}</Label>
            <T weight="heading" size={15} tone="text" style={{ letterSpacing: -0.3 }}>{`Week ${number}`}</T>
          </View>
          {awaiting ? <Badge kind="warning" dot>Awaiting result</Badge> : <Badge kind="sky" dot>Upcoming</Badge>}
        </Row>

        {awaiting ? (
          <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
            {(['A', 'B'] as const).map((team) => (
              <Row key={team} style={{ alignItems: 'flex-start', paddingVertical: 3 }}>
                <T weight="heading" size={10.5} tone={team === 'A' ? 'skyLight' : 'violetLight'} style={{ width: 56, letterSpacing: 0.4, textTransform: 'uppercase' }}>{`Team ${team}`}</T>
                <T size={11.5} tone="text3" numberOfLines={2} style={{ flex: 1 }}>{(team === 'A' ? lineup.teamA : lineup.teamB).join(', ')}</T>
              </Row>
            ))}
          </View>
        ) : (
          <>
            <Row gap={14} style={{ alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 14 }}>
              <TeamColumn team="A" players={lineup.teamA} me={me} />
              <TeamColumn team="B" players={lineup.teamB} me={me} />
            </Row>
            <Row style={s.where} gap={12}>
              {(league.location || lineup.format) && (
                <Row gap={6} style={{ flexShrink: 1 }}>
                  <Icon name="map-pin" size={11} />
                  <Label weight="monoRegular" track={0.12} tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {league.location}{league.location && lineup.format ? ' · ' : ''}{lineup.format ? <Format format={lineup.format} /> : null}
                  </Label>
                </Row>
              )}
              <Row gap={6}>
                <Icon name="calendar" size={11} />
                <Label weight="monoRegular" track={0.12} tone="muted">{when}</Label>
              </Row>
            </Row>
          </>
        )}

        {((hasTeams && !awaiting) || lineupActions) && (
          <Row style={s.actions}>
            {hasTeams && !awaiting && (
              <Button kind="outline" title="Share" icon={<Icon name="share-2" size={15} tint={color.text3} />} style={[{ paddingHorizontal: 14 }, !isAdmin && { flex: 1 }]} onPress={share} />
            )}
            {lineupActions}
          </Row>
        )}
      </>
    )
  }

  return (
    <>
      <View style={[s.card, (building || (lineup && (awaiting || !overview))) && { borderColor: color.borderActive }]}>
        {building ? (
          <TeamBuilder
            builder={builder} players={players} week={number} date={date} saving={busy} error={error} onConfirm={confirm}
            onClose={() => { setError(null); builder.reset(); setBuilding(false) }}
            onCancel={() => { setError(null); setBuilding(false) }}
          />
        ) : body()}
      </View>
      {!building && !cancelling && <Notice tone="red">{error}</Notice>}
      {cancelling && (
        <Dialog band={false} title={`Cancel Week ${number}?`} busy={busy} onClose={closeCancel} footer={
          <>
            <Button kind="outline" title="Keep it" disabled={busy} onPress={closeCancel} />
            <Button kind="danger" title="Confirm Cancellation" busy={busy} onPress={async () => {
              if (await write(`${base}/weeks/cancel`, 'POST', { season, week: number, date })) setCancelling(false)
            }} />
          </>
        }>
          <T size={13} tone="muted" style={{ lineHeight: 20 }}>This will mark the game as cancelled. You can reactivate it before kick-off if plans change.</T>
          {error ? <T size={12} tone="red">{error}</T> : null}
        </Dialog>
      )}
      {resulting && lineup && (
        <ResultSheet
          league={view}
          game={lineup}
          onClose={() => { setResulting(false); builder.clearAddedPlayers(); reload() }}
        />
      )}
    </>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden', boxShadow: cardShadow },
  // Buttons drop below the week when large text leaves no room beside it.
  line: { flexWrap: 'wrap', rowGap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  head: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: color.surface2 },
  under: { borderBottomWidth: 1, borderColor: color.border },
  where: { justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 6, borderTopWidth: 1, borderColor: color.border, backgroundColor: color.surface2, paddingHorizontal: 16, paddingVertical: 10 },
  actions: { borderTopWidth: 1, borderColor: color.border, backgroundColor: alpha(color.sky, 6), paddingHorizontal: 16, paddingVertical: 12 },
  result: { flex: 1.4, paddingHorizontal: 8, boxShadow: '0 8px 22px rgba(56,189,248,.25)' },
  resultsActions: { flexWrap: 'wrap', marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderColor: color.border },
})
