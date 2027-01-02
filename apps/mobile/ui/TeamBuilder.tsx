// Tick who is playing, get a fair split, swap by tapping two players, then
// save. All the rules are the website's, from lib/useLineupBuilder.
import { nextGuestName, validateNameGuestInput } from '@/lib/guestName'
import { ewptScore, manAdvantage, winCopy, winProbability } from '@/lib/rating'
import type { Mentality, Player, Strength } from '@/lib/types'
import { MIN_SQUAD, type LineupBuilderState } from '@/lib/useLineupBuilder'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { fullGameDay } from '~/lib/when'
import { alpha, Button, Choice, color, Field, Icon, Label, Notice, Num, radius, Row, ShareButton, T } from '~/ui'
import { FormLetters } from '~/ui/FormDots'
import { Glow } from '~/ui/Glow'
import { Page } from '~/ui/Page'
import { FullScreen, Sheet } from '~/ui/Sheet'
import { NameTag, TeamTitle } from '~/ui/TeamList'
import { SplitBar } from '~/ui/Widget'

export const STRENGTHS: { value: Strength; label: string }[] = [
  { value: 'below', label: 'Below' },
  { value: 'average', label: 'Average' },
  { value: 'above', label: 'Above' },
]
export const MENTALITIES: { value: Mentality; label: string }[] = [
  { value: 'goalkeeper', label: 'Goal' },
  { value: 'defensive', label: 'Defence' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'attacking', label: 'Attack' },
]

interface Props {
  builder: LineupBuilderState
  players: Player[]
  game: { week: number; date: string; kickoff: string | null; state: string; busy: boolean; error: string | null; cancel: () => void }
  me: string | null
  onSave: (share: boolean) => void
  onClose: () => void
}

export function TeamBuilder(props: Props) {
  return (
    <FullScreen onClose={props.onClose}>
      {props.builder.autoPickResult ? <FairTeams key="teams" {...props} /> : <Squad key="squad" {...props} />}
    </FullScreen>
  )
}

function Squad({ builder, players, game, onClose }: Props) {
  const [adding, setAdding] = useState(false)
  const count = builder.squadNames.length
  const missing = MIN_SQUAD - count

  return (
    <Page
      title="Who’s playing?"
      close
      back={onClose}
      meta={<Label size={11}>{fullGameDay(game.date, game.kickoff)}</Label>}
      footer={(
        <Row gap={14} style={{ justifyContent: 'space-between' }}>
          <View accessible accessibilityLiveRegion="polite" style={{ flexShrink: 1, paddingLeft: 6 }}>
            <Row gap={9}><Num size={30}>{count}</Num><Label size={11}>playing</Label></Row>
            {missing > 0 && <T size={13} tone="muted">{`${missing} more needed`}</T>}
          </View>
          <Button title="Make fair teams" disabled={missing > 0} onPress={builder.runAutoPick} style={{ width: 230 }}
            icon="shuffle" />
        </Row>
      )}
    >
      <View style={s.grid}>
        {builder.sortedPlayers.map((p) => (
          <Tick key={p.playerId} name={p.name} on={builder.selectedSet.has(p.name)} onPress={() => builder.togglePlayer(p.name)} />
        ))}
        {builder.guestEntries.map((g) => <Tick key={g.name} name={g.name} on onPress={() => builder.removeGuest(g.name)} />)}
        {builder.newPlayerEntries.map((p) => <Tick key={p.name} name={p.name} on onPress={() => builder.removeNewPlayer(p.name)} />)}
        <Pressable accessibilityRole="button" onPress={() => setAdding(true)} style={({ pressed }) => [s.half, s.add, pressed && { opacity: 0.7 }]}>
          <Icon name="user-plus" size={19} tint={color.sky} stroke={2.1} />
          <T weight="medium" size={15} tone="sky">Add a guest</T>
        </Pressable>
      </View>
      {game.state === 'set' && <Button kind="danger" title="Cancel this week’s game" disabled={game.busy} onPress={game.cancel} />}
      <Notice tone="redLight">{game.error}</Notice>
      {adding && <AddSheet onClose={() => setAdding(false)} builder={builder} players={players} />}
    </Page>
  )
}

