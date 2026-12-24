// Add a player, or edit, rename and delete one.
import { validateNameGuestInput } from '@/lib/guestName'
import type { Mentality, Player, Strength } from '@/lib/types'
import { useState } from 'react'
import { Alert } from 'react-native'
import { api, errorText } from '~/lib/api'
import { Button, Chips, Field, Label, Notice, Sheet } from '~/ui'
import { MENTALITIES, STRENGTHS } from '~/ui/TeamBuilder'

export function PlayerEditor({ leagueId, player, onClose }: { leagueId: string; player: Player | null; onClose: () => void }) {
  const [name, setName] = useState(player?.name ?? '')
  const [mentality, setMentality] = useState<Mentality>(player?.mentality ?? 'balanced')
  const [strength, setStrength] = useState<Strength>(player?.strength ?? 'average')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const base = `/api/league/${leagueId}/players`
  const one = player ? `${base}/${encodeURIComponent(player.name)}` : ''

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      onClose()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  const save = () => run(async () => {
    const trimmed = name.trim()
    if (!player) return api(base, 'POST', { name: trimmed, mentality, strength })
    await api(one, 'PATCH', { mentality, strength })
    // Renamed last: the route above is addressed by the old name.
    if (trimmed !== player.name) await api(`${one}/rename`, 'PATCH', { new_name: trimmed })
  })

  const remove = () => Alert.alert(`Delete ${player?.name}?`, 'They are removed from the roster. Past results keep their name.', [
    { text: 'Keep', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => run(() => api(one, 'DELETE')) },
  ])

  const invalid = player && name.trim() === player.name ? null : validateNameGuestInput(name.trim(), [])

  return (
    <Sheet visible title={player ? 'Edit player' : 'Add player'} onClose={onClose}>
      <Field label="Name" value={name} onChangeText={setName} maxLength={50} />
      <Label>Plays</Label>
      <Chips options={MENTALITIES} value={mentality} onChange={setMentality} />
      <Label>Strength (admins only)</Label>
      <Chips options={STRENGTHS} value={strength} onChange={setStrength} />
      <Button title={player ? 'Save' : 'Add player'} busy={busy} disabled={!name.trim() || !!invalid} onPress={save} />
      {player && <Button kind="danger" title="Delete player" disabled={busy} onPress={remove} />}
      <Notice tone="red">{error}</Notice>
    </Sheet>
  )
}
