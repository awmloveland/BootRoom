// Fix a past week: date, status, winner, margin, notes and who played.
import type { Player, Week, Winner } from '@/lib/types'
import { useState } from 'react'
import { api, errorText } from '~/lib/api'
import { Button, Chips, Field, Label, Notice, Row, Sheet, T } from '~/ui'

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
  const sideOf = (name: string) => (teamA.includes(name) ? 'A' : teamB.includes(name) ? 'B' : '')

  // Tapping moves a player: out → Team A → Team B → out.
  function cycle(name: string) {
    const side = sideOf(name)
    setTeamA((list) => (side === '' ? [...list, name] : list.filter((n) => n !== name)))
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
    <Sheet visible title={`Edit week ${week.week}`} onClose={onClose}>
      <Field label="Date (DD MMM YYYY)" value={date} onChangeText={setDate} />
      <Chips options={[{ value: 'played', label: 'Played' }, { value: 'dnf', label: 'Did not finish' }, { value: 'cancelled', label: 'Cancelled' }, { value: 'unrecorded', label: 'Unrecorded' }]} value={status} onChange={setStatus} />
      {status === 'played' && (
        <>
          <Label>Winner</Label>
          <Chips options={[{ value: 'teamA', label: 'Team A' }, { value: 'draw', label: 'Draw' }, { value: 'teamB', label: 'Team B' }]} value={winner} onChange={setWinner} />
          {winner !== 'draw' && <Field label="Winning margin" value={margin} onChangeText={(v) => setMargin(v.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" />}
        </>
      )}
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
      {(status === 'played' || status === 'dnf') && (
        <>
          <Label>{`Teams · A ${teamA.length} v B ${teamB.length}`}</Label>
          <T tone="faint" size={12}>Tap to move a player: not playing, Team A, Team B.</T>
          <Row style={{ flexWrap: 'wrap' }}>
            {names.map((n) => (
              <Button key={n} small kind={sideOf(n) ? 'primary' : 'outline'} title={sideOf(n) ? `${sideOf(n)} · ${n}` : n} onPress={() => cycle(n)} />
            ))}
          </Row>
        </>
      )}
      <Button title="Save changes" busy={busy} disabled={status === 'played' && !winner} onPress={save} />
      <Notice tone="red">{error}</Notice>
    </Sheet>
  )
}