function Tick({ name, on, onPress }: { name: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={name} onPress={onPress} style={s.half}>
      <View style={[s.tick, on && s.tickOn]}>
        <View style={[s.circle, on && { borderColor: color.sky, backgroundColor: color.sky }]}>{on && <Icon name="check" size={14} tint={color.skyInk} stroke={3} />}</View>
        <T weight="medium" size={15} tone={on ? 'text2' : 'muted'} numberOfLines={1} style={{ flex: 1 }}>{name}</T>
      </View>
    </Pressable>
  )
}

/** How the two sides compare, in the two words under the bar. */
function evenness(probA: number): string {
  const { team } = winCopy(probA)
  if (team === 'even') return 'Even match'
  const lead = Math.max(probA, 1 - probA)
  return `Team ${team} ${lead < 0.55 ? 'just ahead' : lead < 0.62 ? 'look stronger' : 'favourites'}`
}

function FairTeams({ builder, game, me, onSave }: Props) {
  const { autoPickResult, teamA, teamB, drag } = builder
  const ratings = { A: ewptScore(teamA), B: ewptScore(teamB) }
  const probA = winProbability(ratings.A, ratings.B, manAdvantage(teamA.length, teamB.length))
  const percentA = Math.round(probA * 100)

  const rows = Math.max(teamA.length, teamB.length)
  // Bigger teams close up, so seven a side still fits on one screen.
  const size = rows < 6 ? { minHeight: 52, gap: 8 } : rows === 6 ? { minHeight: 48, gap: 7 } : { minHeight: 44, gap: 5 }

  const player = (team: 'A' | 'B', index: number) => {
    const p = (team === 'A' ? teamA : teamB)[index]
    if (!p) return <View style={[s.player, { borderColor: 'transparent' }]} />
    const picked = drag.picked?.team === team && drag.picked.index === index
    const end = team === 'A' ? 'flex-end' : 'flex-start'
    return (
      <Pressable accessibilityRole="button" accessibilityState={{ selected: picked }} accessibilityLabel={`${p.name === me ? 'You' : p.name}, Team ${team}`}
        accessibilityHint="Tap two players to swap them" onPress={() => drag.tap(team, index)}
        style={[s.player, team === 'A' ? s.playerA : s.playerB, { minHeight: size.minHeight, alignItems: end }, picked && s.playerPicked]}>
        <T weight="medium" size={15} tone={team === 'A' ? 'text2' : 'violetText'} numberOfLines={1} style={{ lineHeight: 19 }}>{p.name === me ? 'You' : p.name}</T>
        {/[WDL]/.test(p.recentForm) && <FormLetters form={p.recentForm} size={11} />}
      </Pressable>
    )
  }

  return (
    <Page
      title="Fair teams"
      back={builder.clearSplit}
      meta={<T size={15} tone="muted">Tap two players to swap them.</T>}
      footer={(
        <>
          <ShareButton kind="primary" small={false} title="Save and share teams" busy={game.busy} onPress={() => onSave(true)} />
          <Button kind="outline" title="Save without sharing" disabled={game.busy} onPress={() => onSave(false)} />
        </>
      )}
    >
      <Glow spots={[{ tint: color.sky, opacity: 0.17, x: '0%', y: '52%', r: '48%' }, { tint: color.violet, opacity: 0.17, x: '100%', y: '55%', r: '45%' }]} />
      <View style={{ marginTop: 10, gap: size.gap }}>
        <Row gap={6} style={{ paddingBottom: 2 }}>
          <Row style={s.head}><TeamTitle team="A" /><Num size={16} tone="skyLight">{ratings.A.toFixed(1)}</Num></Row>
          <View style={s.index} />
          <Row style={s.head}><Num size={16} tone="violetLight">{ratings.B.toFixed(1)}</Num><TeamTitle team="B" /></Row>
        </Row>
        {Array.from({ length: rows }, (_, i) => (
          <Row key={i} gap={6} style={{ alignItems: 'stretch' }}>
            {player('A', i)}
            <T weight="monoRegular" size={11} tone="muted" center accessible={false} style={[s.index, { alignSelf: 'center' }]}>{i + 1}</T>
            {player('B', i)}
          </Row>
        ))}
      </View>
      <View accessible accessibilityLabel={`${evenness(probA)}. Team A ${percentA}%, Team B ${100 - percentA}%`} style={{ gap: 9, marginTop: 4 }}>
        <SplitBar parts={[{ value: percentA, tint: color.sky }, { value: 100 - percentA, tint: color.violet }]} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Num size={14} tone="skyLight">{`${percentA}%`}</Num>
          <Label size={11} tone="lime">{evenness(probA)}</Label>
          <Num size={14} tone="violetLight">{`${100 - percentA}%`}</Num>
        </Row>
      </View>
      <Row>
        <Button small kind="outline" title={`Shuffle teams (${builder.suggestionIndex + 1}/${autoPickResult!.suggestions.length})`} style={{ flex: 1 }} onPress={builder.shuffle}
          disabled={autoPickResult!.suggestions.length < 2} icon="shuffle" />
        {builder.isManuallyEdited && <Button small kind="outline" title="Undo swaps" onPress={builder.rebalance} />}
      </Row>
      <Notice tone="redLight">{game.error}</Notice>
    </Page>
  )
}

