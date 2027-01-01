// The next match's team builder: pick the squad, auto-pick a split, swap by
// tapping two players, confirm (components/LineupBuilder.tsx, AddPlayerModal.tsx).
import { nextGuestName } from '@/lib/guestName'
import { ewptScore, LEARNING_GAMES, manAdvantage, squadGamesKnown, winCopy, winProbability } from '@/lib/rating'
import type { Mentality, Player, Strength } from '@/lib/types'
import { MIN_SQUAD, type LineupBuilderState } from '@/lib/useLineupBuilder'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { alpha, Button, color, Icon, Label, radius, Row, T } from '~/ui'
import { Group, PlayerPill, Select, StrengthPills, ToggleRow, Warning } from '~/ui/controls'
import { Dialog } from '~/ui/Dialog'
import { FormDots } from '~/ui/FormDots'
import { Format } from '~/ui/MatchCard'
import { NewPlayerDialog } from '~/ui/PlayerEditor'
import { Badge } from '~/ui/Widget'

export const STRENGTHS: { value: Strength; label: string }[] = [
  { value: 'below', label: 'Below average' },
  { value: 'average', label: 'Average' },
  { value: 'above', label: 'Above average' },
]
export const MENTALITIES: { value: Mentality; label: string }[] = [
  { value: 'balanced', label: 'Balanced' },
  { value: 'attacking', label: 'Attacking' },
  { value: 'defensive', label: 'Defensive' },
  { value: 'goalkeeper', label: 'Goalkeeper' },
]

