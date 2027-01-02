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
import { Glow } from '~/ui/Glow'
import type { IconName } from '~/ui/Icon'
import { Page, RoundButton } from '~/ui/Page'
import { FullScreen } from '~/ui/Sheet'
import { NameTag } from '~/ui/TeamList'
import { SplitBar } from '~/ui/Widget'

export const STRENGTHS: { value: Strength; label: string }[] = [
  { value: 'below', label: 'Below average' },
  { value: 'average', label: 'Average' },
  { value: 'above', label: 'Above average' },
]
export const MENTALITIES: { value: Mentality; label: string }[] = [
  { value: 'goalkeeper', label: 'Goalkeeper' },
  { value: 'defensive', label: 'Defensive' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'attacking', label: 'Attacking' },
]

/** Three ways to play in a row and the dedicated goalkeeper beneath. One of the four is always picked. */
export function MentalityChoice({ value, onChange }: { value: Mentality; onChange: (value: Mentality) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Choice label="Mentality" options={MENTALITIES.filter((m) => m.value !== 'goalkeeper')} value={value} onChange={onChange} />
      <Choice options={[{ value: 'goalkeeper', label: 'Dedicated goalkeeper' }]} value={value} onChange={onChange} />
    </View>
  )
}

interface Props {
  builder: LineupBuilderState
  players: Player[]
  game: { week: number; date: string; kickoff: string | null; state: string; busy: boolean; error: string | null; cancel: () => void }
  me: string | null
  onSave: (share: boolean) => void
  onClose: () => void
}

/** Adding someone, a page at a time: who they are, then who brings them or their name, then how they play. */
type Step = 'kind' | 'host' | 'guest' | 'name' | 'player'
const BEFORE: Record<Step, Step | null> = { kind: null, host: 'kind', guest: 'host', name: 'kind', player: 'name' }

export function TeamBuilder(props: Props) {
  const [step, setStep] = useState<Step | null>(null)
  const back = step ? () => setStep(BEFORE[step]) : props.onClose
  return (
    <FullScreen onClose={back}>
      {step ? <AddSomeone key="add" builder={props.builder} players={props.players} step={step} go={setStep} />
        : props.builder.autoPickResult ? <FairTeams key="teams" {...props} /> : <Squad key="squad" {...props} onAdd={() => setStep('kind')} />}
    </FullScreen>
  )
}

