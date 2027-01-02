import { MAX_JOIN_MESSAGE } from '@/lib/review'
import { useState } from 'react'
import { api, saveFailed } from '~/lib/api'
import type { LeagueView } from '~/ui/LeaguePage'
import { Button, Choice, Field, Notice } from '~/ui'
import { Sheet } from '~/ui/Sheet'

/** Ask an admin to let you into the league. */
export function JoinSheet({ view: { league, reload }, visible, onClose }: { view: LeagueView; visible: boolean; onClose: () => void }) {
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')
  const [played, setPlayed] = useState<'yes' | 'no' | ''>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await api(`/api/league/${league.id}/join-requests`, 'POST', {
        message: message.trim() || null,
        player_name: name.trim() || null,
        played_before: played === '' ? null : played === 'yes',
      })
      onClose()
      await reload()
    } catch (err) {
      setError(saveFailed(err))
    }
    setBusy(false)
  }

  return (
    <Sheet visible={visible} title="Ask to join" meta={league.name} onClose={onClose}>
      <Choice label="Have you played with them before?" options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No, I’m new' }]} value={played} onChange={setPlayed} />
      <Field label="Your name in the league (optional)" value={name} onChangeText={setName} maxLength={50} />
      <Field label="Message to the admin (optional)" value={message} onChangeText={setMessage} multiline maxLength={MAX_JOIN_MESSAGE} />
      <Button title="Send request" busy={busy} onPress={submit} />
      <Notice tone="redLight">{error}</Notice>
    </Sheet>
  )
}