export function TeamBuilder({ builder, players, week, date, saving, error, onClose, onCancel, onConfirm }: {
  builder: LineupBuilderState; players: Player[]; week: number; date: string; saving: boolean; error: string | null
  /** The cross: empties the squad, then leaves. */
  onClose: () => void
  /** Cancel: leaves and keeps the squad. */
  onCancel: () => void
  onConfirm: () => void
}) {
  const [adding, setAdding] = useState(false)
  const { squadNames, autoPickResult: split, format } = builder
  const count = squadNames.length

  return (
    <>
      <Row style={s.head} gap={12}>
        <View style={{ flex: 1, gap: 3 }}>
          <T accessibilityRole="header" weight="heading" size={14} tone="text" style={{ letterSpacing: -0.14 }}>{`Week ${week}`}</T>
          <Label weight="monoRegular" size={9.5} track={0.14}>{date}</Label>
        </View>
        {count > 0 && (
          <Row gap={4} style={{ flexShrink: 1 }}>
            {count >= MIN_SQUAD && count % 2 !== 0 && <Icon name="triangle-alert" size={11} tint={color.warning} />}
            <Label accessibilityLiveRegion="polite" size={9.5} track={0.12} tone="muted" style={{ flexShrink: 1, textAlign: 'right' }}>
              {count < MIN_SQUAD ? `${count} selected · ${MIN_SQUAD - count} more needed` : (
                <><Label size={9.5} track={0.12} tone={count % 2 ? 'warning' : 'muted'}><Format format={format} /></Label>{` · ${count} players`}</>
              )}
            </Label>
          </Row>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel="Close team builder" hitSlop={12} onPress={onClose}><Icon name="x" size={15} /></Pressable>
      </Row>

      <View style={{ paddingHorizontal: 18, paddingVertical: 16, gap: 16 }}>
        {!split ? (
          <View style={{ gap: 12 }}>
            <Label>Select attending players</Label>
            <View style={s.pills}>
              {builder.sortedPlayers.map((p) => <PlayerPill key={p.name} name={p.name} on={builder.selectedSet.has(p.name)} onPress={() => builder.togglePlayer(p.name)} />)}
              {builder.guestEntries.map((g) => <PlayerPill key={g.name} name={g.name} on onRemove={() => builder.removeGuest(g.name)} />)}
              {builder.newPlayerEntries.map((p) => <PlayerPill key={p.name} name={p.name} on onRemove={() => builder.removeNewPlayer(p.name)} />)}
              <PlayerPill dashed name="+ Add guest or new player" onPress={() => setAdding(true)} />
            </View>
          </View>
        ) : split.suggestions.length > 0 && <SplitPreview builder={builder} />}
        {split?.warning === 'uneven-teams' && <T size={12} tone="red">Teams are uneven because too many guests are tied to one player.</T>}
        {error ? <T accessibilityLiveRegion="polite" size={12} tone="red">{error}</T> : null}
      </View>

      <Row style={s.foot}>
        <Button small kind="outline" title={split ? 'Back' : 'Cancel'} onPress={split ? builder.clearSplit : onCancel} />
        <View style={{ flexGrow: 1 }} />
        {split && (builder.isManuallyEdited
          ? <Button small kind="outline" title="Auto Balance Teams" onPress={builder.rebalance} />
          : split.suggestions.length > 1 && <Button small kind="outline" title={`Shuffle teams (${builder.suggestionIndex + 1}/${split.suggestions.length})`} onPress={builder.shuffle} />)}
        <Button small title={split ? 'Confirm Lineup' : 'Build Lineup'} busy={saving} disabled={count < MIN_SQUAD} onPress={split ? onConfirm : builder.runAutoPick} />
      </Row>

      {adding && <AddToGame builder={builder} players={players} onClose={() => setAdding(false)} />}
    </>
  )
}

const TIP_KEY = 'dismissed-swap-tip'

/** How to move players, until dismissed once on this phone. */
function SwapTip() {
  const [shown, setShown] = useState(false)
  useEffect(() => { AsyncStorage.getItem(TIP_KEY).then((v) => setShown(!v)).catch(() => {}) }, [])
  if (!shown) return null
  return (
    <Row gap={10} style={s.tip}>
      <Icon name="info" size={14} tint={color.skyLight} />
      <T size={12.5} tone="text2" style={{ flex: 1, lineHeight: 18 }}>Want to change the teams? Tap a player, then tap another to swap them.</T>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss tip" hitSlop={12} onPress={() => { setShown(false); AsyncStorage.setItem(TIP_KEY, '1').catch(() => {}) }}>
        <Icon name="x" size={14} tint={alpha(color.sky, 60)} />
      </Pressable>
    </Row>
  )
}

/** One line per game the algorithm has seen the squad play, 0 to LEARNING_GAMES - 1. */
const LEARNING_LINES = [
  'No games yet, so the team-picking algorithm is going on who you marked above or below average.',
  'The team-picking algorithm needs about 5 games to get to know your players.',
  'The team-picking algorithm is starting to learn who wins, but still leans on your say-so.',
  'The team-picking algorithm now trusts results more than your say-so.',
  'One more game and the team-picking algorithm knows your players.',
]

/** Stands in for the win odds while the ratings are still mostly a guess. */
function LearningNotice({ games, edited }: { games: number; edited: boolean }) {
  return (
    <View style={s.learning}>
      <Row gap={10} style={{ flexWrap: 'wrap' }}>
        <Badge kind="warning" size={8.5}>{edited ? 'Too early to call' : 'Algorithm learning'}</Badge>
        <View style={{ flexDirection: 'row', flex: 1, minWidth: 40, gap: 3 }}>
          {Array.from({ length: LEARNING_GAMES }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 6, borderRadius: 2, backgroundColor: i < games ? color.warning : alpha(color.warning, 15) }} />
          ))}
        </View>
        <Label size={9.5} track={0.12} tone="muted">{`${games} of ${LEARNING_GAMES} games`}</Label>
      </Row>
      <T size={12.5} tone="text3" style={{ lineHeight: 20 }}>
        {edited ? 'The team-picking algorithm needs 5 games before it can call a favourite.' : LEARNING_LINES[games]}
      </T>
    </View>
  )
}

function SplitPreview({ builder }: { builder: LineupBuilderState }) {
  const { teamA, teamB, isManuallyEdited: edited } = builder
  const scoreA = ewptScore(teamA)
  const scoreB = ewptScore(teamB)
  const shortBy = Math.abs(teamA.length - teamB.length)
  const games = squadGamesKnown([...teamA, ...teamB])
  const learning = games < LEARNING_GAMES
  return (
    <View style={{ gap: 14 }}>
      <SwapTip />
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <Side team="A" players={teamA} score={scoreA} approximate={learning} drag={builder.drag} />
        <Side team="B" players={teamB} score={scoreB} approximate={learning} drag={builder.drag} />
      </Row>
      {shortBy > 0 && (
        <Label weight="monoRegular" size={9.5} track={0.12} style={{ lineHeight: 15 }}>
          {`Uneven teams · ${teamA.length < teamB.length ? 'Team A' : 'Team B'} is ${shortBy === 1 ? 'a player' : `${shortBy} players`} short`}
          {learning && edited ? '' : `, which ${edited ? 'the odds below allow' : 'the pick allows'} for`}
        </Label>
      )}
      {learning ? <LearningNotice games={games} edited={edited} />
        : edited ? <WinOdds chanceA={winProbability(scoreA, scoreB, manAdvantage(teamA.length, teamB.length))} />
        : <View style={s.odds}><Label size={9.5} track={0.16} tone="muted" style={{ textAlign: 'center' }}>Even on paper</Label></View>}
    </View>
  )
}

