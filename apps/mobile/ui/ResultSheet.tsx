// Record how the scheduled game went, then share it. The same request, rating
// rules and share text as the website's ResultModal.
import type { AppLeagueMoney } from '@/lib/appTypes'
import { DEFAULT_FEE_PER_PLAYER, formatMoney, weekPayers } from '@/lib/fees'
import { validateNameGuestInput } from '@/lib/guestName'
import { enrichPlayersForRating, resolveTeamRatingForResult } from '@/lib/rating'
import { findRecordBreaks } from '@/lib/records'
import { buildDnfShareText, buildQuarterShareText, buildResultShareText, computeResultHighlights } from '@/lib/shareText'
import { findNewlyCompletedQuarter } from '@/lib/sidebar-stats'
import { compareStandings, computeStandings } from '@/lib/standings'
import { strengthToRating } from '@/lib/strength'
import type { Mentality, Player, ScheduledWeek, Strength, Week, Winner } from '@/lib/types'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import type { LeagueView } from '~/providers/LeagueProvider'
import { Button, Choice, color, Field, H, Icon, Label, Notice, Num, Panel, Row, T } from '~/ui'
import { FullTime, type Fact } from '~/ui/FullTime'
import { Sheet } from '~/ui/Sheet'
import { send, sendWithLink } from '~/ui/share'
import { MENTALITIES, STRENGTHS } from '~/ui/TeamBuilder'

type Outcome = NonNullable<Winner> | 'dnf'
interface GuestState { name: string; strength: Strength; goalkeeper: boolean; rosterName: string; add: boolean }

const inQuarterOf = (week: Week) => {
  const key = (date: string) => `${date.slice(-4)}-${Math.floor('JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(date.slice(3, 6)) / 9)}`
  return (w: Week) => key(w.date) === key(week.date)
}

/** Alone at the top of the week's quarter, and by how much. */
function leaderAfter(weeks: Week[], week: Week) {
  const [first, second] = computeStandings(weeks.filter(inQuarterOf(week)))
  if (!first || first.played === 0 || (second && compareStandings(first, second) === 0)) return null
  return { ...first, second }
}

