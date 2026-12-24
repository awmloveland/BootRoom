import { router } from 'expo-router'
import { useState } from 'react'
import { api, errorText } from '~/lib/api'
import { Button, Field, Notice, Screen, T } from '~/ui'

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
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Screen>
      <T tone="muted">Use the name your teammates know you by.</T>
      <Field label="First name" value={first} onChangeText={setFirst} textContentType="givenName" maxLength={40} />
      <Field label="Last name" value={last} onChangeText={setLast} textContentType="familyName" maxLength={40} />
      <Button title="Continue" busy={busy} disabled={!first.trim() || !last.trim()} onPress={save} />
      <Notice tone="red">{error}</Notice>
    </Screen>
  )
}