function Side({ team, players, score, approximate, drag }: {
  team: 'A' | 'B'; players: Player[]; score: number
  /** Rounds the rating: three decimals would overstate what is known. */
  approximate: boolean; drag: LineupBuilderState['drag']
}) {
  const a = team === 'A'
  const light = a ? 'skyLight' : 'violetLight'
  return (
    <View style={{ flex: 1, gap: 5 }}>
      <Row style={s.sideHead}>
        <T weight="heading" size={12} tone={light} style={{ letterSpacing: 0.48, textTransform: 'uppercase' }}>{`Team ${team}`}</T>
        <T weight="mono" size={14} tone={light} maxFontSizeMultiplier={1.2}>{approximate ? `≈ ${Math.round(score)}` : score.toFixed(3)}</T>
      </Row>
      {players.map((p, i) => {
        const picked = drag.picked?.team === team && drag.picked.index === i
        return (
          <Pressable key={p.name} accessibilityRole="button" accessibilityLabel={p.name} accessibilityHint="Tap, then tap another player to swap them" accessibilityState={{ selected: picked }}
            onPress={() => drag.tap(team, i)}
            style={[s.player, { backgroundColor: a ? color.teamA : color.teamB, borderLeftColor: a ? color.sky : color.violet }, picked && s.picked]}>
            <T weight="medium" size={12} tone={a ? 'text2' : 'violetText'} style={{ flexShrink: 1 }}>{p.mentality === 'goalkeeper' ? `${p.name} 🧤` : p.name}</T>
            <FormDots form={p.recentForm || '-----'} size={9.5} gap={3} />
          </Pressable>
        )
      })}
    </View>
  )
}

function WinOdds({ chanceA }: { chanceA: number }) {
  const copy = winCopy(chanceA)
  const even = copy.team === 'even'
  return (
    <View style={s.odds}>
      <Row gap={12}>
        <T weight="mono" size={15} tone={even ? 'muted' : 'skyLight'} style={{ minWidth: 40 }}>{`${Math.round(chanceA * 100)}%`}</T>
        <View style={s.oddsBar}><View style={{ width: `${chanceA * 100}%`, backgroundColor: color.sky }} /></View>
        <T weight="mono" size={15} tone={even ? 'muted' : 'violetLight'} style={{ minWidth: 40, textAlign: 'right' }}>{`${Math.round((1 - chanceA) * 100)}%`}</T>
      </Row>
      <Label size={9.5} track={0.16} tone={copy.team === 'A' ? 'sky' : copy.team === 'B' ? 'violet' : 'muted'} style={{ textAlign: 'center', lineHeight: 15 }}>{copy.text}</Label>
    </View>
  )
}

