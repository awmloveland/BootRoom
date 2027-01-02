import { MAX_CONTACT_MESSAGE } from '@/lib/contact'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { api, saveFailed } from '~/lib/api'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Field, Notice, T } from '~/ui'
import { Page } from '~/ui/Page'

export default function Contact() {
  const { user } = useAuth()
  // A league page passes its address here to report it.
  const { report } = useLocalSearchParams<{ report?: string }>()
  const [email, setEmail] = useState(user?.email ?? '')
  const [message, setMessage] = useState(report ? `Report about the league "${report}":\n\n` : '')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await api('/api/contact', 'POST', { email: email.trim(), message: message.trim() })
      setSent(true)
    } catch (err) {
      setError(saveFailed(err))
    }
    setBusy(false)
  }

  if (sent) return <Page title={report ? 'Report a league' : 'Contact us'} back><T center tone="lime">Message sent. We will reply by email.</T></Page>

  return (
    <Page title={report ? 'Report a league' : 'Contact us'} back>
      <Field label="Your email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" maxLength={254} />
      <Field label="Message" value={message} onChangeText={setMessage} multiline maxLength={MAX_CONTACT_MESSAGE} style={{ minHeight: 160, textAlignVertical: 'top' }} />
      <Button title="Send" busy={busy} disabled={!email.trim() || !message.trim()} onPress={submit} />
      <Notice tone="redLight">{error}</Notice>
    </Page>
  )
}