const STREAK = ['', '', '', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

/** Up to three things worth knowing: the table, a run or milestone, and the money. */
function factsOf(before: Week[], after: Week[], week: Week, players: Player[], fee: number | null): Fact[] {
  const facts: Fact[] = []
  const quarter = Math.floor('JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(week.date.slice(3, 6)) / 9) + 1
  const leader = week.status === 'played' ? leaderAfter(after, week) : null
  if (leader) {
    const clear = leader.second ? leader.points - leader.second.points : 0
    const first = leader.name.split(' ')[0]
    facts.push({
      icon: 'trophy', tint: color.lime,
      title: leaderAfter(before, week)?.name === leader.name ? `${first} stays top of the Q${quarter} table` : `${first} goes top of the Q${quarter} table`,
      detail: `${leader.points} points, ${clear > 0 && leader.second ? `${clear} clear of ${leader.second.name.split(' ')[0]}` : 'ahead on goal difference'}`,
    })
  }
  if (week.winner) {
    const item = computeResultHighlights({
      date: week.date, teamA: week.teamA, teamB: week.teamB, winner: week.winner,
      teamARating: week.team_a_rating ?? 0, teamBRating: week.team_b_rating ?? 0, players, weeks: after,
    }).items[0]
    if (item?.kind === 'win_streak') facts.push({ icon: 'trending-up', tint: color.skyLight, title: `${STREAK[item.count] ?? item.count} wins in a row for ${item.player.split(' ')[0]}`, detail: 'The run goes on' })
    if (item?.kind === 'unbeaten_ended') facts.push({ icon: 'trending-up', tint: color.skyLight, title: `${item.player.split(' ')[0]}’s unbeaten run is over`, detail: `It lasted ${item.count} games` })
    if (item?.kind === 'upset') facts.push({ icon: 'trending-up', tint: color.skyLight, title: 'An upset', detail: `${item.strongerTeam} were stronger on paper` })
    if (item?.kind === 'milestone') facts.push({ icon: 'award', tint: color.skyLight, title: `${item.games} games for ${item.player.split(' ')[0]}`, detail: 'A milestone reached' })
  }
  const payers = weekPayers(week).length
  if (fee && payers) facts.push({ icon: 'wallet', tint: color.skyLight, title: `${formatMoney(fee * payers)} to collect`, detail: `${formatMoney(fee)} each from ${payers} players` })
  return facts
}

export function ResultSheet({ league, game, onClose }: { league: LeagueView; game: ScheduledWeek; onClose: () => void }) {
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
  const [saved, setSaved] = useState<{ week: Week; facts: Fact[]; share: () => Promise<void>; wrap: string | null } | null>(null)
  const [fee, setFee] = useState<number | null>(null)

  // Only for a line on the full time page, so a failure just leaves it out.
  useEffect(() => {
    api<AppLeagueMoney>(`/api/app/league/${encodeURIComponent(league.league.slug)}/money`)
      .then((m) => setFee(m.fees[game.id] ?? m.defaultFee ?? DEFAULT_FEE_PER_PLAYER)).catch(() => {})
  }, [league.league.slug, game.id])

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
      format: game.format ?? undefined, teamA, teamB, winner, lineupMetadata: game.lineupMetadata ?? undefined,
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
      week,
      facts: factsOf(before, after, week, players, fee),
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
    league.reload()
  }

  function finish() {
    onClose()
    router.navigate(`/${league.league.slug}/overview`)
  }

  const won = outcome === 'teamA' || outcome === 'teamB'
  return (
    <Sheet
      title="Who won?"
      left={null}
      meta={<Label size={11}>{`Week ${game.week}`}</Label>}
      onClose={saved ? finish : onClose}
      cover={saved && <FullTime week={saved.week} facts={saved.facts} onShare={saved.share} onShareChampion={saved.wrap ? () => send(saved.wrap!) : undefined} onClose={finish} />}
    >
      <Choice columns={2} height={66} value={outcome} onChange={setOutcome}
        options={[{ value: 'teamA', label: 'Team A' }, { value: 'teamB', label: 'Team B' }, { value: 'draw', label: 'Draw' }, { value: 'dnf', label: 'Didn’t finish' }]} />
      {won && (
        <Row gap={10} style={{ paddingHorizontal: 4, paddingVertical: 4 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <H header={false}>Winning margin</H>
            <T size={14} tone="muted">We don’t keep the score</T>
          </View>
          <Step icon="minus" label="One fewer" disabled={margin <= 1} onPress={() => setMargin(margin - 1)} />
          <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`Won by ${margin}`} style={{ minWidth: 42, alignItems: 'center' }}><Num size={34}>{margin}</Num></View>
          <Step icon="plus" label="One more" disabled={margin >= 20} onPress={() => setMargin(margin + 1)} />
        </Row>
      )}
      <Field label="Note (optional)" value={notes} onChangeText={setNotes} placeholder="What happened?" />
      {guests.map((g, i) => {
        const set = (patch: Partial<GuestState>) => setGuests(guests.map((x, j) => (j === i ? { ...x, ...patch } : x)))
        return (
          <Panel key={g.name} title={g.name} right="Guest">
            <View style={s.extra}>
              <Choice options={[{ value: 'no', label: 'Just this week' }, { value: 'yes', label: 'Add to players' }]} value={g.add ? 'yes' : 'no'} onChange={(v) => set({ add: v === 'yes' })} />
              {g.add && (
                <>
                  <Field label="Their name" value={g.rosterName} onChangeText={(rosterName) => set({ rosterName })} maxLength={50} />
                  <Choice label="Strength" options={STRENGTHS} value={g.strength} onChange={(strength) => set({ strength })} />
                </>
              )}
            </View>
          </Panel>
        )
      })}
      {news.map((p, i) => {
        const set = (patch: Partial<typeof p>) => setNews(news.map((x, j) => (j === i ? { ...x, ...patch } : x)))
        return (
          <Panel key={p.name} title={p.name} right="New player">
            <View style={s.extra}>
              <Choice label="Plays best" options={MENTALITIES} value={p.mentality} onChange={(mentality) => set({ mentality })} />
              <Choice label="Strength" options={STRENGTHS} value={p.strength} onChange={(strength) => set({ strength })} />
            </View>
          </Panel>
        )
      })}
      <Button title="Save result" busy={busy} disabled={!outcome} onPress={save} />
      <Notice tone="redLight">{error}</Notice>
    </Sheet>
  )
}

function Step({ icon, label, disabled, onPress }: { icon: 'minus' | 'plus'; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.step, (disabled || pressed) && { opacity: 0.45 }]}>
      <Icon name={icon} size={20} tint="#fff" stroke={2.2} />
    </Pressable>
  )
}

const s = StyleSheet.create({
  extra: { padding: 16, gap: 14 },
  step: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
})