function AddToGame({ builder, players, onClose }: { builder: LineupBuilderState; players: Player[]; onClose: () => void }) {
  const [step, setStep] = useState<'choose' | 'guest' | 'new'>('choose')
  const [host, setHost] = useState('')
  const [strength, setStrength] = useState<Strength>('average')
  const [goalkeeper, setGoalkeeper] = useState(false)
  const newNames = builder.newPlayerEntries.map((p) => p.name)
  const attending = builder.selectedSet.has(host) || newNames.includes(host)

  if (step === 'new') {
    return (
      <NewPlayerDialog
        title="Add New Player"
        nameHint="They'll be added to the league roster permanently after confirming during result."
        existing={players.map((p) => p.name)}
        lineup={[...newNames, ...builder.guestEntries.map((g) => g.name)]}
        cancel="Back"
        onCancel={() => setStep('choose')}
        onSubmit={(p) => { builder.addEntry({ type: 'new_player', ...p }); onClose() }}
        onClose={onClose}
      />
    )
  }

  if (step === 'guest') {
    const name = host && nextGuestName(host, builder.guestEntries)
    return (
      <Dialog title="Add Guest" onClose={onClose} footer={
        <>
          <Button kind="outline" title="Back" onPress={() => { setStep('choose'); setStrength('average'); setGoalkeeper(false) }} />
          <Button title="Add guest" disabled={!host} onPress={() => { builder.addEntry({ type: 'guest', name, associatedPlayer: host, goalkeeper, strength }); onClose() }} />
        </>
      }>
        <Group label="Plays with" hint={host ? `Will appear as ${name} and placed on the same team as ${host}.` : undefined}>
          <Select label="Plays with" placeholder="Select a player…" value={host} onChange={setHost}
            options={[...players.map((p) => p.name), ...newNames].map((n) => ({ value: n, label: n }))} />
        </Group>
        {host && !attending ? <Warning>{`${host} isn't attending this game. Add them to the lineup first, or the guest will be distributed freely by Auto-Pick.`}</Warning> : null}
        <Group label="Strength" hint="Defaults to Average. Change only if you know this player."><StrengthPills value={strength} onChange={setStrength} /></Group>
        <ToggleRow label="Dedicated goalkeeper" hint="Plays in goal all game, every game." value={goalkeeper} onChange={setGoalkeeper} />
      </Dialog>
    )
  }

  return (
    <Dialog title="Add Player" onClose={onClose} footer={<Button kind="outline" title="Cancel" onPress={onClose} />}>
      <Label>Who are you adding?</Label>
      <Row gap={12} style={{ alignItems: 'stretch' }}>
        <Choice icon="user" title="Guest" text="A +1 for an existing player" onPress={() => setStep('guest')} />
        <Choice icon="sparkles" title="New player" text="Add them to the roster" onPress={() => setStep('new')} />
      </Row>
    </Dialog>
  )
}

function Choice({ icon, title, text, onPress }: { icon: 'user' | 'sparkles'; title: string; text: string; onPress: () => void }) {
  const lit = icon === 'sparkles'
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${text}`} onPress={onPress} style={({ pressed }) => [s.choice, pressed && { borderColor: color.sky }]}>
      <View style={[s.choiceIcon, lit && { borderColor: alpha(color.lime, 40), backgroundColor: alpha(color.lime, 12) }]}>
        <Icon name={icon} size={16} tint={lit ? color.lime : color.muted} />
      </View>
      <T weight="heading" size={14} tone="text" style={{ letterSpacing: -0.28 }}>{title}</T>
      <T size={11} tone="faint" center>{text}</T>
    </Pressable>
  )
}

const s = StyleSheet.create({
  head: { paddingHorizontal: 18, paddingVertical: 12, backgroundColor: color.surface2, borderBottomWidth: 1, borderColor: color.border },
  foot: { flexWrap: 'wrap', paddingHorizontal: 18, paddingVertical: 12, backgroundColor: color.surface2, borderTopWidth: 1, borderColor: color.border },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tip: { borderWidth: 1, borderColor: alpha(color.sky, 50), borderRadius: 8, backgroundColor: alpha(color.sky, 8), paddingLeft: 12, paddingRight: 10, paddingVertical: 10 },
  learning: { gap: 10, borderWidth: 1, borderColor: alpha(color.warning, 30), borderRadius: 8, backgroundColor: alpha(color.warning, 6), paddingHorizontal: 14, paddingVertical: 12 },
  sideHead: { justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 8, marginBottom: 3, borderBottomWidth: 1, borderColor: color.border },
  player: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingHorizontal: 9, paddingVertical: 7, borderRadius: radius.control, borderLeftWidth: 2 },
  picked: { outlineWidth: 2, outlineColor: alpha(color.text, 80), outlineStyle: 'solid' },
  odds: { gap: 8, paddingTop: 14, borderTopWidth: 1, borderColor: color.border },
  oddsBar: { flex: 1, flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: color.violet },
  choice: { flex: 1, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: color.borderStrong, borderRadius: 8, backgroundColor: color.surface2, padding: 16 },
  choiceIcon: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' },
})
