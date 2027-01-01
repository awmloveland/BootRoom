// Fix a past week: date, status, result, line-ups and notes (components/EditWeekModal.tsx).
import type { Player, Week } from '@/lib/types'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { Button, color, Field, Label, radius, Row, T } from '~/ui'
import { Group, type Outcome, OutcomePicker, PlayerPill, Select, Stepper, Warning } from '~/ui/controls'
import { Dialog } from '~/ui/Dialog'

type Status = 'played' | 'cancelled' | 'unrecorded' | 'dnf'

const STATUSES: { value: Status; label: string }[] = [
  { value: 'played', label: 'Played' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'unrecorded', label: 'Unrecorded' },
  { value: 'dnf', label: 'DNF' },
]

export function WeekEditor({ leagueId, week, players, onClose }: { leagueId: string; week: Week; players: Player[]; onClose: () => void }) {
  const wasPlayed = week.status === 'played'
  const [date, setDate] = useState(week.date)
  const [status, setStatus] = useState<Status>(week.status === 'scheduled' ? 'played' : week.status)
  const [winner, setWinner] = useState<Outcome | null>(wasPlayed ? week.winner : null)
  const [margin, setMargin] = useState(wasPlayed && week.goal_difference ? week.goal_difference : 1)
  const [notes, setNotes] = useState(week.notes ?? '')
  const [teamA, setTeamA] = useState(week.teamA)
  const [teamB, setTeamB] = useState(week.teamB)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    if (!/^\d{2} [A-Za-z]{3} \d{4}$/.test(date.trim())) return setError('Date must be in DD MMM YYYY format, e.g. 26 Mar 2026')
    if (status === 'played' && !winner) return setError('Select a result')
    setBusy(true)
    setError(null)
    try {
      await api(`/api/league/${leagueId}/weeks/${week.id}/edit`, 'PATCH', {
        date: date.trim(),
        status,
        notes: notes.trim() || null,
        ...(status === 'played' && { winner, goalDifference: winner === 'draw' ? 0 : margin }),
        ...((status === 'played' || status === 'dnf') && { teamA, teamB }),
      })
      onClose()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Dialog title={`Edit Week ${week.week}`} busy={busy} onClose={onClose} footer={
      <>
        <Button kind="outline" title="Cancel" disabled={busy} onPress={onClose} />
        <Button title="Save changes" busy={busy} onPress={save} />
      </>
    }>
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}><Field label="Date" placeholder="DD MMM YYYY" value={date} onChangeText={setDate} /></View>
        <View style={{ flex: 1 }}><Group label="Status"><Select label="Status" value={status} options={STATUSES} onChange={setStatus} /></Group></View>
      </Row>
      {wasPlayed && status !== 'played' && <Warning>This will clear the recorded result and lineups.</Warning>}
      {status === 'played' && (
        <>
          <Group label="Result"><OutcomePicker value={winner} onChange={setWinner} /></Group>
          {winner !== 'draw' && (
            <Group label="Margin of victory">
              <View style={{ flexDirection: 'row' }}><Stepper label="margin" value={margin} onChange={setMargin} /></View>
            </Group>
          )}
        </>
      )}
      {(status === 'played' || status === 'dnf') && (
        <Group label="Lineups">
          <LineupEditor teamA={teamA} teamB={teamB} names={players.map((p) => p.name)} onTeamA={setTeamA} onTeamB={setTeamB} />
        </Group>
      )}
      <Field label="Notes" placeholder="Optional notes" value={notes} onChangeText={setNotes} multiline style={{ minHeight: 64 }} />
      {error ? <T accessibilityLiveRegion="polite" size={12} tone="red">{error}</T> : null}
    </Dialog>
  )
}

/** Both sides over the rest of the roster. A tap swaps sides, or adds to the smaller one. */
export function LineupEditor({ teamA, teamB, names, onTeamA, onTeamB }: {
  teamA: string[]; teamB: string[]; names: string[]; onTeamA: (names: string[]) => void; onTeamB: (names: string[]) => void
}) {
  const [search, setSearch] = useState('')
  const free = names.filter((n) => !teamA.includes(n) && !teamB.includes(n) && n.toLowerCase().includes(search.toLowerCase()))

  const side = (team: 'A' | 'B') => {
    const a = team === 'A'
    const [mine, setMine, other, setOther] = a ? [teamA, onTeamA, teamB, onTeamB] : [teamB, onTeamB, teamA, onTeamA]
    const drop = (name: string) => setMine(mine.filter((n) => n !== name))
    return (
      <View style={[s.box, { flex: 1, minHeight: 80, gap: 5 }]}>
        <Label size={8.5} track={0.16} tone={a ? 'skyLight' : 'violetLight'} style={{ marginBottom: 3 }}>{`Team ${team}`}</Label>
        {mine.map((name) => (
          <View key={name} style={[s.chip, { backgroundColor: a ? color.teamA : color.teamB, borderColor: a ? color.sky : color.violet }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Move ${name} to Team ${a ? 'B' : 'A'}`} style={s.name}
              onPress={() => { drop(name); setOther([...other, name]) }}>
              <T weight="medium" size={12} tone={a ? 'text2' : 'violetText'}>{name}</T>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${name}`} hitSlop={{ top: 4, bottom: 4, right: 8 }} style={s.remove} onPress={() => drop(name)}>
              <T size={14} tone="faint">×</T>
            </Pressable>
          </View>
        ))}
        {mine.length === 0 && <Label weight="monoRegular" track={0.14} tone="ghost" style={{ textAlign: 'center', paddingTop: 8 }}>No players yet</Label>}
      </View>
    )
  }

  return (
    <View style={{ gap: 10 }}>
      <Row gap={10} style={{ alignItems: 'stretch' }}>{side('A')}{side('B')}</Row>
      <View style={[s.box, { gap: 8 }]}>
        <Label size={8.5} track={0.16}>Roster · tap to add to a team</Label>
        <Field placeholder="Search players" value={search} onChangeText={setSearch} autoCorrect={false} style={{ backgroundColor: color.bg }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {free.map((name) => (
            <PlayerPill key={name} name={name} onPress={() => (teamA.length <= teamB.length ? onTeamA([...teamA, name]) : onTeamB([...teamB, name]))} />
          ))}
          {free.length === 0 && <Label weight="monoRegular" track={0.14} tone="ghost">{search ? 'No players match' : 'All players assigned'}</Label>}
        </View>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  box: { borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface2, padding: 10 },
  chip: { flexDirection: 'row', alignItems: 'stretch', borderLeftWidth: 2, borderRadius: radius.control },
  name: { flex: 1, paddingLeft: 9, paddingRight: 4, paddingVertical: 8 },
  remove: { justifyContent: 'center', paddingLeft: 4, paddingRight: 9 },
})
