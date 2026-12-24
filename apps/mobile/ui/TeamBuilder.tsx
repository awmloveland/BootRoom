// Pick who is playing, auto-pick a fair split, swap by tapping two players,
// then save. All the rules are the website's, from lib/useLineupBuilder.
import { nextGuestName, validateNameGuestInput } from '@/lib/guestName'
import type { Mentality, Player, Strength, Week } from '@/lib/types'
import { MIN_SQUAD, type LineupBuilderState } from '@/lib/useLineupBuilder'
import { useState } from 'react'
import { View } from 'react-native'
import { Button, Card, Chips, Field, Label, Notice, Row, Sheet, T } from '~/ui'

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

export function TeamBuilder({ builder, players, saving, error, onConfirm }: {
  builder: LineupBuilderState; players: Player[]; weeks?: Week[]; saving: boolean; error: string | null; onConfirm: () => void
}) {
  const [adding, setAdding] = useState(false)
  const { squadNames, autoPickResult, teamA, teamB, drag } = builder

  if (autoPickResult) {
    const side = (team: 'A' | 'B', list: Player[]) => (
      <View style={{ flex: 1, gap: 6 }}>
        <Label tone={team === 'A' ? 'sky' : 'violet'}>{`Team ${team} · ${list.length}`}</Label>
        {list.map((p, i) => {
          const picked = drag.picked?.team === team && drag.picked.index === i
          return <Button key={p.playerId} small kind={picked ? 'primary' : 'outline'} title={p.name} onPress={() => drag.tap(team, i)} />
        })}
      </View>
    )
    return (
      <>
        <T tone="muted" center>Tap two players to swap them.</T>
        <Row style={{ alignItems: 'flex-start' }} gap={10}>{side('A', teamA)}{side('B', teamB)}</Row>
        <Row>
          <Button small kind="outline" title={`Shuffle ${builder.suggestionIndex + 1}/${autoPickResult.suggestions.length}`} onPress={builder.shuffle} style={{ flex: 1 }} />
          {builder.isManuallyEdited && <Button small kind="outline" title="Rebalance" onPress={builder.rebalance} style={{ flex: 1 }} />}
          <Button small kind="quiet" title="Change squad" onPress={builder.clearSplit} />
        </Row>
        <Button title="Confirm line-up" busy={saving} onPress={onConfirm} />
        <Notice tone="red">{error}</Notice>
      </>
    )
  }

  return (
    <>
      <T tone="muted">
        {squadNames.length < MIN_SQUAD
          ? `${squadNames.length} selected · ${MIN_SQUAD - squadNames.length} more needed`
          : `${builder.format} · ${squadNames.length} players`}
      </T>
      <Row style={{ flexWrap: 'wrap' }}>
        {builder.sortedPlayers.map((p) => (
          <Button key={p.name} small kind={builder.selectedSet.has(p.name) ? 'primary' : 'outline'} title={p.name} onPress={() => builder.togglePlayer(p.name)} />
        ))}
      </Row>
      {[...builder.guestEntries, ...builder.newPlayerEntries].map((e) => (
        <Row key={e.name}>
          <T style={{ flex: 1 }}>{`${e.name} · ${e.type === 'guest' ? 'guest' : 'new'}`}</T>
          <Button small kind="danger" title="Remove" onPress={() => (e.type === 'guest' ? builder.removeGuest(e.name) : builder.removeNewPlayer(e.name))} />
        </Row>
      ))}
      <Button kind="outline" title="Add guest or new player" onPress={() => setAdding(true)} />
      <Button title="Auto-pick teams" disabled={squadNames.length < MIN_SQUAD} onPress={builder.runAutoPick} />
      <Notice tone="red">{error}</Notice>
      <AddSheet visible={adding} onClose={() => setAdding(false)} builder={builder} players={players} />
    </>
  )
}

function AddSheet({ visible, onClose, builder, players }: { visible: boolean; onClose: () => void; builder: LineupBuilderState; players: Player[] }) {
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
    setName('')
    setHost('')
    setError(null)
    onClose()
  }

  return (
    <Sheet visible={visible} title="Add to this game" onClose={onClose}>
      <Chips options={[{ value: 'guest', label: 'Guest (+1)' }, { value: 'new', label: 'New player' }]} value={kind} onChange={setKind} />
      {kind === 'guest' ? (
        <>
          <Label>Whose guest?</Label>
          <Row style={{ flexWrap: 'wrap' }}>
            {hosts.map((h) => <Button key={h} small kind={h === host ? 'primary' : 'outline'} title={h} onPress={() => setHost(h)} />)}
          </Row>
          {hosts.length === 0 && <T tone="muted">Select who is playing first.</T>}
          <Label>Goalkeeper?</Label>
          <Chips options={[{ value: 'no', label: 'No' }, { value: 'yes', label: 'Yes' }]} value={goalkeeper} onChange={setGoalkeeper} />
        </>
      ) : (
        <>
          <Field label="Name" value={name} onChangeText={setName} maxLength={50} />
          <Label>Plays</Label>
          <Chips options={MENTALITIES} value={mentality} onChange={setMentality} />
        </>
      )}
      <Label>Strength</Label>
      <Chips options={STRENGTHS} value={strength} onChange={setStrength} />
      <Card><T tone="faint" size={12}>Strength is only ever shown to admins.</T></Card>
      <Button title="Add" disabled={kind === 'guest' ? !host : !name.trim()} onPress={add} />
      <Notice tone="red">{error}</Notice>
    </Sheet>
  )
}