function Squad({ builder, game, onClose, onAdd }: Props & { onAdd: () => void }) {
  const added = builder.guestEntries.length + builder.newPlayerEntries.length > 0
  const count = builder.squadNames.length
  const missing = MIN_SQUAD - count

  return (
    <Page
      title="Who’s playing?"
      close
      back={onClose}
      right={<RoundButton icon="user-plus" text="Add" label="Add a guest or new player" onPress={onAdd} />}
      rightWidth={94}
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
      {added && (
        <View style={{ gap: 9 }}>
          <Label size={11}>Just added</Label>
          <View style={s.grid}>
            {builder.guestEntries.map((g) => <Added key={g.name} name={g.name} sub="Guest, this week" onRemove={() => builder.removeGuest(g.name)} />)}
            {builder.newPlayerEntries.map((p) => <Added key={p.name} name={p.name} sub="New player" onRemove={() => builder.removeNewPlayer(p.name)} />)}
          </View>
        </View>
      )}
      <View style={{ gap: 9 }}>
        {added && <Label size={11}>Existing players</Label>}
        <View style={s.grid}>
          {builder.sortedPlayers.map((p) => (
            <Tick key={p.playerId} name={p.name} on={builder.selectedSet.has(p.name)} onPress={() => builder.togglePlayer(p.name)} />
          ))}
        </View>
      </View>
      {game.state === 'set' && <Button kind="danger" title="Cancel this week’s game" disabled={game.busy} onPress={game.cancel} />}
      <Notice tone="redLight">{game.error}</Notice>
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

/** Someone added to this game only. They go by the cross, never by a tap on their name. */
function Added({ name, sub, onRemove }: { name: string; sub: string; onRemove: () => void }) {
  return (
    <View style={s.half}>
      <View style={[s.tick, s.tickOn, s.added]}>
        <View style={{ flex: 1 }}>
          <T weight="medium" size={15} tone="text2" numberOfLines={1}>{name}</T>
          <T size={12} tone="muted" numberOfLines={1}>{sub}</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${name}`} onPress={onRemove} style={({ pressed }) => [s.remove, pressed && { opacity: 0.6 }]}>
          <View style={s.cross}><Icon name="x" size={15} tint={color.text2} stroke={2.4} /></View>
        </Pressable>
      </View>
    </View>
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

  const side = (team: 'A' | 'B', list: Player[]) => (
    <View style={{ gap: 9 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T weight="heading" size={13} tone={team === 'A' ? 'skyLight' : 'violetLight'} style={s.team}>{`Team ${team}`}</T>
        <Num size={16} tone={team === 'A' ? 'skyLight' : 'violetLight'}>{ratings[team].toFixed(1)}</Num>
      </Row>
      <View style={s.names}>
        {list.map((p, i) => {
          const picked = drag.picked?.team === team && drag.picked.index === i
          return (
            <Pressable key={p.playerId} accessibilityRole="button" accessibilityState={{ selected: picked }} accessibilityHint="Tap two players to swap them" onPress={() => drag.tap(team, i)}>
              <NameTag team={team} large picked={picked}>{p.name === me ? 'You' : p.name}</NameTag>
            </Pressable>
          )
        })}
      </View>
    </View>
  )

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
      <View style={s.card}>
        <Glow spots={[{ tint: color.sky, opacity: 0.15, x: '0%', y: '0%', r: '60%' }, { tint: color.violet, opacity: 0.16, x: '100%', y: '80%', r: '60%' }]} />
        <View style={{ padding: 16, gap: 18 }}>
          {side('A', teamA)}
          {side('B', teamB)}
          <View accessible accessibilityLabel={`${evenness(probA)}. Team A ${percentA}%, Team B ${100 - percentA}%`} style={{ gap: 9 }}>
            <SplitBar parts={[{ value: percentA, tint: color.sky }, { value: 100 - percentA, tint: color.violet }]} />
            <Row style={{ justifyContent: 'space-between' }}>
              <Num size={14} tone="skyLight">{`${percentA}%`}</Num>
              <Label size={11} tone="lime">{evenness(probA)}</Label>
              <Num size={14} tone="violetLight">{`${100 - percentA}%`}</Num>
            </Row>
          </View>
        </View>
        <Row style={s.actions}>
          <Button small kind="outline" title={`Shuffle teams (${builder.suggestionIndex + 1}/${autoPickResult!.suggestions.length})`} style={{ flex: 1 }} onPress={builder.shuffle}
            disabled={autoPickResult!.suggestions.length < 2} icon="shuffle" />
          {builder.isManuallyEdited && <Button small kind="outline" title="Undo swaps" onPress={builder.rebalance} />}
        </Row>
      </View>
      <Notice tone="redLight">{game.error}</Notice>
    </Page>
  )
}

function AddSomeone({ builder, players, step, go }: { builder: LineupBuilderState; players: Player[]; step: Step; go: (step: Step | null) => void }) {
  const [host, setHost] = useState('')
  const [name, setName] = useState('')
  const [mentality, setMentality] = useState<Mentality>('balanced')
  const [strength, setStrength] = useState<Strength>('average')
  const [goalkeeper, setGoalkeeper] = useState<'yes' | 'no'>('no')
  const [error, setError] = useState<string | null>(null)
  // Anyone in the league can bring a guest, whether or not they are playing.
  const groups = [
    { label: 'Playing', names: [...builder.sortedPlayers.map((p) => p.name).filter((n) => builder.selectedSet.has(n)), ...builder.newPlayerEntries.map((p) => p.name)] },
    { label: 'Not playing', names: builder.sortedPlayers.map((p) => p.name).filter((n) => !builder.selectedSet.has(n)) },
  ].filter((g) => g.names.length > 0)
  const trimmed = name.trim()

  const page = (number: number, kind: string | null, title: string, children: React.ReactNode, button?: { title: string; disabled?: boolean; onPress: () => void }) => (
    <Page
      key={step}
      title={title}
      back={() => go(BEFORE[step])}
      meta={<Label size={11}>{`${kind ? `${kind} · step` : 'Step'} ${number} of 3`}</Label>}
      footer={button && <Button {...button} />}
      gap={18}
    >
      <Row gap={5} accessible={false}>
        {[1, 2, 3].map((n) => <View key={n} style={[s.step, n <= number && { backgroundColor: color.sky }]} />)}
      </Row>
      {children}
    </Page>
  )

  const howGood = <Choice label="Strength" options={STRENGTHS} value={strength} onChange={setStrength} />

  function next() {
    const invalid = validateNameGuestInput(trimmed, [...players.map((p) => p.name), ...builder.newPlayerEntries.map((p) => p.name)])
    setError(invalid)
    if (!invalid) go('player')
  }

  if (step === 'kind') {
    return page(1, null, 'Who are you adding?', (
      <View style={{ gap: 12 }}>
        <Kind icon="user-plus" title="A guest" sub={groups.length ? 'Someone’s plus one, for this week only.' : 'Add a player first, then their guest.'} disabled={!groups.length} onPress={() => go('host')} />
        <Kind icon="user" title="A new player" sub="Joins your league, so you can pick them again." onPress={() => go('name')} />
      </View>
    ))
  }
  if (step === 'host') {
    return page(2, 'Guest', 'Who’s bringing them?', (
      <>
        {groups.map((g) => (
          <View key={g.label} style={{ gap: 9 }}>
            {groups.length > 1 && <Label size={11}>{g.label}</Label>}
            <View style={s.grid}>
              {g.names.map((h) => (
                <Pressable key={h} accessibilityRole="button" onPress={() => { setHost(h); go('guest') }} style={s.half}>
                  <View style={s.tick}>
                    <T weight="medium" size={15} numberOfLines={1} style={{ flex: 1 }}>{h}</T>
                    <Icon name="chevron-right" size={18} tint={color.faint} stroke={2.2} />
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </>
    ))
  }
  if (step === 'guest') {
    return page(3, 'Guest', `${host.split(' ')[0]}’s guest`, (
      <>
        {howGood}
        <View style={{ gap: 8 }}>
          <Choice label="Dedicated goalkeeper?" options={[{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }]} value={goalkeeper} onChange={setGoalkeeper} />
          <T size={14} tone="muted">Yes if they play in goal all game, not just a turn.</T>
        </View>
      </>
    ), {
      title: 'Add to this game',
      onPress: () => {
        builder.addEntry({ type: 'guest', name: nextGuestName(host, builder.guestEntries), associatedPlayer: host, goalkeeper: goalkeeper === 'yes', strength })
        go(null)
      },
    })
  }
  if (step === 'name') {
    return page(2, 'New player', 'What’s their name?', (
      <View style={{ gap: 10 }}>
        <Field accessibilityLabel="Their name" placeholder="Full name" value={name} onChangeText={(text) => { setName(text); setError(null) }} maxLength={50} autoFocus autoCapitalize="words" autoCorrect={false} returnKeyType="next" submitBehavior="submit" onSubmitEditing={next} />
        <Notice tone="redLight">{error}</Notice>
      </View>
    ), { title: 'Next', disabled: !trimmed, onPress: next })
  }
  return page(3, 'New player', `How does ${trimmed.split(' ')[0]} play?`, (
    <>
      {howGood}
      <MentalityChoice value={mentality} onChange={setMentality} />
    </>
  ), {
    title: 'Add to this game',
    onPress: () => {
      builder.addEntry({ type: 'new_player', name: trimmed, mentality, strength })
      go(null)
    },
  })
}

function Kind({ icon, title, sub, disabled, onPress }: { icon: IconName; title: string; sub: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${sub}`} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [s.tick, s.kind, pressed && { opacity: 0.7 }]}>
      <View style={s.kindIcon}><Icon name={icon} size={23} tint={disabled ? color.faint : color.skyLight} stroke={2} /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <T weight="medium" size={17} tone={disabled ? 'muted' : 'text'}>{title}</T>
        <T size={14} tone="muted">{sub}</T>
      </View>
      {!disabled && <Icon name="chevron-right" size={18} tint={color.faint} stroke={2.2} />}
    </Pressable>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  half: { width: '50%', padding: 4 },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, paddingHorizontal: 11, borderWidth: 1, borderColor: color.border, borderRadius: radius.control, backgroundColor: color.surface },
  tickOn: { borderColor: alpha(color.sky, 55), backgroundColor: '#082032' },
  circle: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: color.ghost, alignItems: 'center', justifyContent: 'center' },
  added: { gap: 0, paddingRight: 0 },
  remove: { width: 46, height: 52, alignItems: 'center', justifyContent: 'center' },
  cross: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha('#ffffff', 12) },
  step: { flex: 1, height: 4, borderRadius: 2, backgroundColor: color.border },
  kind: { minHeight: 96, gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderRadius: radius.card },
  kindIcon: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: alpha(color.sky, 30), backgroundColor: alpha(color.sky, 10) },
  team: { letterSpacing: 0.52, textTransform: 'uppercase' },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  card: { borderWidth: 1, borderColor: color.borderActive, borderRadius: radius.card, backgroundColor: color.surface3, overflow: 'hidden' },
  actions: { borderTopWidth: 1, borderColor: color.border, backgroundColor: alpha(color.sky, 6), paddingHorizontal: 16, paddingVertical: 11 },
})
