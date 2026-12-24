import { MAX_JOIN_MESSAGE } from '@/lib/review'
import { useState } from 'react'
import { api, errorText } from '~/lib/api'
import type { LeagueView } from '~/ui/LeagueScreen'
import { Button, Chips, Field, Notice, Sheet, T } from '~/ui'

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
      setError(errorText(err))
    }
    setBusy(false)
  }

  return (
    <Sheet visible={visible} title={`Join ${league.name}`} onClose={onClose}>
      <T tone="muted">Have you played with this group before?</T>
      <Chips options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No, I am new' }]} value={played} onChange={setPlayed} />
      <Field label="Your player name (optional)" value={name} onChangeText={setName} maxLength={50} />
      <Field label="Message to the admin (optional)" value={message} onChangeText={setMessage} multiline maxLength={MAX_JOIN_MESSAGE} />
      <Button title="Send request" busy={busy} onPress={submit} />
      <Notice tone="red">{error}</Notice>
    </Sheet>
  )
}
