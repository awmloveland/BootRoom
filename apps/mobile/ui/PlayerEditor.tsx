// Add a player, or edit, rename and delete one.
import { validateNameGuestInput } from '@/lib/guestName'
import { LEARNING_GAMES } from '@/lib/rating'
import type { Mentality, Player, Strength } from '@/lib/types'
import { useState } from 'react'
import { Alert, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { Button, Choice, Field, Notice, T } from '~/ui'
import { Sheet } from '~/ui/Sheet'
import { MENTALITIES, STRENGTHS } from '~/ui/TeamBuilder'

export function PlayerEditor({ leagueId, player, account, onClose }: {
  leagueId: string; player: Player | null
  /** A row about the member this player belongs to. */
  account?: React.ReactNode; onClose: () => void
}) {
  const learning = LEARNING_GAMES - (player?.played ?? 0)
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
    <Sheet title={player ? 'Edit player' : 'Add a player'} onClose={onClose}>
      <Field label="Name" value={name} onChangeText={setName} maxLength={50} />
      <View style={{ gap: 8 }}>
        <Choice label="Strength" options={STRENGTHS} value={strength} onChange={setStrength} />
        <T tone="muted">{learning > 0 ? `Only admins see it. Not used after ${learning} more ${learning === 1 ? 'game' : 'games'}.` : 'Only admins see it. Their results are used now instead.'}</T>
      </View>
      <Choice label="Plays best" options={MENTALITIES} value={mentality} onChange={setMentality} />
      {account}
      <Button title={player ? 'Save changes' : 'Add player'} busy={busy} disabled={!name.trim() || !!invalid} onPress={save} />
      {player && <Button kind="danger" title="Delete player" disabled={busy} onPress={remove} />}
      <Notice tone="redLight">{error}</Notice>
    </Sheet>
  )
}
