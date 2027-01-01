// Record how the scheduled game went, then share it. The same steps, request,
// rating rules and share text as components/ResultModal.tsx.
import { validateNameGuestInput } from '@/lib/guestName'
import { enrichPlayersForRating, resolveTeamRatingForResult } from '@/lib/rating'
import { findRecordBreaks } from '@/lib/records'
import { buildDnfShareText, buildQuarterShareText, buildResultShareText, type FinalGameShare } from '@/lib/shareText'
import { findNewlyCompletedQuarter, type QuarterSummary } from '@/lib/sidebar-stats'
import { strengthToRating } from '@/lib/strength'
import type { AppLeague } from '@/lib/appTypes'
import type { Mentality, Player, ScheduledWeek, Strength, Week, Winner } from '@/lib/types'
import { useState } from 'react'
import { View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { Button, color, Field, Icon, Label, Row, T } from '~/ui'
import { QuarterCelebration } from '~/ui/Celebration'
import { Group, MentalityControl, type Outcome, OutcomePicker, panel, Stepper, StrengthPills, Toggle, ToggleRow } from '~/ui/controls'
import { Dialog } from '~/ui/Dialog'
import { send, sendWithLink } from '~/ui/share'
import { FaceOff } from '~/ui/TeamList'
import { Badge, Divider } from '~/ui/Widget'

interface GuestState { name: string; strength: Strength; goalkeeper: boolean; rosterName: string; add: boolean; error: string | null }
interface Saved {
  teamA: string[]; teamB: string[]; winner: Winner; goalDifference: number; highlights: string[]
  share: () => Promise<void>
  /** Set when this game completed a quarter. */
  quarter: QuarterSummary | null; shareQuarter: () => Promise<void>
  finalGame: FinalGameShare
}

export function ResultSheet({ league, game, onClose }: { league: AppLeague; game: ScheduledWeek; onClose: () => void }) {
  const { players, weeks } = league
  const [step, setStep] = useState<'winner' | 'review' | 'confirm'>('winner')
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [margin, setMargin] = useState(1)
  const [notes, setNotes] = useState('')
  const [guests, setGuests] = useState<GuestState[]>(
    (game.lineupMetadata?.guests ?? []).map((g) => ({ name: g.name, strength: g.strength, goalkeeper: g.goalkeeper ?? false, rosterName: '', add: false, error: null })),
  )
  const [news, setNews] = useState((game.lineupMetadata?.new_players ?? []).map((p) => ({ name: p.name, strength: p.strength, mentality: p.mentality as Mentality })))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<Saved | null>(null)
  const hasReview = guests.length > 0 || news.length > 0
  const dnf = outcome === 'dnf'
  const decided = outcome === 'teamA' || outcome === 'teamB'

  const setGuest = (i: number, patch: Partial<GuestState>) => setGuests(guests.map((g, j) => (j === i ? { ...g, ...patch } : g)))
  const setNew = (i: number, patch: Partial<(typeof news)[number]>) => setNews(news.map((p, j) => (j === i ? { ...p, ...patch } : p)))

  function checkNames() {
    const checked = guests.map((g) => ({ ...g, error: g.add ? validateNameGuestInput(g.rosterName, players.map((p) => p.name)) : null }))
    setGuests(checked)
    if (checked.every((g) => !g.error)) setStep('confirm')
  }

  async function save() {
    if (!outcome) return
    const roster = guests.filter((g) => g.add)
    const renamed = new Map(roster.map((g) => [g.name, g.rosterName.trim()]))
    const teamA = game.teamA.map((n) => renamed.get(n) ?? n)
    const teamB = game.teamB.map((n) => renamed.get(n) ?? n)
    const winner = outcome === 'dnf' ? null : outcome
    const goalDifference = decided ? margin : 0

    const rated = enrichPlayersForRating(players, weeks)
    const resolve = (names: string[]): Player[] => names.map((name) => {
      const known = rated.find((p) => p.name === name)
      if (known) return known
      const guest = guests.find((g) => g.name === name)
      const fresh = news.find((p) => p.name === name)
      return {
        playerId: `review|${name}`, name, played: 0, won: 0, drew: 0, lost: 0, timesTeamA: 0, timesTeamB: 0,
        winRate: 0, qualified: false, points: 0, recentForm: '',
        mentality: fresh?.mentality === 'goalkeeper' || guest?.goalkeeper ? 'goalkeeper' : 'balanced',
        strength: (guest ?? fresh)?.strength ?? 'average',
      }
    })
    const teamARating = dnf ? null : resolveTeamRatingForResult(game.team_a_rating, resolve(game.teamA))
    const teamBRating = dnf ? null : resolveTeamRatingForResult(game.team_b_rating, resolve(game.teamB))

    const week: Week = {
      id: game.id, week: game.week, season: game.season, date: game.date, status: dnf ? 'dnf' : 'played',
      format: game.format ?? undefined, teamA, teamB, winner,
      goal_difference: dnf ? null : goalDifference, team_a_rating: teamARating, team_b_rating: teamBRating,
    }
    const after = weeks.some((w) => w.id === game.id) ? weeks.map((w) => (w.id === game.id ? week : w)) : [...weeks, week]
    const base = { leagueName: league.league.name, leagueSlug: league.league.slug, week: game.week, date: game.date, format: game.format ?? '', teamA, teamB }
    const result = dnf ? null : buildResultShareText({
      ...base, winner, goalDifference, teamARating: teamARating!, teamBRating: teamBRating!,
      players, weeks: after, recordLines: findRecordBreaks(after, week),
    })

    setBusy(true)
    setError(null)
    try {
      await api(`/api/league/${league.league.id}/weeks/${game.id}/result`, 'POST', {
        dnf, winner, notes: notes.trim() || null,
        goalDifference: dnf ? null : goalDifference, teamARating, teamBRating,
        guests: roster.map((g) => ({ oldName: g.name, newName: g.rosterName.trim(), rating: strengthToRating(g.strength), goalkeeper: g.goalkeeper })),
        newPlayers: news.map((p) => ({ name: p.name, rating: strengthToRating(p.strength), mentality: p.mentality, goalkeeper: p.mentality === 'goalkeeper' })),
      })
    } catch (err) {
      setError(errorText(err) === 'name_already_exists' ? `A player named ${roster.map((g) => `"${g.rosterName.trim()}"`).join(' or ')} already exists.` : errorText(err))
      setBusy(false)
      return
    }

    const quarter = findNewlyCompletedQuarter(weeks, after, new Date())
    const finalGame: FinalGameShare = { result: winner ?? 'dnf', goalDifference, teamA, teamB, highlights: result?.highlightLines ?? [] }
    setSaved({
      teamA, teamB, winner, goalDifference, highlights: finalGame.highlights, quarter, finalGame,
      share: () => (result
        ? sendWithLink(result.shareText, league.league.id, { kind: 'result', weekId: game.id })
        : send(buildDnfShareText({ ...base, teamARating: null, teamBRating: null, notes: notes.trim() }))),
      shareQuarter: async () => {
        if (quarter) await sendWithLink(buildQuarterShareText({ leagueName: league.league.name, leagueSlug: league.league.slug, quarter, finalGame }), league.league.id, { kind: 'quarter', year: quarter.year, q: quarter.q })
      },
    })
    setBusy(false)
  }

  const frame = { title: `Result · Week ${game.week}`, meta: game.date, busy, onClose }
  const problem = error ? <T accessibilityLiveRegion="polite" size={12} tone="red">{error}</T> : null

  if (saved?.quarter) {
    return (
      <Dialog {...frame} footer={<Button kind="outline" title="Done" style={{ flex: 1 }} onPress={onClose} />}>
        <View style={{ marginHorizontal: -20, marginVertical: -18 }}>
          <QuarterCelebration quarter={saved.quarter} finalGame={saved.finalGame} onShare={saved.shareQuarter} />
        </View>
      </Dialog>
    )
  }

  if (saved) {
    const { winner } = saved
    return (
      <Dialog {...frame} footer={
        <>
          <Button title="Share result" icon={<Icon name="share-2" size={15} tint={color.skyInk} />} style={{ flex: 1 }} onPress={saved.share} />
          <Button kind="outline" title="Done" onPress={onClose} />
        </>
      }>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Row gap={6}><Icon name="check" size={12} tint={color.lime} stroke={3} /><Label tone="lime">Result saved</Label></Row>
          <T weight="heading" size={20} tone="text" center style={{ letterSpacing: -0.6 }}>
            {!winner ? 'Did not finish' : winner === 'draw' ? 'Draw' : (
              <>
                <T weight="heading" size={20} tone={winner === 'teamA' ? 'skyLight' : 'violetLight'}>{winner === 'teamA' ? 'Team A' : 'Team B'}</T>
                {` won by ${saved.goalDifference} ${saved.goalDifference === 1 ? 'goal' : 'goals'}`}
              </>
            )}
          </T>
        </View>
        <FaceOff teamA={saved.teamA} teamB={saved.teamB} winner={winner} goalkeepers={[]} me={null} />
        {saved.highlights.length > 0 && (
          <View style={[panel, { gap: 6 }]}>
            <Label size={8.5} track={0.16}>Highlights</Label>
            {saved.highlights.map((line) => <T key={line} size={12} tone="text3">{line.trim()}</T>)}
          </View>
        )}
        {notes.trim() ? (
          <View style={[panel, { gap: 6 }]}>
            <Label size={8.5} track={0.16}>Notes</Label>
            <T size={12} tone="muted" style={{ fontStyle: 'italic', lineHeight: 19 }}>{notes.trim()}</T>
          </View>
        ) : null}
      </Dialog>
    )
  }

  if (step === 'review') {
    return (
      <Dialog {...frame} footer={
        <>
          <Button kind="outline" title="Back" onPress={() => setStep('winner')} />
          <Button title="Next" onPress={checkNames} />
        </>
      }>
        <T size={12} tone="muted">How did they actually play?</T>
        {news.map((p, i) => (
          <View key={p.name} style={[panel, { gap: 12 }]}>
            <Row><T weight="bold" size={13} tone="text" style={{ flex: 1 }}>{p.name}</T><Badge kind="sky" size={8.5}>New player</Badge></Row>
            <Group label="Strength"><StrengthPills value={p.strength} onChange={(strength) => setNew(i, { strength })} /></Group>
            <Divider />
            <Group label="Mentality"><MentalityControl value={p.mentality} onChange={(mentality) => setNew(i, { mentality })} /></Group>
          </View>
        ))}
        {guests.map((g, i) => (
          <View key={g.name} style={[panel, { gap: 12 }]}>
            <Row><T weight="bold" size={13} tone="text" style={{ flex: 1 }}>{g.name}</T><Badge size={8.5}>Guest</Badge></Row>
            <Group label="Strength"><StrengthPills value={g.strength} onChange={(strength) => setGuest(i, { strength })} /></Group>
            <Divider />
            <ToggleRow label="Dedicated goalkeeper" hint="Plays in goal all game, every game." value={g.goalkeeper} onChange={(goalkeeper) => setGuest(i, { goalkeeper })} />
            <Row gap={10}>
              <Toggle label={`Add ${g.name} to the roster`} value={g.add} onChange={(add) => setGuest(i, { add, error: null })} />
              <T size={12} tone="text3" style={{ flex: 1 }}><T size={12} weight="medium" tone="text3">Add to the roster</T>: they're joining the league</T>
            </Row>
            {g.add && <Field placeholder="Enter their name…" value={g.rosterName} onChangeText={(rosterName) => setGuest(i, { rosterName, error: null })} maxLength={50} autoCorrect={false} style={{ backgroundColor: color.bg }} />}
            {g.error ? <T size={12} tone="red">{g.error}</T> : null}
          </View>
        ))}
      </Dialog>
    )
  }

  if (step === 'confirm') {
    const line = (key: string, left: React.ReactNode, right: React.ReactNode) => (
      <Row key={key} gap={12} style={[panel, { justifyContent: 'space-between', paddingVertical: 10 }]}>{left}{right}</Row>
    )
    const person = (name: string, note: string) => line(name,
      <T weight="medium" size={12} tone="text" style={{ flexShrink: 1 }}>{name}</T>,
      <Label weight="monoRegular" track={0.12} style={{ flexShrink: 1, textAlign: 'right' }}>{note}</Label>)
    return (
      <Dialog {...frame} footer={
        <>
          <Button kind="outline" title="Back" disabled={busy} onPress={() => setStep('review')} />
          <Button title="Save result" busy={busy} onPress={save} />
        </>
      }>
        <View style={{ gap: 8 }}>
          {line('result', <Label>Result</Label>,
            <T weight="heading" size={12} tone={outcome === 'teamA' ? 'skyLight' : outcome === 'teamB' ? 'violetLight' : 'text3'}>
              {dnf ? 'DNF' : outcome === 'teamA' ? 'Team A' : outcome === 'teamB' ? 'Team B' : 'Draw'}
            </T>)}
          {decided && line('margin', <Label>Margin</Label>, <Label size={9.5} track={0.14} tone="lime">{`+${margin} ${margin === 1 ? 'goal' : 'goals'}`}</Label>)}
          {news.map((p) => person(p.name, `Added to roster · ${p.strength}`))}
          {guests.map((g) => person(g.add ? `${g.name} → ${g.rosterName.trim()}` : g.name, g.add ? `Added to roster · ${g.strength}` : 'Guest only'))}
        </View>
        {problem}
      </Dialog>
    )
  }

  return (
    <Dialog {...frame} footer={
      <>
        <Button kind="outline" title="Cancel" disabled={busy} onPress={onClose} />
        <Button title={hasReview ? 'Next' : 'Confirm Result'} busy={busy} disabled={!outcome} onPress={hasReview ? () => setStep('review') : save} />
      </>
    }>
      <Group label="Who won?"><OutcomePicker dnf value={outcome} onChange={(v) => { setOutcome(v); setMargin(1) }} /></Group>
      {decided && (
        <Row gap={12} style={[panel, { justifyContent: 'space-between' }]}>
          <View style={{ flex: 1, gap: 3 }}>
            <T weight="bold" size={12} tone="text">Margin of victory</T>
            <Label weight="monoRegular" size={8.5} track={0.12}>{`Goals ${outcome === 'teamA' ? 'Team A' : 'Team B'} won by`}</Label>
          </View>
          <Stepper label="margin" value={margin} onChange={setMargin} />
        </Row>
      )}
      <Field accessibilityLabel="Notes" placeholder="Optional notes (e.g. +3 goals, injuries…)" value={notes} onChangeText={setNotes} multiline style={{ minHeight: 64 }} />
      {problem}
    </Dialog>
  )
}
