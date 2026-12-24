import { MAX_JOIN_MESSAGE, pendingRequestsBannerText } from '@/lib/review'
import { router } from 'expo-router'
import { useState } from 'react'
import { api, errorText } from '~/lib/api'
import type { LeagueView } from '~/ui/LeagueScreen'
import { Button, Card, Chips, Field, Notice, Sheet, T } from '~/ui'

/** Ask to join (outsiders), see that you have asked, or review others (admins). */
export function JoinCard({ league, joinStatus, isAuthenticated, pendingRequests, reload }: LeagueView) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')
  const [played, setPlayed] = useState<'yes' | 'no' | ''>('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const banner = pendingRequestsBannerText(pendingRequests)

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await api(`/api/league/${league.id}/join-requests`, 'POST', {
        message: message.trim() || null,
        player_name: name.trim() || null,
        played_before: played === '' ? null : played === 'yes',
      })
      setOpen(false)
      await reload()
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }

  if (banner) {
    return (
      <Card onPress={() => router.navigate(`/${league.slug}/settings`)} label="Review requests">
        <T tone="amber" weight="bold">{banner.title}</T>
        <T tone="muted">{banner.detail}</T>
      </Card>
    )
  }
  if (joinStatus === 'member') return null
  if (joinStatus === 'pending') return <Card><T tone="amber">Your request to join is waiting for an admin.</T></Card>

  return (
    <>
      <Button title="Ask to join this league" onPress={() => (isAuthenticated ? setOpen(true) : router.push('/sign-in'))} />
      <Sheet visible={open} title={`Join ${league.name}`} onClose={() => setOpen(false)}>
        <T tone="muted">Have you played with this group before?</T>
        <Chips options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No, I am new' }]} value={played} onChange={setPlayed} />
        <Field label="Your player name (optional)" value={name} onChangeText={setName} maxLength={50} />
        <Field label="Message to the admin (optional)" value={message} onChangeText={setMessage} multiline maxLength={MAX_JOIN_MESSAGE} />
        <Button title="Send request" busy={busy} onPress={submit} />
        <Notice tone="red">{error}</Notice>
      </Sheet>
    </>
  )
}