function AddSheet({ onClose, builder, players }: { onClose: () => void; builder: LineupBuilderState; players: Player[] }) {
  const [kind, setKind] = useState<'guest' | 'new'>('guest')
  const [host, setHost] = useState('')
  const [name, setName] = useState('')
  const [mentality, setMentality] = useState<Mentality>('balanced')
  const [strength, setStrength] = useState<Strength>('average')
  const [goalkeeper, setGoalkeeper] = useState<'yes' | 'no'>('no')
  const [error, setError] = useState<string | null>(null)
  const hosts = [...builder.selectedNames, ...builder.newPlayerEntries.map((p) => p.name)]

  function add() {
    if (kind === 'guest') {
      builder.addEntry({ type: 'guest', name: nextGuestName(host, builder.guestEntries), associatedPlayer: host, goalkeeper: goalkeeper === 'yes', strength })
    } else {
      const trimmed = name.trim()
      const invalid = validateNameGuestInput(trimmed, [...players.map((p) => p.name), ...builder.newPlayerEntries.map((p) => p.name)])
      if (invalid) return setError(invalid)
      builder.addEntry({ type: 'new_player', name: trimmed, mentality, strength })
    }
    onClose()
  }

  return (
    <Sheet title="Add someone" meta={kind === 'guest' ? 'A guest plays this week only.' : 'They join your league’s players.'} onClose={onClose}>
      <Choice options={[{ value: 'guest', label: 'A guest' }, { value: 'new', label: 'A new player' }]} value={kind} onChange={(v) => { setKind(v); setError(null) }} />
      {kind === 'guest' ? (
        <>
          <View style={{ gap: 9 }}>
            <Label>Who is bringing them?</Label>
            {hosts.length === 0 && <T tone="muted">Tick who is playing first.</T>}
            <View style={s.names}>
              {hosts.map((h) => (
                <Pressable key={h} accessibilityRole="button" accessibilityState={{ selected: h === host }} onPress={() => setHost(h)}>
                  <NameTag team={h === host ? 'A' : null} large picked={h === host}>{h}</NameTag>
                </Pressable>
              ))}
            </View>
          </View>
          <Choice label="Will they go in goal?" options={[{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }]} value={goalkeeper} onChange={setGoalkeeper} />
        </>
      ) : (
        <>
          <Field label="Name" value={name} onChangeText={setName} maxLength={50} />
          <Choice label="Plays best" options={MENTALITIES} value={mentality} onChange={setMentality} />
        </>
      )}
      <View style={{ gap: 8 }}>
        <Choice label="Strength" options={STRENGTHS} value={strength} onChange={setStrength} />
        <T size={14} tone="muted">Only admins see this.</T>
      </View>
      <Button title="Add to this game" disabled={kind === 'guest' ? !host : !name.trim()} onPress={add} />
      <Notice tone="redLight">{error}</Notice>
    </Sheet>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  half: { width: '50%', padding: 4 },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingHorizontal: 11, borderWidth: 1, borderColor: color.border, borderRadius: radius.control, backgroundColor: color.surface },
  tickOn: { borderColor: alpha(color.sky, 55), backgroundColor: '#082032' },
  circle: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: color.ghost, alignItems: 'center', justifyContent: 'center' },
  add: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 62, paddingLeft: 16 },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  head: { flex: 1, justifyContent: 'space-between' },
  index: { width: 14 },
  player: { flex: 1, justifyContent: 'center', gap: 2, paddingHorizontal: 12, borderWidth: 1, borderRadius: 9 },
  playerA: { borderColor: alpha(color.sky, 45), backgroundColor: color.teamA },
  playerB: { borderColor: alpha(color.violet, 40), backgroundColor: color.teamB },
  playerPicked: { borderWidth: 2, paddingHorizontal: 11, borderColor: '#fff' },
})
