// Put a past week right: date, how it ended, margin, note and who played.
import type { Player, Week, Winner } from '@/lib/types'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { Button, Choice, Field, Label, Notice, T } from '~/ui'
import { Sheet } from '~/ui/Sheet'
import { NameTag } from '~/ui/TeamList'

type Status = 'played' | 'cancelled' | 'unrecorded' | 'dnf'

export function WeekEditor({ leagueId, week, players, onClose }: { leagueId: string; week: Week; players: Player[]; onClose: () => void }) {
  const [date, setDate] = useState(week.date)
  const [status, setStatus] = useState<Status>(week.status === 'scheduled' ? 'unrecorded' : week.status)
  const [winner, setWinner] = useState<NonNullable<Winner> | ''>(week.winner ?? '')
  const [margin, setMargin] = useState(String(week.goal_difference ?? ''))
  const [notes, setNotes] = useState(week.notes ?? '')
  const [teamA, setTeamA] = useState(week.teamA)
  const [teamB, setTeamB] = useState(week.teamB)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const names = [...new Set([...players.map((p) => p.name), ...week.teamA, ...week.teamB])].sort((a, b) => a.localeCompare(b))
  const sideOf = (name: string) => (teamA.includes(name) ? 'A' : teamB.includes(name) ? 'B' : null)

  // Tapping moves a player: out → Team A → Team B → out.
  function cycle(name: string) {
    const side = sideOf(name)
    setTeamA((list) => (side === null ? [...list, name] : list.filter((n) => n !== name)))
    setTeamB((list) => (side === 'A' ? [...list, name] : list.filter((n) => n !== name)))
  }

  async function save() {
    setBusy(true)
    setError(null)
    const played = status === 'played' || status === 'dnf'
    try {
      await api(`/api/league/${leagueId}/weeks/${week.id}/edit`, 'PATCH', {
        date: date.trim(),
        status,
        winner: status === 'played' ? winner || null : null,
        notes: notes.trim() || null,
        goalDifference: status !== 'played' || margin === '' ? null : winner === 'draw' ? 0 : Number(margin),
        teamA: played ? teamA : [],
        teamB: played ? teamB : [],
      })
      onClose()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Sheet title={`Edit week ${week.week}`} onClose={onClose}>
      <Choice label="What happened" columns={2} options={[{ value: 'played', label: 'Played' }, { value: 'dnf', label: 'Didn’t finish' }, { value: 'cancelled', label: 'Cancelled' }, { value: 'unrecorded', label: 'Not recorded' }]} value={status} onChange={setStatus} />
      {status === 'played' && (
        <>
          <Choice label="Who won?" options={[{ value: 'teamA', label: 'Team A' }, { value: 'draw', label: 'Draw' }, { value: 'teamB', label: 'Team B' }]} value={winner} onChange={setWinner} />
          {winner !== 'draw' && <Field label="Winning margin" value={margin} onChangeText={(v) => setMargin(v.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" />}
        </>
      )}
      <Field label="Date, as 04 Jun 2026" value={date} onChangeText={setDate} />
      <Field label="Note" value={notes} onChangeText={setNotes} multiline />
      {(status === 'played' || status === 'dnf') && (
        <View style={{ gap: 9 }}>
          <Label>{`Teams · ${teamA.length} v ${teamB.length}`}</Label>
          <T tone="muted">Tap a name to move them from out, to Team A, to Team B.</T>
          <View style={s.names}>
            {names.map((n) => (
              <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n}, ${sideOf(n) ? `Team ${sideOf(n)}` : 'not playing'}`} onPress={() => cycle(n)}>
                <NameTag team={sideOf(n)} large>{n}</NameTag>
              </Pressable>
            ))}
          </View>
        </View>
      )}
      <Button title="Save changes" busy={busy} disabled={status === 'played' && !winner} onPress={save} />
      <Notice tone="redLight">{error}</Notice>
    </Sheet>
  )
}

const s = StyleSheet.create({ names: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 } })
