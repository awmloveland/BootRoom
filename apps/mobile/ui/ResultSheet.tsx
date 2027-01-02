// Enter how the scheduled game went, a step at a time, then share it. The same
// request, rating rules and share text as the website's ResultModal.
import type { AppLeagueMoney } from '@/lib/appTypes'
import { DEFAULT_FEE_PER_PLAYER, formatMoney, weekPayers } from '@/lib/fees'
import { validateNameGuestInput } from '@/lib/guestName'
import { enrichPlayersForRating, resolveTeamRatingForResult } from '@/lib/rating'
import { findRecordBreaks } from '@/lib/records'
import { buildDnfShareText, buildQuarterShareText, buildResultShareText, computeResultHighlights } from '@/lib/shareText'
import { findNewlyCompletedQuarter, type QuarterSummary } from '@/lib/sidebar-stats'
import { compareStandings, computeStandings, getMarginBarWidth } from '@/lib/standings'
import { strengthToRating } from '@/lib/strength'
import type { Mentality, Player, ScheduledWeek, Strength, Week } from '@/lib/types'
import { router } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Alert, Keyboard, Pressable, StyleSheet, View } from 'react-native'
import { api, saveFailed } from '~/lib/api'
import type { LeagueView } from '~/providers/LeagueProvider'
import { alpha, Button, Choice, color, Field, H, Icon, Label, ListRow, Notice, Num, Panel, radius, Row, shortName, T } from '~/ui'
import { FullTime, type Fact } from '~/ui/FullTime'
import { ByHowMany, ExactMargin, marginOf, type Outcome, outcomeTitle, outcomeTone, WhoWon } from '~/ui/Outcome'
import type { ScrollHandle } from '~/ui/Page'
import { FullScreen } from '~/ui/Sheet'
import { send, sendWithLink } from '~/ui/share'
import { StepPage } from '~/ui/StepPage'
import { MentalityChoice, STRENGTHS } from '~/ui/TeamBuilder'
import { TeamLines } from '~/ui/TeamList'
import { SplitBar } from '~/ui/Widget'

interface Newcomer { name: string; strength: Strength; mentality: Mentality }
/** A guest stays for the week only until they are given a name, which adds them to the players. */
interface GuestState extends Newcomer { host: string; rosterName: string | null }

