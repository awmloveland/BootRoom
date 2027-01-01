// The free team picker: paste a list, get two even teams
// (components/team-picker/TeamPicker.tsx). Nothing leaves the phone, and no
// account is needed.
import { autoPick } from '@/lib/autoPick'
import { parsePickerList } from '@/lib/playerUtils'
import { ewptScore, manAdvantage, winCopy, winProbability } from '@/lib/rating'
import { buildPickerShareText } from '@/lib/shareText'
import type { Player, Strength } from '@/lib/types'
import { router } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import { Keyboard, Pressable, StyleSheet, View } from 'react-native'
import { saveDraft, SQUAD_KEY, type Squad, useDraft } from '~/lib/useDraft'
import { alpha, Button, color, Field, Label, radius, Row, Screen, type ScrollHandle, T } from '~/ui'
import { StrengthPills } from '~/ui/controls'
import { send } from '~/ui/share'
import { SkyCta } from '~/ui/Widget'

const MIN_PLAYERS = 4
const MAX_PLAYERS = 30

interface Mark { strength?: Strength; goalkeeper?: boolean }
interface PickerDraft {
  text: string
  /** What was marked by hand, by lowercased name, so editing the list keeps it. */
  marks: Record<string, Mark>
}

const EMPTY: PickerDraft = { text: '', marks: {} }
const keyOf = (name: string) => name.toLowerCase()

