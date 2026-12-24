// Record how the scheduled game went, then share it. The same request, rating
// rules and share text as the website's ResultModal.
import { validateNameGuestInput } from '@/lib/guestName'
import { enrichPlayersForRating, resolveTeamRatingForResult } from '@/lib/rating'
import { findRecordBreaks } from '@/lib/records'
import { buildDnfShareText, buildQuarterShareText, buildResultShareText } from '@/lib/shareText'
import { findNewlyCompletedQuarter } from '@/lib/sidebar-stats'
import { strengthToRating } from '@/lib/strength'
import type { AppLeague } from '@/lib/appTypes'
import type { Mentality, Player, ScheduledWeek, Strength, Week, Winner } from '@/lib/types'
import { useState } from 'react'
import { api, errorText } from '~/lib/api'
import { Button, Card, Chips, Field, Label, Notice, Row, Sheet, T } from '~/ui'
import { send, sendWithLink } from '~/ui/share'
import { MENTALITIES, STRENGTHS } from '~/ui/TeamBuilder'

type Outcome = NonNullable<Winner> | 'dnf'
interface GuestState { name: string; strength: Strength; goalkeeper: boolean; rosterName: string; add: boolean }

export function ResultSheet({ league, game, onClose }: { league: AppLeague; game: ScheduledWeek; onClose: () => void }) {
  const { players, weeks } = league
  const [outcome, setOutcome] = useState<Outcome | ''>('')
  const [margin, setMargin] = useState(1)
  const [notes, setNotes] = useState('')
  const [guests, setGuests] = useState<GuestState[]>(
    (game.lineupMetadata?.guests ?? []).map((g) => ({ name: g.name, strength: g.strength, goalkeeper: g.goalkeeper ?? false, rosterName: '', add: false })),
  )
  const [news, setNews] = useState((game.lineupMetadata?.new_players ?? []).map((p) => ({ name: p.name, strength: p.strength, mentality: p.mentality as Mentality })))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<{ share: () => Promise<void>; wrap: string | null } | null>(null)

  async function save() {
    const roster = guests.filter((g) => g.add)
    for (const g of roster) {
      const invalid = validateNameGuestInput(g.rosterName.trim(), players.map((p) => p.name))
      if (invalid) return setError(invalid)
    }
    const renamed = new Map(roster.map((g) => [g.name, g.rosterName.trim()]))
    const teamA = game.teamA.map((n) => renamed.get(n) ?? n)
    const teamB = game.teamB.map((n) => renamed.get(n) ?? n)
    const dnf = outcome === 'dnf'
    const winner = dnf ? null : (outcome as NonNullable<Winner>)
    const goalDifference = winner === 'draw' ? 0 : margin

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
    const before = weeks
    const after = before.some((w) => w.id === game.id) ? before.map((w) => (w.id === game.id ? week : w)) : [...before, week]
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
      setError(errorText(err) === 'name_already_exists' ? 'A player with that name already exists.' : errorText(err))
      setBusy(false)
      return
    }

    const clinched = findNewlyCompletedQuarter(before, after, new Date())
    setSaved({
      share: () => (result
        ? sendWithLink(result.shareText, league.league.id, { kind: 'result', weekId: game.id })
        : send(buildDnfShareText({ ...base, teamARating: null, teamBRating: null, notes: notes.trim() }))),
      wrap: clinched && buildQuarterShareText({
        leagueName: league.league.name,
        leagueSlug: league.league.slug,
        quarter: clinched,
        finalGame: { result: winner ?? 'dnf', goalDifference: dnf ? 0 : goalDifference, teamA, teamB, highlights: result?.highlightLines ?? [] },
      }),
    })
    setBusy(false)
  }

  return (
    <Sheet visible title={`Week ${game.week} result`} onClose={onClose}>
      {saved ? (
        <>
          <T weight="bold" tone="lime" center>Result saved.</T>
          {saved.wrap && <Card><T weight="bold">That result wraps up the quarter.</T><Button title="Share the champion" onPress={() => send(saved.wrap!)} /></Card>}
          <Button title="Share result" onPress={saved.share} />
          <Button kind="outline" title="Done" onPress={onClose} />
        </>
      ) : (
        <>
          <Label>Who won?</Label>
          <Chips options={[{ value: 'teamA', label: 'Team A' }, { value: 'draw', label: 'Draw' }, { value: 'teamB', label: 'Team B' }, { value: 'dnf', label: 'Did not finish' }]} value={outcome} onChange={setOutcome} />
          {(outcome === 'teamA' || outcome === 'teamB') && (
            <Row>
              <T style={{ flex: 1 }}>Winning margin</T>
              <Button small kind="outline" title="−" disabled={margin <= 1} onPress={() => setMargin(margin - 1)} />
              <T weight="mono" size={20}>{String(margin)}</T>
              <Button small kind="outline" title="+" disabled={margin >= 20} onPress={() => setMargin(margin + 1)} />
            </Row>
          )}
          <Field label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
          {guests.map((g, i) => {
            const set = (patch: Partial<GuestState>) => setGuests(guests.map((x, j) => (j === i ? { ...x, ...patch } : x)))
            return (
              <Card key={g.name}>
                <T weight="bold">{g.name}</T>
                <Chips options={[{ value: 'no', label: 'Keep as guest' }, { value: 'yes', label: 'Add to roster' }]} value={g.add ? 'yes' : 'no'} onChange={(v) => set({ add: v === 'yes' })} />
                {g.add && (
                  <>
                    <Field label="Player name" value={g.rosterName} onChangeText={(rosterName) => set({ rosterName })} maxLength={50} />
                    <Chips options={STRENGTHS} value={g.strength} onChange={(strength) => set({ strength })} />
                  </>
                )}
              </Card>
            )
          })}
          {news.map((p, i) => {
            const set = (patch: Partial<typeof p>) => setNews(news.map((x, j) => (j === i ? { ...x, ...patch } : x)))
            return (
              <Card key={p.name}>
                <T weight="bold">{`${p.name} · joins the roster`}</T>
                <Chips options={MENTALITIES} value={p.mentality} onChange={(mentality) => set({ mentality })} />
                <Chips options={STRENGTHS} value={p.strength} onChange={(strength) => set({ strength })} />
              </Card>
            )
          })}
          <Button title="Save result" busy={busy} disabled={!outcome} onPress={save} />
          <Notice tone="red">{error}</Notice>
        </>
      )}
    </Sheet>
  )
}