/** Where the flow is. `player` and `guest` hold which one. */
type Side = 'teamA' | 'teamB'
type At = { page: 'who' | 'check' } | { page: 'by' | 'exact'; side: Side } | { page: 'player' | 'guest' | 'guestPlay'; index: number }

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
function factsOf(before: Week[], after: Week[], week: Week, players: Player[], fee: number | null, clinched: QuarterSummary | null): Fact[] {
  const facts: Fact[] = []
  const quarter = Math.floor('JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(week.date.slice(3, 6)) / 9) + 1
  const leader = week.status === 'played' ? leaderAfter(after, week) : null
  if (clinched?.champion) {
    const points = clinched.entries?.[0]?.points
    facts.push({ icon: 'trophy', tint: color.lime, title: `${clinched.champion.split(' ')[0]} is the Q${clinched.q} champion`, detail: points ? `Won it with ${points} points` : 'The quarter is decided' })
  } else if (leader) {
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
  const me = league.claim.playerName
  // What was guessed before the game, ready to change now everyone has seen them play.
  const [guests, setGuests] = useState<GuestState[]>(() => (game.lineupMetadata?.guests ?? []).map((g) => (
    { name: g.name, host: g.associatedPlayer, strength: g.strength, mentality: g.goalkeeper ? 'goalkeeper' : 'balanced', rosterName: null })))
  const [news, setNews] = useState<Newcomer[]>(() => (game.lineupMetadata?.new_players ?? []).map((p) => ({ name: p.name, strength: p.strength, mentality: p.mentality })))
  const [at, setAt] = useState<At>({ page: 'who' })
  /** Reached the last step, so the earlier ones only go back to it. */
  const [checked, setChecked] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [margin, setMargin] = useState(0)
  const [exact, setExact] = useState('')
  const [typedName, setTypedName] = useState('')
  const [draft, setDraft] = useState<Pick<Newcomer, 'strength' | 'mentality'>>({ strength: 'average', mentality: 'balanced' })
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<{ week: Week; facts: Fact[]; share: () => Promise<void>; quarter: number | null; wrap: string | null } | null>(null)
  const [fee, setFee] = useState<number | null>(null)

  // The note is the last thing on its page, where the keyboard would cover it.
  const scroll = useRef<ScrollHandle>(null)
  const checking = at.page === 'check'
  useEffect(() => {
    if (!checking) return
    const shown = Keyboard.addListener('keyboardDidShow', () => scroll.current?.scrollToEnd({ animated: true }))
    return () => shown.remove()
  }, [checking])

  // Only for a line on the full time page, so a failure just leaves it out.
  useEffect(() => {
    api<AppLeagueMoney>(`/api/app/league/${encodeURIComponent(league.league.slug)}/money`)
      .then((m) => setFee(m.fees[game.id] ?? m.defaultFee ?? DEFAULT_FEE_PER_PLAYER)).catch(() => {})
  }, [league.league.slug, game.id])

  async function save() {
    if (!outcome) return
    const kept = guests.flatMap((g) => (g.rosterName ? [{ ...g, rosterName: g.rosterName }] : []))
    const renamed = new Map(kept.map((g) => [g.name, g.rosterName]))
    const teamA = game.teamA.map((n) => renamed.get(n) ?? n)
    const teamB = game.teamB.map((n) => renamed.get(n) ?? n)
    const dnf = outcome === 'dnf'
    const winner = dnf ? null : outcome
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
        mentality: (guest ?? fresh)?.mentality === 'goalkeeper' ? 'goalkeeper' : 'balanced',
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
        guests: kept.map((g) => ({ oldName: g.name, newName: g.rosterName, rating: strengthToRating(g.strength), goalkeeper: g.mentality === 'goalkeeper' })),
        newPlayers: news.map((p) => ({ name: p.name, rating: strengthToRating(p.strength), mentality: p.mentality, goalkeeper: p.mentality === 'goalkeeper' })),
      })
    } catch (err) {
      const problem = saveFailed(err)
      setError(problem === 'name_already_exists' ? 'A player with that name already exists.' : problem)
      setBusy(false)
      return
    }

    // Saving a result adds a kept guest as balanced, so anything else is set straight after.
    const missed: string[] = []
    for (const g of kept.filter((x) => x.mentality !== 'balanced')) {
      await api(`/api/league/${league.league.id}/players/${encodeURIComponent(g.rosterName)}`, 'PATCH', { mentality: g.mentality }).catch(() => missed.push(g.rosterName))
    }
    if (missed.length) Alert.alert('The result is saved', `${missed.join(' and ')} joined your players as balanced. Change how they play from their page.`)

    const clinched = findNewlyCompletedQuarter(before, after, new Date())
    setSaved({
      week,
      facts: factsOf(before, after, week, players, fee, clinched),
      share: () => (result
        ? sendWithLink(result.shareText, league.league.id, { kind: 'result', weekId: game.id })
        : send(buildDnfShareText({ ...base, teamARating: null, teamBRating: null, notes: notes.trim() }))),
      quarter: clinched?.q ?? null,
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

  function go(next: At) {
    setError(null)
    if (next.page === 'check') setChecked(true)
    setAt(next)
  }
  const check = () => go({ page: 'check' })

  // The side and its margin are only kept together, so leaving halfway changes nothing.
  const side = at.page === 'by' || at.page === 'exact' ? at.side : outcome === 'teamA' || outcome === 'teamB' ? outcome : null
  const won = side !== null
  // Until someone has won or not, the margin is counted in.
  const first = won || !outcome ? 3 : 2
  const total = first + news.length
  const afterResult = () => (checked || news.length === 0 ? check() : go({ page: 'player', index: 0 }))

  function pick(next: Outcome) {
    if (next === 'teamA' || next === 'teamB') return go({ page: 'by', side: next })
    setOutcome(next)
    setMargin(0)
    afterResult()
  }
  function by(n: number) {
    setOutcome(side)
    setMargin(n)
    afterResult()
  }

  const beforePlayers = (): At => (side ? { page: 'by', side } : { page: 'who' })

  function back() {
    if (busy) return
    if (saved) return finish()
    if (at.page === 'who') return checked ? check() : onClose()
    if (at.page === 'by') return go({ page: 'who' })
    if (at.page === 'exact') return go({ page: 'by', side: at.side })
    if (at.page === 'guest') return check()
    if (at.page === 'guestPlay') return go({ page: 'guest', index: at.index })
    if (at.page === 'player') return checked ? check() : at.index > 0 ? go({ page: 'player', index: at.index - 1 }) : go(beforePlayers())
    // From the last step, back through the ones before it.
    setChecked(false)
    go(news.length ? { page: 'player', index: news.length - 1 } : beforePlayers())
  }

  const week = `Week ${game.week}`
  const howTheyPlay = (value: Pick<Newcomer, 'strength' | 'mentality'>, set: (patch: Partial<Newcomer>) => void) => (
    <>
      <Choice label="Strength" options={STRENGTHS} value={value.strength} onChange={(strength) => set({ strength })} />
      <MentalityChoice value={value.mentality} onChange={(mentality) => set({ mentality })} />
    </>
  )

  function page() {
    if (at.page === 'who') {
      return (
        <StepPage key="who" title="Who won?" kind={week} at={1} of={total} close={!checked} back={back}>
          <WhoWon teamA={game.teamA} teamB={game.teamB} me={me} onPick={pick} />
        </StepPage>
      )
    }
    if (at.page === 'by') {
      return (
        <StepPage key="by" title="By how many?" kind={week} at={2} of={total} back={back}>
          <ByHowMany outcome={at.side} onPick={by} onMore={() => { setExact(margin > 9 ? String(margin) : ''); go({ page: 'exact', side: at.side }) }} />
        </StepPage>
      )
    }
    if (at.page === 'exact') {
      return (
        <StepPage key="exact" title="By how many?" kind={week} at={2} of={total} back={back} button={{ title: 'Next', disabled: !exact, onPress: () => by(marginOf(exact)) }}>
          <ExactMargin outcome={at.side} value={exact} onChange={setExact} />
        </StepPage>
      )
    }
    if (at.page === 'player') {
      const { index } = at
      const p = news[index]
      const more = !checked && index < news.length - 1
      return (
        <StepPage key={`player${index}`} title={`How did ${shortName(p.name)} play?`} kind={week} at={first + index} of={total} back={back}
          button={{ title: checked ? 'Done' : 'Next', onPress: () => (more ? go({ page: 'player', index: index + 1 }) : check()) }}>
          {howTheyPlay(p, (patch) => setNews(news.map((x, i) => (i === index ? { ...x, ...patch } : x))))}
        </StepPage>
      )
    }
    if (at.page === 'guest' || at.page === 'guestPlay') {
      const { index } = at
      const g = guests[index]
      // Two guests of the same person are told apart by their +1 and +2.
      const kind = guests.filter((x) => x.host === g.host).length > 1 ? g.name : 'Adding a guest'
      const name = typedName.trim()
      if (at.page === 'guest') {
        const next = () => {
          const others = guests.flatMap((x, i) => (i !== index && x.rosterName ? [x.rosterName] : []))
          const invalid = validateNameGuestInput(name, [...players.map((p) => p.name), ...news.map((p) => p.name), ...others])
          if (invalid) setError(invalid)
          else go({ page: 'guestPlay', index })
        }
        return (
          <StepPage key="guest" title={`What’s ${shortName(g.host)}’s guest called?`} kind={kind} at={1} of={2} back={back} button={{ title: 'Next', disabled: !name, onPress: next }}>
            <View style={{ gap: 10 }}>
              <Field accessibilityLabel="Their name" placeholder="Full name" value={typedName} onChangeText={(text) => { setTypedName(text); setError(null) }} maxLength={50} autoFocus autoCapitalize="words" autoCorrect={false} returnKeyType="next" submitBehavior="submit" onSubmitEditing={next} />
              <Notice tone="redLight">{error}</Notice>
            </View>
          </StepPage>
        )
      }
      return (
        <StepPage key="guestPlay" title={`How did ${shortName(name)} play?`} kind={kind} at={2} of={2} back={back}
          button={{ title: 'Add to players', onPress: () => { setGuests(guests.map((x, i) => (i === index ? { ...x, ...draft, rosterName: name } : x))); check() } }}>
          {howTheyPlay(draft, (patch) => setDraft({ ...draft, ...patch }))}
        </StepPage>
      )
    }

    const named = (team: string[]) => team.map((n) => guests.find((g) => g.name === n)?.rosterName ?? n)
    const width = outcome && outcome !== 'dnf' ? getMarginBarWidth(outcome, won ? margin : 0) : 0
    return (
      <StepPage key="check" scrollRef={scroll} title="Check and save" kind={week} at={total} of={total} back={back} error={error} button={{ title: 'Save result', busy, onPress: save }}>
        <View style={s.result}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>Result</Label>
            <Link title="Change" label="Change the result" disabled={busy} onPress={() => go({ page: 'who' })} />
          </Row>
          <Row style={{ justifyContent: 'space-between', minHeight: 36 }}>
            <H size={24} tone={outcomeTone(outcome!)} style={{ flexShrink: 1 }}>{outcomeTitle(outcome!)}</H>
            {won && <Num size={30} tone="lime">{`+${margin}`}</Num>}
          </Row>
          {width > 0 && <View style={{ marginTop: 8 }}><SplitBar parts={[{ value: width, tint: color.sky }, { value: 100 - width, tint: color.violet }]} /></View>}
          <View style={{ marginTop: 6, marginBottom: -8 }}><TeamLines teamA={named(game.teamA)} teamB={named(game.teamB)} me={me} /></View>
        </View>
        {news.length + guests.length > 0 && (
          <View style={{ gap: 9 }}>
            <Label size={11} style={{ marginLeft: 2 }}>New this week</Label>
            <Panel>
              {news.map((p, index) => (
                <ListRow key={p.name} line={index > 0} minHeight={68} title={p.name} sub={describe(p)}
                  right={<Link title="Edit" label={`Edit how ${p.name} played`} disabled={busy} onPress={() => go({ page: 'player', index })} />} />
              ))}
              {guests.map((g, index) => (
                <ListRow key={g.name} line={index + news.length > 0} minHeight={68} title={g.rosterName ?? g.name} sub={g.rosterName ? 'Joins your players' : 'Guest, this week only'}
                  right={g.rosterName ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`Keep ${g.rosterName} as a guest`} disabled={busy} hitSlop={10} onPress={() => setGuests(guests.map((x, i) => (i === index ? { ...x, rosterName: null } : x)))} style={s.cross}>
                      <Icon name="x" size={14} tint="#fff" stroke={2.6} />
                    </Pressable>
                  ) : (
                    <Button small kind="outline" title="Add to players" label={`Add ${g.name} to players`} disabled={busy} onPress={() => { setTypedName(''); setDraft({ strength: g.strength, mentality: g.mentality }); go({ page: 'guest', index }) }} />
                  )} />
              ))}
            </Panel>
          </View>
        )}
        <Field label="Note (optional)" value={notes} onChangeText={setNotes} maxLength={1000} multiline style={{ minHeight: 52 }} placeholder={outcome === 'dnf' ? 'What happened?' : 'Anything worth remembering?'} />
      </StepPage>
    )
  }

  return (
    <FullScreen onClose={back}>
      {saved
        ? <FullTime week={saved.week} facts={saved.facts} quarter={saved.quarter} onShare={saved.share} onShareChampion={saved.wrap ? () => send(saved.wrap!) : undefined} onClose={finish} />
        : page()}
    </FullScreen>
  )
}

/** 'Attacking, above avg' */
const describe = (p: Newcomer) => `${p.mentality === 'goalkeeper' ? 'Dedicated goalkeeper' : p.mentality[0].toUpperCase() + p.mentality.slice(1)}, ${STRENGTHS.find((o) => o.value === p.strength)!.label.toLowerCase()}`

function Link({ title, label, disabled, onPress }: { title: string; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} hitSlop={14} onPress={onPress} style={({ pressed }) => (pressed || disabled) && { opacity: 0.5 }}>
      <T weight="medium" size={15} tone="sky">{title}</T>
    </Pressable>
  )
}

const s = StyleSheet.create({
  result: { padding: 16, borderWidth: 1, borderColor: color.borderActive, borderRadius: radius.card, backgroundColor: color.surface3 },
  cross: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha('#ffffff', 12) },
})
