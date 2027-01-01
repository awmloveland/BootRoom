import { MAX_CONTACT_MESSAGE } from '@/lib/contact'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { api, ApiError, errorText } from '~/lib/api'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Card, Field, Screen, T } from '~/ui'

/** Writes to the people who run the site (components/ContactForm.tsx). */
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
      setError(err instanceof ApiError && err.status === 429 ? 'That is a lot of messages. Try again in a few minutes.' : errorText(err))
    }
    setBusy(false)
  }

  return (
    <Screen>
      {sent ? (
        <Card><T size={16} tone="text" style={{ lineHeight: 26 }}>Message sent. We will reply to the email address you gave.</T></Card>
      ) : (
        <Card style={{ padding: 20, gap: 20 }}>
          <Field label="Your email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={254} />
          <Field label="Your message" value={message} onChangeText={setMessage} multiline maxLength={MAX_CONTACT_MESSAGE} style={{ minHeight: 140 }} />
          {error ? <T accessibilityLiveRegion="polite" size={13} tone="red">{error}</T> : null}
          <Button title="Send message" busy={busy} disabled={!email.trim() || !message.trim()} style={{ minHeight: 44, alignSelf: 'flex-start' }} onPress={submit} />
        </Card>
      )}
    </Screen>
  )
}
