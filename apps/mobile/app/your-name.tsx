import { router } from 'expo-router'
import { useState } from 'react'
import { api } from '~/lib/api'
import { Button, Field, H, Screen, T } from '~/ui'

/** Asked once after Apple or Google sign-in, which do not always pass on a name (components/NameForm.tsx). */
export default function YourName() {
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    setBusy(true)
    setError(null)
    try {
      await api('/api/auth/profile', 'PATCH', { first_name: first.trim(), last_name: last.trim() })
      router.replace('/')
    } catch {
      setError('Could not save your name. Try again.')
      setBusy(false)
    }
  }

  return (
    <Screen>
      <H size={20}>What is your name?</H>
      <T tone="muted" style={{ marginBottom: 8 }}>Use the name your teammates know you by.</T>
      <Field placeholder="First name" value={first} onChangeText={setFirst} textContentType="givenName" maxLength={40} />
      <Field placeholder="Last name" value={last} onChangeText={setLast} textContentType="familyName" maxLength={40} />
      {error ? <T accessibilityLiveRegion="polite" size={13} tone="red">{error}</T> : null}
      <Button title="Continue" busy={busy} disabled={!first.trim() || !last.trim()} style={{ minHeight: 44 }} onPress={save} />
    </Screen>
  )
}