/** The same repeatable random source as the website, so both make the same split. */
function steadyRandom() {
  let seed = 7
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

/** A name from the list as the team builder rates a player it has never seen. */
function toPlayer(name: string, strength: Strength, goalkeeper: boolean): Player {
  return {
    playerId: `picker|${keyOf(name)}`, name,
    played: 0, won: 0, drew: 0, lost: 0, timesTeamA: 0, timesTeamB: 0, winRate: 0, qualified: false, points: 0, recentForm: '',
    mentality: goalkeeper ? 'goalkeeper' : 'balanced', strength,
  }
}

/** The line under the teams, and whether it is good news. `best`: this is the most level split there is. */
function verdict(teamA: Player[], teamB: Player[], best: boolean): { text: string; even: boolean } {
  if (![...teamA, ...teamB].some((p) => p.strength !== 'average')) {
    return teamA.length === teamB.length
      ? { text: 'Even numbers. Mark who is stronger for fairer teams', even: false }
      : { text: `Team ${teamA.length > teamB.length ? 'A' : 'B'} has the extra player. Mark who is stronger to balance it`, even: false }
  }
  const { text, team } = winCopy(winProbability(ewptScore(teamA), ewptScore(teamB), manAdvantage(teamA.length, teamB.length)))
  if (team === 'even') return { text: 'Even on paper', even: true }
  return best ? { text: 'As even as these players get', even: true } : { text, even: false }
}

export default function TeamPicker() {
  const [draft, setDraft] = useDraft('draft:picker', EMPTY)
  const [showTeams, setShowTeams] = useState(false)
  const [suggestion, setSuggestion] = useState(0)
  const [swapped, setSwapped] = useState<{ a: string[]; b: string[] } | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const scroll = useRef<ScrollHandle>(null)

  const players = useMemo(() => parsePickerList(draft.text).map((p) => {
    const mark = draft.marks[keyOf(p.name)]
    return toPlayer(p.name, mark?.strength ?? 'average', mark?.goalkeeper ?? p.goalkeeper)
  }), [draft])
  const count = players.length
  const ready = count >= MIN_PLAYERS && count <= MAX_PLAYERS
  const { suggestions, bestDiff } = useMemo(
    () => (showTeams && ready ? autoPick(players, undefined, undefined, steadyRandom()) : { suggestions: [], bestDiff: 0 }),
    [showTeams, ready, players],
  )

  function resetTeams() {
    setSuggestion(0)
    setSwapped(null)
    setPicked(null)
  }

  function mark(name: string, change: Mark) {
    setDraft({ ...draft, marks: { ...draft.marks, [keyOf(name)]: { ...draft.marks[keyOf(name)], ...change } } })
    resetTeams()
  }

  function show(teams: boolean) {
    // Android leaves it open when the names box goes away.
    Keyboard.dismiss()
    setShowTeams(teams)
    scroll.current?.scrollTo({ y: 0, animated: false })
  }

  if (!showTeams || suggestions.length === 0) {
    return (
      <Screen scrollRef={scroll}>
        <View style={{ alignItems: 'center', gap: 14, paddingVertical: 16 }}>
          <Label size={11} tone="lime">Free · No sign-up</Label>
          <T accessibilityRole="header" weight="heading" tone="text" size={38} center style={{ letterSpacing: -1.3, lineHeight: 40 }}>5-a-side team picker</T>
          <T size={17} tone="muted" center style={{ lineHeight: 27 }}>Paste in who is playing and get two even teams. Works for 6 and 7-a-side too.</T>
        </View>
        <View style={s.card}>
          <Row style={[s.band, { justifyContent: 'space-between' }]}>
            <Label size={11} track={0.14} tone="text3">Who is playing?</Label>
            {draft.text ? <Pressable accessibilityRole="button" hitSlop={12} onPress={() => setDraft(EMPTY)}><T weight="medium" tone="muted">Clear</T></Pressable> : null}
          </Row>
          <View style={{ padding: 16, gap: 12 }}>
            <Field accessibilityLabel="Who is playing?" value={draft.text} onChangeText={(text) => setDraft({ ...draft, text })} multiline autoCorrect={false}
              placeholder={'1. Alex\n2. Sam (GK)\n3. Jordan\n4. Priya'} style={{ minHeight: 240, borderRadius: 8, borderColor: color.borderStrong, paddingHorizontal: 16, paddingVertical: 14, lineHeight: 26 }} />
            <T tone="muted" style={{ lineHeight: 22 }}>Copy the list straight from your group chat. Put (GK) after your keepers.</T>
            <Button title={count > MAX_PLAYERS ? `${count} names is too many, ${MAX_PLAYERS} is the most` : ready ? `Pick teams for ${count} players` : `Add at least ${MIN_PLAYERS} names`}
              disabled={!ready} style={{ minHeight: 56 }} onPress={() => { resetTeams(); show(true) }} />
          </View>
        </View>
      </Screen>
    )
  }

  const byName = new Map(players.map((p) => [p.name, p]))
  const fromNames = (names: string[]) => names.flatMap((n) => byName.get(n) ?? [])
  const current = suggestions[suggestion % suggestions.length]
  const teamA = swapped ? fromNames(swapped.a) : current.teamA
  const teamB = swapped ? fromNames(swapped.b) : current.teamB
  const line = verdict(teamA, teamB, !swapped && current.diff <= bestDiff + 0.5)

  function tap(name: string) {
    const inA = (n: string) => teamA.some((p) => p.name === n)
    if (picked === name) return setPicked(null)
    if (picked === null || inA(picked) === inA(name)) return setPicked(name)
    const swap = (team: Player[]) => team.map((p) => (p.name === picked ? name : p.name === name ? picked : p.name))
    setSwapped({ a: swap(teamA), b: swap(teamB) })
    setPicked(null)
  }

  async function save() {
    const squad: Squad = {
      text: players.map((p) => p.name).join('\n'),
      marks: Object.fromEntries(players.map((p) => [p.name, { strength: p.strength ?? 'average', mentality: p.mentality }])),
    }
    await saveDraft(SQUAD_KEY, squad)
    router.push('/new')
  }

  return (
    <Screen scrollRef={scroll}>
      <Row gap={16} style={{ alignItems: 'flex-end', justifyContent: 'space-between', paddingVertical: 12 }}>
        <View style={{ flexShrink: 1, gap: 10 }}>
          <Label size={11} tone="lime">Free · No sign-up</Label>
          <T accessibilityRole="header" weight="heading" tone="text" size={34} style={{ letterSpacing: -1.2 }}>Your teams</T>
        </View>
        <Button kind="outline" title="Edit names" style={{ minHeight: 44 }} onPress={() => show(false)} />
      </Row>

      <View style={s.card}>
        <Row style={[s.band, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
          <Label size={11} track={0.14} tone="text3">{`${teamA.length} v ${teamB.length}`}</Label>
          <T size={13} tone="muted">{picked ? 'Now tap someone on the other team' : 'Tap two players to swap'}</T>
        </Row>
        <View style={{ paddingHorizontal: 16, paddingVertical: 18 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <TeamColumn side="A" team={teamA} picked={picked} onTap={tap} />
            <TeamColumn side="B" team={teamB} picked={picked} onTap={tap} />
          </View>
          <T accessibilityLiveRegion="polite" weight="mono" size={12} tone={line.even ? 'lime' : 'muted'} center style={{ marginTop: 16, lineHeight: 18 }}>{line.text}</T>
          <View style={{ marginTop: 18, gap: 10 }}>
            <Button title="Send to the group chat" style={{ minHeight: 50 }} onPress={() => send(buildPickerShareText(teamA.map((p) => p.name), teamB.map((p) => p.name)))} />
            {swapped ? <Button kind="outline" title="Undo swaps" style={{ minHeight: 50 }} onPress={() => { setSwapped(null); setPicked(null) }} />
              : suggestions.length > 1 && (
                <Button kind="outline" title={`Shuffle (${suggestion + 1}/${suggestions.length})`} style={{ minHeight: 50 }} onPress={() => { setSuggestion((suggestion + 1) % suggestions.length); setPicked(null) }} />
              )}
          </View>
        </View>
      </View>

      <View style={s.card}>
        <View style={[s.band, { gap: 2 }]}>
          <T accessibilityRole="header" weight="heading" tone="text" size={18} style={{ letterSpacing: -0.36 }}>Make them fairer</T>
          <T tone="muted" style={{ lineHeight: 22 }}>Mark anyone who stands out. The teams update as you go.</T>
        </View>
        <View style={{ padding: 16, gap: 6 }}>
          {players.map((p) => {
            const keeper = p.mentality === 'goalkeeper'
            return (
              <Row key={p.playerId} gap={6}>
                <T weight="medium" tone="text" style={{ flex: 1 }}>{p.name}</T>
                <View style={{ width: 176 }}><StrengthPills short height={44} label={`Strength of ${p.name}`} value={p.strength ?? 'average'} onChange={(strength) => mark(p.name, { strength })} /></View>
                <Pressable accessibilityRole="switch" accessibilityLabel={`${p.name} is a goalkeeper`} accessibilityState={{ checked: keeper }} onPress={() => mark(p.name, { goalkeeper: !keeper })}
                  style={[s.keeper, keeper && { borderColor: alpha(color.violet, 50), backgroundColor: 'rgba(46,16,101,.6)' }]}>
                  <Label track={0.1} tone={keeper ? 'violetLight' : 'muted'}>GK</Label>
                </Pressable>
              </Row>
            )
          })}
        </View>
      </View>

      <SkyCta title="Next week, let the results pick the teams." button="Save these players" onPress={save}
        body={`Tonight's split is your gut call. Save these ${count} players as a league, add who won, and Craft Football learns how strong everyone really is.`} />
    </Screen>
  )
}

function TeamColumn({ side, team, picked, onTap }: { side: 'A' | 'B'; team: Player[]; picked: string | null; onTap: (name: string) => void }) {
  const a = side === 'A'
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <View style={[s.side, { alignItems: a ? 'flex-end' : 'flex-start' }]}><T accessibilityRole="header" weight="heading" size={16} tone={a ? 'skyLight' : 'violetLight'}>{`Team ${side}`}</T></View>
      {team.map((p) => (
        <Pressable key={p.playerId} accessibilityRole="button" accessibilityState={{ selected: picked === p.name }} onPress={() => onTap(p.name)}
          style={[s.player, a ? s.playerA : s.playerB, picked === p.name && { outlineWidth: 2, outlineColor: color.text, outlineStyle: 'solid' }]}>
          <T weight="medium" tone={a ? 'text2' : 'violetText'} style={{ flexShrink: 1, textAlign: a ? 'right' : 'left' }}>{p.name}</T>
          {p.mentality === 'goalkeeper' && <T weight="mono" size={10} tone={a ? 'skyLight' : 'violetLight'}>GK</T>}
        </Pressable>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  band: { minHeight: 52, justifyContent: 'center', borderBottomWidth: 1, borderColor: color.border, backgroundColor: color.surface2, paddingHorizontal: 20, paddingVertical: 12 },
  side: { borderBottomWidth: 1, borderColor: color.border, paddingBottom: 10, marginBottom: 4 },
  player: { minHeight: 44, alignItems: 'center', gap: 8, borderRadius: radius.control, paddingHorizontal: 12, paddingVertical: 6 },
  playerA: { flexDirection: 'row-reverse', borderRightWidth: 2, borderColor: color.sky, backgroundColor: color.teamA },
  playerB: { flexDirection: 'row', borderLeftWidth: 2, borderColor: color.violet, backgroundColor: color.teamB },
  keeper: { width: 42, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control },
})
